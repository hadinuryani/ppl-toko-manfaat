package database

import (
	"database/sql"
	"log"
	"time"

	_ "github.com/go-sql-driver/mysql"
	"github.com/hadi/backend-toko-manfaat/config"
)

// DB adalah instance koneksi database Raw SQL (*sql.DB) global
var DB *sql.DB

// Connect menginisialisasi koneksi ke database MySQL menggunakan raw sql (database/sql)
func Connect(cfg *config.DatabaseConfig) (*sql.DB, error) {
	return ConnectMySQL(cfg)
}

// ConnectMySQL menginisialisasi koneksi ke database MySQL menggunakan raw sql (database/sql)
func ConnectMySQL(cfg *config.DatabaseConfig) (*sql.DB, error) {
	dsn := cfg.DSN()

	// Buka handle koneksi database/sql dengan driver "mysql"
	db, err := sql.Open("mysql", dsn)
	if err != nil {
		log.Printf("[ERROR] Format DSN MySQL tidak valid: %v\n", err)
		return nil, err
	}

	// Konfigurasi Database Connection Pooling
	db.SetMaxIdleConns(10)                  // Jumlah koneksi idle maksimum di pool
	db.SetMaxOpenConns(100)                 // Jumlah koneksi aktif maksimum secara bersamaan
	db.SetConnMaxLifetime(1 * time.Hour)    // Masa pakai maksimal satu koneksi
	db.SetConnMaxIdleTime(10 * time.Minute) // Waktu maksimal koneksi idle sebelum dilepas

	// Verifikasi konektivitas riil ke server MySQL (Ping)
	if err := db.Ping(); err != nil {
		log.Printf("[WARN] Tidak dapat melakukan ping ke MySQL (%s:%s/%s): %v\n", cfg.Host, cfg.Port, cfg.Database, err)
		// Tetap simpan handle db agar aplikasi dapat mencoba reconnect saat query dijalankan
		DB = db
		return db, err
	}

	log.Printf("[SUCCESS] Berhasil terhubung ke database MySQL [Raw SQL: %s:%s/%s]\n", cfg.Host, cfg.Port, cfg.Database)

	DB = db
	return db, nil
}

// GetDB mengembalikan instance *sql.DB global untuk eksekusi query raw SQL
func GetDB() *sql.DB {
	return DB
}

// Close menutup pool koneksi database secara graceful saat aplikasi dimatikan
func Close() {
	CloseMySQL()
}

// CloseMySQL menutup pool koneksi database secara graceful saat aplikasi dimatikan
func CloseMySQL() {
	if DB == nil {
		return
	}

	if err := DB.Close(); err != nil {
		log.Printf("[ERROR] Gagal menutup pool koneksi database MySQL: %v\n", err)
	} else {
		log.Println("[INFO] Pool koneksi database MySQL (Raw SQL) berhasil ditutup dengan aman.")
	}
}
