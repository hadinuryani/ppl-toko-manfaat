package repository

import (
	"context"
	"database/sql"
	"fmt"

	"github.com/hadi/backend-toko-manfaat/model"
)

// SalesHistoryRepository antarmuka akses data riwayat penjualan dan stok produk (PPL-09)
type SalesHistoryRepository interface {
	GetRawProductSalesData(ctx context.Context) ([]model.RestockRecommendation, error)
	UpsertSalesHistory(ctx context.Context, productID string, w2, w1, w0 int) error
}

type salesHistoryRepository struct {
	db *sql.DB
}

// NewSalesHistoryRepository membuat instance SalesHistoryRepository baru
func NewSalesHistoryRepository(db *sql.DB) SalesHistoryRepository {
	return &salesHistoryRepository{db: db}
}

// GetRawProductSalesData mengambil data produk beserta riwayat penjualan 3 pekan via Raw SQL JOIN
func (r *salesHistoryRepository) GetRawProductSalesData(ctx context.Context) ([]model.RestockRecommendation, error) {
	query := `
		SELECT 
			p.id,
			p.name,
			p.sku,
			COALESCE(c.name, 'Umum') AS category_name,
			p.stock,
			p.min_stock_alert,
			COALESCE(s.week_minus_2, 0) AS week_minus_2,
			COALESCE(s.week_minus_1, 0) AS week_minus_1,
			COALESCE(s.week_current, 0) AS week_current
		FROM products p
		LEFT JOIN categories c ON p.category_id = c.id
		LEFT JOIN sales_history s ON p.id = s.product_id
		WHERE p.status = 'active'
		ORDER BY p.id ASC
	`

	rows, err := r.db.QueryContext(ctx, query)
	if err != nil {
		return nil, fmt.Errorf("gagal query data produk dan riwayat penjualan: %w", err)
	}
	defer rows.Close()

	list := []model.RestockRecommendation{}
	for rows.Next() {
		var item model.RestockRecommendation
		err := rows.Scan(
			&item.ProductID,
			&item.ProductName,
			&item.SKU,
			&item.CategoryName,
			&item.Stock,
			&item.MinStockAlert,
			&item.WeekMinus2,
			&item.WeekMinus1,
			&item.WeekCurrent,
		)
		if err != nil {
			return nil, fmt.Errorf("gagal scan baris rekomendasi restock: %w", err)
		}
		list = append(list, item)
	}

	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("error iterasi baris rekomendasi restock: %w", err)
	}

	return list, nil
}

// UpsertSalesHistory menyimpan atau memperbarui histori penjualan 3 pekan untuk produk tertentu
func (r *salesHistoryRepository) UpsertSalesHistory(ctx context.Context, productID string, w2, w1, w0 int) error {
	var count int
	checkQuery := `SELECT COUNT(*) FROM sales_history WHERE product_id = ?`
	err := r.db.QueryRowContext(ctx, checkQuery, productID).Scan(&count)
	if err != nil {
		return fmt.Errorf("gagal cek sales_history untuk produk %s: %w", productID, err)
	}

	if count > 0 {
		updateQuery := `
			UPDATE sales_history 
			SET week_minus_2 = ?, week_minus_1 = ?, week_current = ?, updated_at = NOW() 
			WHERE product_id = ?
		`
		_, err = r.db.ExecContext(ctx, updateQuery, w2, w1, w0, productID)
		if err != nil {
			return fmt.Errorf("gagal update sales_history produk %s: %w", productID, err)
		}
	} else {
		insertQuery := `
			INSERT INTO sales_history (product_id, week_minus_2, week_minus_1, week_current)
			VALUES (?, ?, ?, ?)
		`
		_, err = r.db.ExecContext(ctx, insertQuery, productID, w2, w1, w0)
		if err != nil {
			return fmt.Errorf("gagal insert sales_history produk %s: %w", productID, err)
		}
	}

	return nil
}

