package database

import (
	"context"
	"database/sql"
	"fmt"
	"log"

	"golang.org/x/crypto/bcrypt"
)

// SeedAll menjalankan proses pengisian data awal master ke MySQL.
// Sesuai prinsip sistem produksi & pengujian PPL, produk dan transaksi diinput
// secara manual oleh Admin melalui antarmuka web (sehingga memiliki foto produk asli).
func SeedAll(db *sql.DB) error {
	ctx := context.Background()

	log.Println("[SEED] Memulai proses seeding data master (User & Kategori)...")

	// 1. Seed Users (Admin & Customer awal untuk login - PPL-06)
	if err := seedUsers(ctx, db); err != nil {
		return fmt.Errorf("gagal seed users: %w", err)
	}

	// 2. Seed Categories (Hanya jika tabel categories telah dimigrasi pada PPL-01)
	var catTableExists int
	_ = db.QueryRowContext(ctx, "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'categories'").Scan(&catTableExists)
	if catTableExists > 0 {
		if err := seedCategories(ctx, db); err != nil {
			return fmt.Errorf("gagal seed categories: %w", err)
		}
	}

	log.Println("[SEED] Seeding User berhasil!")
	log.Println("[SEED] Catatan: Produk dan stok diinput manual melalui Dashboard Admin (PPL-07) lengkap dengan foto produk.")
	return nil
}

func seedUsers(ctx context.Context, db *sql.DB) error {
	users := []struct {
		Name     string
		Email    string
		Phone    string
		Password string
		Role     string
	}{
		{
			Name:     "Pemilik Toko Manfaat",
			Email:    "admin@tokomanfaat.com",
			Phone:    "081234567890",
			Password: "admin123",
			Role:     "admin",
		},
		{
			Name:     "Budi Santoso",
			Email:    "budi@gmail.com",
			Phone:    "081398765432",
			Password: "password123",
			Role:     "customer",
		},
	}

	for _, u := range users {
		var exists int
		err := db.QueryRowContext(ctx, "SELECT COUNT(*) FROM users WHERE email = ?", u.Email).Scan(&exists)
		if err != nil {
			return err
		}

		if exists == 0 {
			hashed, err := bcrypt.GenerateFromPassword([]byte(u.Password), bcrypt.DefaultCost)
			if err != nil {
				return err
			}

			_, err = db.ExecContext(ctx,
				"INSERT INTO users (name, email, phone, password, role) VALUES (?, ?, ?, ?, ?)",
				u.Name, u.Email, u.Phone, string(hashed), u.Role,
			)
			if err != nil {
				return err
			}
			log.Printf("[SEED] User dibuat: %s (%s) - Password: %s\n", u.Name, u.Email, u.Password)
		}
	}
	return nil
}

func seedCategories(ctx context.Context, db *sql.DB) error {
	categories := []struct {
		Name string
		Slug string
	}{
		{"Buku & Kertas", "buku-kertas"},
		{"Alat Tulis (Pulpen & Pensil)", "alat-tulis"},
		{"Berkas & Map Organizer", "berkas-map"},
		{"Perekat & Lakban", "perekat-lakban"},
		{"Peralatan Sekolah & Meja", "peralatan-sekolah"},
	}

	for _, c := range categories {
		var exists int
		err := db.QueryRowContext(ctx, "SELECT COUNT(*) FROM categories WHERE slug = ?", c.Slug).Scan(&exists)
		if err != nil {
			return err
		}

		if exists == 0 {
			_, err = db.ExecContext(ctx, "INSERT INTO categories (name, slug) VALUES (?, ?)", c.Name, c.Slug)
			if err != nil {
				return err
			}
			log.Printf("[SEED] Kategori dibuat: %s\n", c.Name)
		}
	}
	return nil
}
