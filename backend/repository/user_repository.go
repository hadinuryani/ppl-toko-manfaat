package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"

	"github.com/hadi/backend-toko-manfaat/model"
)

// UserRepository mendefinisikan kontrak operasi database tabel users
type UserRepository interface {
	Create(ctx context.Context, user *model.User) error
	FindByEmail(ctx context.Context, email string) (*model.User, error)
	FindByID(ctx context.Context, id int64) (*model.User, error)
	EmailExists(ctx context.Context, email string) (bool, error)
	IsEmailExists(ctx context.Context, email string) (bool, error)
}

// userRepository implementasi UserRepository menggunakan Raw SQL (*sql.DB)
type userRepository struct {
	db *sql.DB
}

// NewUserRepository menginisialisasi repository user baru
func NewUserRepository(db *sql.DB) UserRepository {
	return &userRepository{db: db}
}

// Create menyimpan data user baru ke database MySQL menggunakan Raw SQL
func (r *userRepository) Create(ctx context.Context, user *model.User) error {
	query := `
		INSERT INTO users (name, email, phone, password, role)
		VALUES (?, ?, ?, ?, ?)
	`
	stmt, err := r.db.PrepareContext(ctx, query)
	if err != nil {
		return fmt.Errorf("gagal menyiapkan query insert user: %w", err)
	}
	defer stmt.Close()

	result, err := stmt.ExecContext(ctx, user.Name, user.Email, user.Phone, user.Password, user.Role)
	if err != nil {
		return fmt.Errorf("gagal mengeksekusi insert user: %w", err)
	}

	id, err := result.LastInsertId()
	if err != nil {
		return fmt.Errorf("gagal mendapatkan ID user yang baru dibuat: %w", err)
	}

	user.ID = id
	return nil
}

// FindByEmail mencari pengguna berdasarkan alamat email menggunakan Raw SQL
func (r *userRepository) FindByEmail(ctx context.Context, email string) (*model.User, error) {
	query := `
		SELECT id, name, email, phone, password, role, created_at, updated_at
		FROM users
		WHERE email = ?
		LIMIT 1
	`
	row := r.db.QueryRowContext(ctx, query, email)

	var user model.User
	err := row.Scan(
		&user.ID,
		&user.Name,
		&user.Email,
		&user.Phone,
		&user.Password,
		&user.Role,
		&user.CreatedAt,
		&user.UpdatedAt,
	)

	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, nil // Data pengguna tidak ditemukan
		}
		return nil, fmt.Errorf("gagal mencari user berdasarkan email: %w", err)
	}

	return &user, nil
}

// FindByID mencari pengguna berdasarkan ID primer menggunakan Raw SQL
func (r *userRepository) FindByID(ctx context.Context, id int64) (*model.User, error) {
	query := `
		SELECT id, name, email, phone, password, role, created_at, updated_at
		FROM users
		WHERE id = ?
		LIMIT 1
	`
	row := r.db.QueryRowContext(ctx, query, id)

	var user model.User
	err := row.Scan(
		&user.ID,
		&user.Name,
		&user.Email,
		&user.Phone,
		&user.Password,
		&user.Role,
		&user.CreatedAt,
		&user.UpdatedAt,
	)

	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, nil
		}
		return nil, fmt.Errorf("gagal mencari user berdasarkan id: %w", err)
	}

	return &user, nil
}

// EmailExists memeriksa apakah alamat email sudah terdaftar di database
func (r *userRepository) EmailExists(ctx context.Context, email string) (bool, error) {
	query := `SELECT COUNT(*) FROM users WHERE email = ?`
	var count int
	err := r.db.QueryRowContext(ctx, query, email).Scan(&count)
	if err != nil {
		return false, fmt.Errorf("gagal memeriksa ketersediaan email: %w", err)
	}
	return count > 0, nil
}

// IsEmailExists alias kompatibilitas untuk EmailExists
func (r *userRepository) IsEmailExists(ctx context.Context, email string) (bool, error) {
	return r.EmailExists(ctx, email)
}

