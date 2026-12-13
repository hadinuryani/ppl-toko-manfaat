package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"

	"github.com/hadi/backend-toko-manfaat/model"
)

// OrderRepository mendefinisikan operasi database Raw SQL untuk modul pesanan
type OrderRepository interface {
	CreateOrder(ctx context.Context, order *model.Order, items []model.OrderItem) error
	UpdatePaymentSuccess(ctx context.Context, orderID string) error
	UpdatePaymentFailed(ctx context.Context, orderID string, paymentStatus string) error
	FindByID(ctx context.Context, id string) (*model.Order, error)
	FindByUserID(ctx context.Context, userID int64) ([]model.Order, error)
	FindAll(ctx context.Context, status string) ([]model.Order, error)
	UpdateStatus(ctx context.Context, orderID string, status string) error
	UpdateTrackingNumber(ctx context.Context, orderID string, trackingNumber string) error
}

type orderRepository struct {
	db *sql.DB
}

// NewOrderRepository membuat instance OrderRepository baru
func NewOrderRepository(db *sql.DB) OrderRepository {
	return &orderRepository{db: db}
}

// CreateOrder menyimpan pesanan dan item-itemnya secara atomik dengan transaksi SQL
func (r *orderRepository) CreateOrder(ctx context.Context, order *model.Order, items []model.OrderItem) error {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("gagal memulai transaksi database: %w", err)
	}
	defer tx.Rollback()

	// 1. Insert data utama pesanan ke tabel 'orders'
	orderQuery := `
		INSERT INTO orders (
			id, order_number, user_id, customer_name, customer_phone, customer_address,
			destination_city, destination_province, postal_code, courier_name, courier_service,
			shipping_cost, total_weight, items_subtotal, total_amount, payment_method,
			payment_status, status, tracking_number
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`
	_, err = tx.ExecContext(ctx, orderQuery,
		order.ID, order.OrderNumber, order.UserID, order.CustomerName, order.CustomerPhone,
		order.CustomerAddress, order.DestinationCity, order.DestinationProvince, order.PostalCode,
		order.CourierName, order.CourierService, order.ShippingCost, order.TotalWeight,
		order.ItemsSubtotal, order.TotalAmount, order.PaymentMethod, order.PaymentStatus,
		order.Status, order.TrackingNumber,
	)
	if err != nil {
		return fmt.Errorf("gagal insert pesanan: %w", err)
	}

	// 2. Insert item pesanan ke tabel 'order_items' & kurangi stok produk secara atomik
	itemQuery := `
		INSERT INTO order_items (
			order_id, product_id, product_name, product_sku, image,
			price, is_wholesale, qty, weight, subtotal
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`
	itemStmt, err := tx.PrepareContext(ctx, itemQuery)
	if err != nil {
		return fmt.Errorf("gagal menyiapkan statement order_items: %w", err)
	}
	defer itemStmt.Close()

	stockDeductQuery := `UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?`
	stockStmt, err := tx.PrepareContext(ctx, stockDeductQuery)
	if err != nil {
		return fmt.Errorf("gagal menyiapkan statement pengurangan stok: %w", err)
	}
	defer stockStmt.Close()

	for _, item := range items {
		_, err = itemStmt.ExecContext(ctx,
			order.ID, item.ProductID, item.ProductName, item.ProductSKU, item.Image,
			item.Price, item.IsWholesale, item.Qty, item.Weight, item.Subtotal,
		)
		if err != nil {
			return fmt.Errorf("gagal insert order item: %w", err)
		}

		// Pengurangan stok otomatis (PPL-04)
		res, err := stockStmt.ExecContext(ctx, item.Qty, item.ProductID, item.Qty)
		if err != nil {
			return fmt.Errorf("gagal mengurangi stok produk %s: %w", item.ProductID, err)
		}
		rowsAffected, _ := res.RowsAffected()
		if rowsAffected == 0 {
			return fmt.Errorf("stok produk '%s' tidak mencukupi untuk menyelesaikan transaksi", item.ProductName)
		}
	}

	if err := tx.Commit(); err != nil {
		return fmt.Errorf("gagal commit transaksi pesanan: %w", err)
	}

	return nil
}

type orderRestoreItem struct {
	productID string
	qty       int
}

func fetchOrderItemsTx(ctx context.Context, tx *sql.Tx, dbOrderID string) ([]orderRestoreItem, error) {
	rows, err := tx.QueryContext(ctx, `SELECT product_id, qty FROM order_items WHERE order_id = ?`, dbOrderID)
	if err != nil {
		return nil, fmt.Errorf("gagal membaca item pesanan: %w", err)
	}
	defer rows.Close()

	var items []orderRestoreItem
	for rows.Next() {
		var it orderRestoreItem
		if scanErr := rows.Scan(&it.productID, &it.qty); scanErr != nil {
			return nil, fmt.Errorf("gagal memindai item pesanan: %w", scanErr)
		}
		items = append(items, it)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("error iterasi item pesanan: %w", err)
	}
	return items, nil
}

func restoreOrderStockTx(ctx context.Context, tx *sql.Tx, dbOrderID string) error {
	items, err := fetchOrderItemsTx(ctx, tx, dbOrderID)
	if err != nil {
		return err
	}
	for _, it := range items {
		if _, err := tx.ExecContext(ctx, `UPDATE products SET stock = stock + ? WHERE id = ?`, it.qty, it.productID); err != nil {
			return fmt.Errorf("gagal mengembalikan stok produk %s: %w", it.productID, err)
		}
	}
	return nil
}

// adjustSalesHistoryTx memperbarui histori penjualan minggu berjalan (week_current) saat pesanan lunas (+1) atau dibatalkan setelah lunas (-1)
func adjustSalesHistoryTx(ctx context.Context, tx *sql.Tx, dbOrderID string, sign int) error {
	items, err := fetchOrderItemsTx(ctx, tx, dbOrderID)
	if err != nil {
		return err
	}
	for _, it := range items {
		if it.productID == "" || it.qty <= 0 {
			continue
		}
		var count int
		if err := tx.QueryRowContext(ctx, `SELECT COUNT(*) FROM sales_history WHERE product_id = ?`, it.productID).Scan(&count); err != nil {
			return fmt.Errorf("gagal cek sales_history produk %s: %w", it.productID, err)
		}
		if count > 0 {
			if sign > 0 {
				if _, err := tx.ExecContext(ctx, `UPDATE sales_history SET week_current = week_current + ?, updated_at = NOW() WHERE product_id = ?`, it.qty, it.productID); err != nil {
					return fmt.Errorf("gagal update sales_history produk %s: %w", it.productID, err)
				}
			} else {
				if _, err := tx.ExecContext(ctx, `UPDATE sales_history SET week_current = GREATEST(0, week_current - ?), updated_at = NOW() WHERE product_id = ?`, it.qty, it.productID); err != nil {
					return fmt.Errorf("gagal rollback sales_history produk %s: %w", it.productID, err)
				}
			}
		} else if sign > 0 {
			if _, err := tx.ExecContext(ctx, `INSERT INTO sales_history (product_id, week_minus_2, week_minus_1, week_current) VALUES (?, 0, 0, ?)`, it.productID, it.qty); err != nil {
				return fmt.Errorf("gagal insert sales_history produk %s: %w", it.productID, err)
			}
		}
	}
	return nil
}

// UpdatePaymentSuccess memperbarui status pesanan menjadi 'paid' dan menyinkronkan sales_history secara atomik (khusus status pending)
func (r *orderRepository) UpdatePaymentSuccess(ctx context.Context, orderID string) error {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("gagal memulai transaksi pembayaran: %w", err)
	}
	defer tx.Rollback()

	var dbOrderID, currentStatus, currentPaymentStatus string
	err = tx.QueryRowContext(
		ctx,
		`SELECT id, status, payment_status FROM orders WHERE id = ? OR order_number = ? FOR UPDATE`,
		orderID, orderID,
	).Scan(&dbOrderID, &currentStatus, &currentPaymentStatus)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return fmt.Errorf("pesanan '%s' tidak ditemukan", orderID)
		}
		return fmt.Errorf("gagal membaca status pesanan: %w", err)
	}

	if currentStatus != "pending" || currentPaymentStatus != "pending" {
		// Idempoten: sudah lunas / diproses sebelumnya
		return nil
	}

	now := time.Now()
	res, err := tx.ExecContext(
		ctx,
		`UPDATE orders SET payment_status = 'paid', status = 'paid', paid_at = ? WHERE id = ? AND payment_status = 'pending' AND status = 'pending'`,
		now, dbOrderID,
	)
	if err != nil {
		return fmt.Errorf("gagal update status pembayaran pesanan: %w", err)
	}

	rowsAffected, _ := res.RowsAffected()
	if rowsAffected > 0 {
		if err := adjustSalesHistoryTx(ctx, tx, dbOrderID, 1); err != nil {
			return err
		}
	}

	if err := tx.Commit(); err != nil {
		return fmt.Errorf("gagal commit transaksi pembayaran pesanan: %w", err)
	}

	return nil
}

// UpdatePaymentFailed membatalkan pesanan pending akibat expired/failed dari Midtrans sekaligus mengembalikan stok secara atomik (PPL-04)
func (r *orderRepository) UpdatePaymentFailed(ctx context.Context, orderID string, paymentStatus string) error {
	if paymentStatus != "expired" && paymentStatus != "failed" {
		paymentStatus = "failed"
	}

	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("gagal memulai transaksi pembatalan pesanan: %w", err)
	}
	defer tx.Rollback()

	var dbOrderID, currentStatus, currentPaymentStatus string
	err = tx.QueryRowContext(
		ctx,
		`SELECT id, status, payment_status FROM orders WHERE id = ? OR order_number = ? FOR UPDATE`,
		orderID, orderID,
	).Scan(&dbOrderID, &currentStatus, &currentPaymentStatus)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return fmt.Errorf("pesanan '%s' tidak ditemukan", orderID)
		}
		return fmt.Errorf("gagal membaca status pesanan: %w", err)
	}

	// Hanya batalkan & kembalikan stok jika pesanan masih berstatus pending (jangan timpa paid/shipped/completed)
	if currentStatus != "pending" || currentPaymentStatus != "pending" {
		return nil
	}

	_, err = tx.ExecContext(
		ctx,
		`UPDATE orders SET payment_status = ?, status = 'cancelled' WHERE id = ? AND status = 'pending' AND payment_status = 'pending'`,
		paymentStatus, dbOrderID,
	)
	if err != nil {
		return fmt.Errorf("gagal memperbarui status pembatalan pesanan: %w", err)
	}

	if err := restoreOrderStockTx(ctx, tx, dbOrderID); err != nil {
		return err
	}

	if err := tx.Commit(); err != nil {
		return fmt.Errorf("gagal commit transaksi pembatalan pesanan: %w", err)
	}

	return nil
}

// FindByID mencari satu pesanan beserta daftar item produknya
func (r *orderRepository) FindByID(ctx context.Context, id string) (*model.Order, error) {
	orderQuery := `
		SELECT 
			id, order_number, user_id, customer_name, customer_phone, customer_address,
			destination_city, destination_province, postal_code, courier_name, courier_service,
			shipping_cost, total_weight, items_subtotal, total_amount, payment_method,
			payment_status, status, tracking_number, paid_at, shipped_at, completed_at,
			created_at, updated_at
		FROM orders
		WHERE id = ? OR order_number = ?
		LIMIT 1
	`
	row := r.db.QueryRowContext(ctx, orderQuery, id, id)

	var o model.Order
	err := row.Scan(
		&o.ID, &o.OrderNumber, &o.UserID, &o.CustomerName, &o.CustomerPhone, &o.CustomerAddress,
		&o.DestinationCity, &o.DestinationProvince, &o.PostalCode, &o.CourierName, &o.CourierService,
		&o.ShippingCost, &o.TotalWeight, &o.ItemsSubtotal, &o.TotalAmount, &o.PaymentMethod,
		&o.PaymentStatus, &o.Status, &o.TrackingNumber, &o.PaidAt, &o.ShippedAt, &o.CompletedAt,
		&o.CreatedAt, &o.UpdatedAt,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, nil
		}
		return nil, fmt.Errorf("gagal mencari pesanan: %w", err)
	}

	// Ambil item produk terkait
	itemsQuery := `
		SELECT id, order_id, product_id, product_name, product_sku, COALESCE(image, ''),
		       price, is_wholesale, qty, weight, subtotal, created_at, updated_at
		FROM order_items
		WHERE order_id = ?
		ORDER BY id ASC
	`
	rows, err := r.db.QueryContext(ctx, itemsQuery, o.ID)
	if err == nil {
		defer rows.Close()
		for rows.Next() {
			var it model.OrderItem
			if err := rows.Scan(
				&it.ID, &it.OrderID, &it.ProductID, &it.ProductName, &it.ProductSKU, &it.Image,
				&it.Price, &it.IsWholesale, &it.Qty, &it.Weight, &it.Subtotal, &it.CreatedAt, &it.UpdatedAt,
			); err == nil {
				o.Items = append(o.Items, it)
			}
		}
		if err := rows.Err(); err != nil {
			return nil, fmt.Errorf("error iterasi order_items: %w", err)
		}
	}

	return &o, nil
}

// FindByUserID mengambil riwayat pesanan milik pelanggan tertentu
func (r *orderRepository) FindByUserID(ctx context.Context, userID int64) ([]model.Order, error) {
	query := `
		SELECT 
			id, order_number, user_id, customer_name, customer_phone, customer_address,
			destination_city, destination_province, postal_code, courier_name, courier_service,
			shipping_cost, total_weight, items_subtotal, total_amount, payment_method,
			payment_status, status, tracking_number, paid_at, shipped_at, completed_at,
			created_at, updated_at
		FROM orders
		WHERE user_id = ?
		ORDER BY created_at DESC
	`
	rows, err := r.db.QueryContext(ctx, query, userID)
	if err != nil {
		return nil, fmt.Errorf("gagal query riwayat pesanan user: %w", err)
	}
	defer rows.Close()

	var orders []model.Order
	for rows.Next() {
		var o model.Order
		err := rows.Scan(
			&o.ID, &o.OrderNumber, &o.UserID, &o.CustomerName, &o.CustomerPhone, &o.CustomerAddress,
			&o.DestinationCity, &o.DestinationProvince, &o.PostalCode, &o.CourierName, &o.CourierService,
			&o.ShippingCost, &o.TotalWeight, &o.ItemsSubtotal, &o.TotalAmount, &o.PaymentMethod,
			&o.PaymentStatus, &o.Status, &o.TrackingNumber, &o.PaidAt, &o.ShippedAt, &o.CompletedAt,
			&o.CreatedAt, &o.UpdatedAt,
		)
		if err != nil {
			return nil, fmt.Errorf("gagal membaca row order: %w", err)
		}
		orders = append(orders, o)
	}

	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("error iterasi baris order user: %w", err)
	}

	// Lengkapi items untuk setiap order
	for i := range orders {
		itemsQuery := `
			SELECT id, order_id, product_id, product_name, product_sku, COALESCE(image, ''),
			       price, is_wholesale, qty, weight, subtotal, created_at, updated_at
			FROM order_items
			WHERE order_id = ?
		`
		itRows, err := r.db.QueryContext(ctx, itemsQuery, orders[i].ID)
		if err == nil {
			for itRows.Next() {
				var it model.OrderItem
				itRows.Scan(
					&it.ID, &it.OrderID, &it.ProductID, &it.ProductName, &it.ProductSKU, &it.Image,
					&it.Price, &it.IsWholesale, &it.Qty, &it.Weight, &it.Subtotal, &it.CreatedAt, &it.UpdatedAt,
				)
				orders[i].Items = append(orders[i].Items, it)
			}
			if err := itRows.Err(); err != nil {
				itRows.Close()
				return nil, fmt.Errorf("error iterasi order_items: %w", err)
			}
			itRows.Close()
		}
	}

	return orders, nil
}

// FindAll mengambil seluruh pesanan masuk (untuk dashboard pemilik toko / admin)
func (r *orderRepository) FindAll(ctx context.Context, status string) ([]model.Order, error) {
	baseQuery := `
		SELECT 
			id, order_number, user_id, customer_name, customer_phone, customer_address,
			destination_city, destination_province, postal_code, courier_name, courier_service,
			shipping_cost, total_weight, items_subtotal, total_amount, payment_method,
			payment_status, status, tracking_number, paid_at, shipped_at, completed_at,
			created_at, updated_at
		FROM orders
	`
	var args []interface{}
	if status != "" && status != "all" {
		baseQuery += " WHERE status = ?"
		args = append(args, status)
	}
	baseQuery += " ORDER BY created_at DESC"

	rows, err := r.db.QueryContext(ctx, baseQuery, args...)
	if err != nil {
		return nil, fmt.Errorf("gagal query seluruh pesanan: %w", err)
	}
	defer rows.Close()

	var orders []model.Order
	for rows.Next() {
		var o model.Order
		err := rows.Scan(
			&o.ID, &o.OrderNumber, &o.UserID, &o.CustomerName, &o.CustomerPhone, &o.CustomerAddress,
			&o.DestinationCity, &o.DestinationProvince, &o.PostalCode, &o.CourierName, &o.CourierService,
			&o.ShippingCost, &o.TotalWeight, &o.ItemsSubtotal, &o.TotalAmount, &o.PaymentMethod,
			&o.PaymentStatus, &o.Status, &o.TrackingNumber, &o.PaidAt, &o.ShippedAt, &o.CompletedAt,
			&o.CreatedAt, &o.UpdatedAt,
		)
		if err != nil {
			return nil, fmt.Errorf("gagal membaca row order: %w", err)
		}
		orders = append(orders, o)
	}

	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("error iterasi baris seluruh pesanan: %w", err)
	}

	// Lengkapi items
	for i := range orders {
		itemsQuery := `
			SELECT id, order_id, product_id, product_name, product_sku, COALESCE(image, ''),
			       price, is_wholesale, qty, weight, subtotal, created_at, updated_at
			FROM order_items
			WHERE order_id = ?
		`
		itRows, err := r.db.QueryContext(ctx, itemsQuery, orders[i].ID)
		if err == nil {
			for itRows.Next() {
				var it model.OrderItem
				itRows.Scan(
					&it.ID, &it.OrderID, &it.ProductID, &it.ProductName, &it.ProductSKU, &it.Image,
					&it.Price, &it.IsWholesale, &it.Qty, &it.Weight, &it.Subtotal, &it.CreatedAt, &it.UpdatedAt,
				)
				orders[i].Items = append(orders[i].Items, it)
			}
			if err := itRows.Err(); err != nil {
				itRows.Close()
				return nil, fmt.Errorf("error iterasi order_items: %w", err)
			}
			itRows.Close()
		}
	}

	return orders, nil
}

// UpdateStatus mengubah status alur pesanan (misal: 'shipped', 'completed', 'cancelled') secara atomik
func (r *orderRepository) UpdateStatus(ctx context.Context, orderID string, status string) error {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("gagal memulai transaksi update status pesanan: %w", err)
	}
	defer tx.Rollback()

	var dbOrderID, currentStatus string
	err = tx.QueryRowContext(
		ctx,
		`SELECT id, status FROM orders WHERE id = ? OR order_number = ? FOR UPDATE`,
		orderID, orderID,
	).Scan(&dbOrderID, &currentStatus)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return fmt.Errorf("pesanan '%s' tidak ditemukan", orderID)
		}
		return fmt.Errorf("gagal membaca status pesanan: %w", err)
	}

	if currentStatus == status {
		return nil
	}

	now := time.Now()
	switch status {
	case "shipped":
		_, err = tx.ExecContext(ctx, `UPDATE orders SET status = ?, shipped_at = ? WHERE id = ?`, status, now, dbOrderID)
	case "completed":
		_, err = tx.ExecContext(ctx, `UPDATE orders SET status = ?, completed_at = ? WHERE id = ?`, status, now, dbOrderID)
	case "cancelled":
		_, err = tx.ExecContext(ctx, `UPDATE orders SET status = 'cancelled', payment_status = 'failed' WHERE id = ?`, dbOrderID)
		if err == nil {
			err = restoreOrderStockTx(ctx, tx, dbOrderID)
		}
		if err == nil && (currentStatus == "paid" || currentStatus == "shipped" || currentStatus == "completed") {
			err = adjustSalesHistoryTx(ctx, tx, dbOrderID, -1)
		}
	default:
		_, err = tx.ExecContext(ctx, `UPDATE orders SET status = ? WHERE id = ?`, status, dbOrderID)
	}
	if err != nil {
		return fmt.Errorf("gagal memperbarui status pesanan: %w", err)
	}

	if err := tx.Commit(); err != nil {
		return fmt.Errorf("gagal commit update status pesanan: %w", err)
	}

	return nil
}

// UpdateTrackingNumber memperbarui nomor resi pengiriman kurir
func (r *orderRepository) UpdateTrackingNumber(ctx context.Context, orderID string, trackingNumber string) error {
	now := time.Now()
	query := `
		UPDATE orders 
		SET tracking_number = ?, status = 'shipped', shipped_at = ? 
		WHERE id = ? OR order_number = ?
	`
	_, err := r.db.ExecContext(ctx, query, trackingNumber, now, orderID, orderID)
	return err
}

