package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"

	"github.com/hadi/backend-toko-manfaat/model"
)

// CategoryRepository mendefinisikan operasi Raw SQL untuk tabel categories
type CategoryRepository interface {
	FindAll(ctx context.Context) ([]model.Category, error)
	FindByID(ctx context.Context, id int64) (*model.Category, error)
	FindBySlug(ctx context.Context, slug string) (*model.Category, error)
}

type categoryRepository struct {
	db *sql.DB
}

// NewCategoryRepository menginisialisasi CategoryRepository
func NewCategoryRepository(db *sql.DB) CategoryRepository {
	return &categoryRepository{db: db}
}

// FindAll mengambil seluruh daftar kategori ATK
func (r *categoryRepository) FindAll(ctx context.Context) ([]model.Category, error) {
	query := `SELECT id, name, slug, created_at, updated_at FROM categories ORDER BY id ASC`
	rows, err := r.db.QueryContext(ctx, query)
	if err != nil {
		return nil, fmt.Errorf("gagal query categories: %w", err)
	}
	defer rows.Close()

	var categories []model.Category
	for rows.Next() {
		var c model.Category
		if err := rows.Scan(&c.ID, &c.Name, &c.Slug, &c.CreatedAt, &c.UpdatedAt); err != nil {
			return nil, fmt.Errorf("gagal membaca row category: %w", err)
		}
		categories = append(categories, c)
	}

	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("error iterasi baris category: %w", err)
	}

	return categories, nil
}

// FindByID mencari kategori berdasarkan id
func (r *categoryRepository) FindByID(ctx context.Context, id int64) (*model.Category, error) {
	query := `SELECT id, name, slug, created_at, updated_at FROM categories WHERE id = ? LIMIT 1`
	row := r.db.QueryRowContext(ctx, query, id)

	var c model.Category
	if err := row.Scan(&c.ID, &c.Name, &c.Slug, &c.CreatedAt, &c.UpdatedAt); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, nil
		}
		return nil, fmt.Errorf("gagal mencari category by id: %w", err)
	}
	return &c, nil
}

// FindBySlug mencari kategori berdasarkan slug
func (r *categoryRepository) FindBySlug(ctx context.Context, slug string) (*model.Category, error) {
	query := `SELECT id, name, slug, created_at, updated_at FROM categories WHERE slug = ? LIMIT 1`
	row := r.db.QueryRowContext(ctx, query, slug)

	var c model.Category
	if err := row.Scan(&c.ID, &c.Name, &c.Slug, &c.CreatedAt, &c.UpdatedAt); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, nil
		}
		return nil, fmt.Errorf("gagal mencari category by slug: %w", err)
	}
	return &c, nil
}

