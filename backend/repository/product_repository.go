package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"

	"github.com/hadi/backend-toko-manfaat/model"
)

// ProductRepository mendefinisikan operasi Raw SQL pada tabel products (PPL-01, PPL-07)
type ProductRepository interface {
	FindAll(ctx context.Context, filter model.ProductFilter) ([]model.Product, error)
	FindByID(ctx context.Context, id string) (*model.Product, error)
	FindBySKU(ctx context.Context, sku string) (*model.Product, error)
	Create(ctx context.Context, p *model.Product) error
	Update(ctx context.Context, p *model.Product) error
	Delete(ctx context.Context, id string) error
	UpdateStock(ctx context.Context, id string, newStock int) error
	UpdateStatus(ctx context.Context, id string, status string) error
	Count(ctx context.Context) (int, error)
}

type productRepository struct {
	db *sql.DB
}

// NewProductRepository menginisialisasi ProductRepository
func NewProductRepository(db *sql.DB) ProductRepository {
	return &productRepository{db: db}
}

// FindAll mengambil daftar produk dengan filter kategori, pencarian, dan status (PPL-01, PPL-07)
func (r *productRepository) FindAll(ctx context.Context, filter model.ProductFilter) ([]model.Product, error) {
	baseQuery := `
		SELECT 
			p.id, p.category_id, COALESCE(c.name, '') AS category_name,
			p.name, p.sku, p.price, p.wholesale_min_qty, p.wholesale_price,
			p.weight, p.stock, p.min_stock_alert, 
			COALESCE(p.description, '') AS description, 
			COALESCE(p.image, '') AS image, 
			p.status, p.created_at, p.updated_at
		FROM products p
		JOIN categories c ON p.category_id = c.id
		WHERE 1=1
	`
	var conditions []string
	var args []interface{}

	// Filter status produk ('active', 'inactive', 'low-stock')
	if filter.Status == "low-stock" {
		conditions = append(conditions, "p.stock <= p.min_stock_alert")
	} else if filter.Status != "" && filter.Status != "all" {
		conditions = append(conditions, "p.status = ?")
		args = append(args, filter.Status)
	}

	// Filter Kategori (PPL-01)
	if filter.Category != "" && filter.Category != "Semua Kategori" {
		conditions = append(conditions, "(c.name = ? OR c.slug = ?)")
		args = append(args, filter.Category, filter.Category)
	}

	// Filter Pencarian Teks (Nama atau SKU)
	if filter.Search != "" {
		searchTerm := "%" + strings.TrimSpace(filter.Search) + "%"
		conditions = append(conditions, "(p.name LIKE ? OR p.sku LIKE ?)")
		args = append(args, searchTerm, searchTerm)
	}

	if len(conditions) > 0 {
		baseQuery += " AND " + strings.Join(conditions, " AND ")
	}

	// Pengurutan (Sorting)
	switch filter.Sort {
	case "cheapest":
		baseQuery += " ORDER BY p.price ASC"
	case "priciest":
		baseQuery += " ORDER BY p.price DESC"
	case "latest":
		baseQuery += " ORDER BY p.created_at DESC"
	default:
		baseQuery += " ORDER BY p.id ASC"
	}

	rows, err := r.db.QueryContext(ctx, baseQuery, args...)
	if err != nil {
		return nil, fmt.Errorf("gagal query produk: %w", err)
	}
	defer rows.Close()

	var products []model.Product
	for rows.Next() {
		var p model.Product
		err := rows.Scan(
			&p.ID,
			&p.CategoryID,
			&p.CategoryName,
			&p.Name,
			&p.SKU,
			&p.Price,
			&p.WholesaleMinQty,
			&p.WholesalePrice,
			&p.Weight,
			&p.Stock,
			&p.MinStockAlert,
			&p.Description,
			&p.Image,
			&p.Status,
			&p.CreatedAt,
			&p.UpdatedAt,
		)
		if err != nil {
			return nil, fmt.Errorf("gagal membaca row produk: %w", err)
		}
		products = append(products, p)
	}

	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("error iterasi baris produk: %w", err)
	}

	return products, nil
}

// FindByID mencari detail satu produk berdasarkan ID primer (misal: 'PRD-001')
func (r *productRepository) FindByID(ctx context.Context, id string) (*model.Product, error) {
	query := `
		SELECT 
			p.id, p.category_id, COALESCE(c.name, '') AS category_name,
			p.name, p.sku, p.price, p.wholesale_min_qty, p.wholesale_price,
			p.weight, p.stock, p.min_stock_alert, 
			COALESCE(p.description, '') AS description, 
			COALESCE(p.image, '') AS image, 
			p.status, p.created_at, p.updated_at
		FROM products p
		JOIN categories c ON p.category_id = c.id
		WHERE p.id = ?
		LIMIT 1
	`
	row := r.db.QueryRowContext(ctx, query, id)

	var p model.Product
	err := row.Scan(
		&p.ID,
		&p.CategoryID,
		&p.CategoryName,
		&p.Name,
		&p.SKU,
		&p.Price,
		&p.WholesaleMinQty,
		&p.WholesalePrice,
		&p.Weight,
		&p.Stock,
		&p.MinStockAlert,
		&p.Description,
		&p.Image,
		&p.Status,
		&p.CreatedAt,
		&p.UpdatedAt,
	)

	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, nil
		}
		return nil, fmt.Errorf("gagal mencari detail produk: %w", err)
	}

	return &p, nil
}

// FindBySKU mencari produk berdasarkan kode SKU unik
func (r *productRepository) FindBySKU(ctx context.Context, sku string) (*model.Product, error) {
	query := `
		SELECT 
			p.id, p.category_id, COALESCE(c.name, '') AS category_name,
			p.name, p.sku, p.price, p.wholesale_min_qty, p.wholesale_price,
			p.weight, p.stock, p.min_stock_alert, 
			COALESCE(p.description, '') AS description, 
			COALESCE(p.image, '') AS image, 
			p.status, p.created_at, p.updated_at
		FROM products p
		JOIN categories c ON p.category_id = c.id
		WHERE p.sku = ?
		LIMIT 1
	`
	row := r.db.QueryRowContext(ctx, query, sku)

	var p model.Product
	err := row.Scan(
		&p.ID,
		&p.CategoryID,
		&p.CategoryName,
		&p.Name,
		&p.SKU,
		&p.Price,
		&p.WholesaleMinQty,
		&p.WholesalePrice,
		&p.Weight,
		&p.Stock,
		&p.MinStockAlert,
		&p.Description,
		&p.Image,
		&p.Status,
		&p.CreatedAt,
		&p.UpdatedAt,
	)

	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, nil
		}
		return nil, fmt.Errorf("gagal mencari produk by sku: %w", err)
	}

	return &p, nil
}

// Create menambahkan data master produk baru ke database MySQL (PPL-07)
func (r *productRepository) Create(ctx context.Context, p *model.Product) error {
	query := `
		INSERT INTO products (
			id, category_id, name, sku, price, wholesale_min_qty, wholesale_price,
			weight, stock, min_stock_alert, description, image, status
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`
	_, err := r.db.ExecContext(ctx, query,
		p.ID, p.CategoryID, p.Name, p.SKU, p.Price, p.WholesaleMinQty, p.WholesalePrice,
		p.Weight, p.Stock, p.MinStockAlert, p.Description, p.Image, p.Status,
	)
	if err != nil {
		return fmt.Errorf("gagal insert produk: %w", err)
	}
	return nil
}

// Update memperbarui data produk master (PPL-07)
func (r *productRepository) Update(ctx context.Context, p *model.Product) error {
	query := `
		UPDATE products 
		SET category_id = ?, name = ?, sku = ?, price = ?, wholesale_min_qty = ?,
		    wholesale_price = ?, weight = ?, stock = ?, min_stock_alert = ?,
		    description = ?, image = ?, status = ?
		WHERE id = ?
	`
	_, err := r.db.ExecContext(ctx, query,
		p.CategoryID, p.Name, p.SKU, p.Price, p.WholesaleMinQty,
		p.WholesalePrice, p.Weight, p.Stock, p.MinStockAlert,
		p.Description, p.Image, p.Status, p.ID,
	)
	if err != nil {
		return fmt.Errorf("gagal update produk: %w", err)
	}
	return nil
}

// Delete menghapus produk dari database (PPL-07)
func (r *productRepository) Delete(ctx context.Context, id string) error {
	query := `DELETE FROM products WHERE id = ?`
	_, err := r.db.ExecContext(ctx, query, id)
	if err != nil {
		return fmt.Errorf("gagal delete produk: %w", err)
	}
	return nil
}

// UpdateStock memperbarui stok inventaris produk secara cepat (PPL-07)
func (r *productRepository) UpdateStock(ctx context.Context, id string, newStock int) error {
	query := `UPDATE products SET stock = ? WHERE id = ?`
	_, err := r.db.ExecContext(ctx, query, newStock, id)
	if err != nil {
		return fmt.Errorf("gagal update stok produk: %w", err)
	}
	return nil
}

// UpdateStatus mengubah status aktif/nonaktif produk (PPL-07)
func (r *productRepository) UpdateStatus(ctx context.Context, id string, status string) error {
	query := `UPDATE products SET status = ? WHERE id = ?`
	_, err := r.db.ExecContext(ctx, query, status, id)
	if err != nil {
		return fmt.Errorf("gagal update status produk: %w", err)
	}
	return nil
}

// Count menghitung total produk yang tersimpan
func (r *productRepository) Count(ctx context.Context) (int, error) {
	var count int
	err := r.db.QueryRowContext(ctx, `SELECT COUNT(*) FROM products`).Scan(&count)
	return count, err
}
