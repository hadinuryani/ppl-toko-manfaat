package database

import (
	"database/sql"
	"embed"
	"fmt"
	"log"
	"sort"
	"strings"
)

//go:embed migrations/*.sql
var migrationFS embed.FS

// EnsureSchemaMigrationsTable memastikan tabel pelacak migrasi ada di MySQL
func EnsureSchemaMigrationsTable(db *sql.DB) error {
	query := `
	CREATE TABLE IF NOT EXISTS schema_migrations (
		version VARCHAR(255) PRIMARY KEY,
		applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
	`
	_, err := db.Exec(query)
	return err
}

// MigrateUp menjalankan seluruh file migrasi *.up.sql yang belum pernah dieksekusi secara berurutan
func MigrateUp(db *sql.DB) error {
	if err := EnsureSchemaMigrationsTable(db); err != nil {
		return fmt.Errorf("gagal membuat tabel schema_migrations: %w", err)
	}

	entries, err := migrationFS.ReadDir("migrations")
	if err != nil {
		return fmt.Errorf("gagal membaca direktori migrations: %w", err)
	}

	var upFiles []string
	for _, entry := range entries {
		if !entry.IsDir() && strings.HasSuffix(entry.Name(), ".up.sql") {
			upFiles = append(upFiles, entry.Name())
		}
	}
	sort.Strings(upFiles)

	executedCount := 0
	for _, filename := range upFiles {
		var exists int
		err := db.QueryRow("SELECT COUNT(*) FROM schema_migrations WHERE version = ?", filename).Scan(&exists)
		if err != nil {
			return fmt.Errorf("gagal memeriksa status migrasi %s: %w", filename, err)
		}

		if exists > 0 {
			// File sudah pernah diterapkan sebelumnya
			continue
		}

		content, err := migrationFS.ReadFile("migrations/" + filename)
		if err != nil {
			return fmt.Errorf("gagal membaca file migrasi %s: %w", filename, err)
		}

		log.Printf("[MIGRATE UP] Menjalankan: %s ...\n", filename)

		if _, err := db.Exec(string(content)); err != nil {
			return fmt.Errorf("gagal mengeksekusi migrasi %s: %w", filename, err)
		}

		if _, err := db.Exec("INSERT INTO schema_migrations (version) VALUES (?)", filename); err != nil {
			return fmt.Errorf("gagal mencatat riwayat migrasi %s: %w", filename, err)
		}

		log.Printf("[SUCCESS] %s berhasil diterapkan!\n", filename)
		executedCount++
	}

	if executedCount == 0 {
		log.Println("[INFO] Database sudah up-to-date. Tidak ada migrasi baru yang perlu dijalankan.")
	} else {
		log.Printf("[COMPLETED] Total %d migrasi UP berhasil dieksekusi.\n", executedCount)
	}

	return nil
}

// MigrateDown membatalkan (rollback) seluruh file *.down.sql secara berurutan terbalik
func MigrateDown(db *sql.DB) error {
	if err := EnsureSchemaMigrationsTable(db); err != nil {
		return fmt.Errorf("gagal mengakses tabel schema_migrations: %w", err)
	}

	entries, err := migrationFS.ReadDir("migrations")
	if err != nil {
		return fmt.Errorf("gagal membaca direktori migrations: %w", err)
	}

	var downFiles []string
	for _, entry := range entries {
		if !entry.IsDir() && strings.HasSuffix(entry.Name(), ".down.sql") {
			downFiles = append(downFiles, entry.Name())
		}
	}
	// Urutkan terbalik (6 ke 1) agar tabel turunan di-drop duluan sebelum tabel master (FK safety)
	sort.Sort(sort.Reverse(sort.StringSlice(downFiles)))

	rolledBackCount := 0
	for _, filename := range downFiles {
		upVersion := strings.Replace(filename, ".down.sql", ".up.sql", 1)

		var exists int
		err := db.QueryRow("SELECT COUNT(*) FROM schema_migrations WHERE version = ?", upVersion).Scan(&exists)
		if err != nil {
			return fmt.Errorf("gagal memeriksa status migrasi %s: %w", upVersion, err)
		}

		if exists == 0 {
			continue
		}

		content, err := migrationFS.ReadFile("migrations/" + filename)
		if err != nil {
			return fmt.Errorf("gagal membaca file %s: %w", filename, err)
		}

		log.Printf("[MIGRATE DOWN] Membatalkan: %s ...\n", filename)

		if _, err := db.Exec(string(content)); err != nil {
			return fmt.Errorf("gagal mengeksekusi rollback %s: %w", filename, err)
		}

		if _, err := db.Exec("DELETE FROM schema_migrations WHERE version = ?", upVersion); err != nil {
			return fmt.Errorf("gagal menghapus riwayat migrasi %s: %w", upVersion, err)
		}

		log.Printf("[SUCCESS] %s berhasil di-rollback!\n", filename)
		rolledBackCount++
	}

	if rolledBackCount == 0 {
		log.Println("[INFO] Tidak ada migrasi yang perlu di-rollback.")
	} else {
		log.Printf("[COMPLETED] Total %d migrasi DOWN berhasil di-rollback.\n", rolledBackCount)
	}

	return nil
}
