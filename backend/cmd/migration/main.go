package main

import (
	"flag"
	"fmt"
	"log"
	"os"

	"github.com/hadi/backend-toko-manfaat/config"
	"github.com/hadi/backend-toko-manfaat/database"
)

func main() {
	// Definisikan flags --up dan --down
	upFlag := flag.Bool("up", false, "Jalankan seluruh migrasi database (Migrate UP)")
	downFlag := flag.Bool("down", false, "Rollback seluruh tabel database (Migrate DOWN)")
	flag.Parse()

	// Dukung fleksibel: '--up', '-up', 'up', '--down', '-down', 'down'
	action := ""
	if *upFlag {
		action = "up"
	} else if *downFlag {
		action = "down"
	} else if len(os.Args) > 1 {
		arg := os.Args[1]
		if arg == "up" || arg == "--up" || arg == "-up" {
			action = "up"
		} else if arg == "down" || arg == "--down" || arg == "-down" {
			action = "down"
		}
	}

	if action == "" {
		fmt.Println("=============================================================")
		fmt.Println(" CLI DATABASE MIGRATION - TOKO MANFAAT (PPL)")
		fmt.Println("=============================================================")
		fmt.Println("Gunakan salah satu perintah berikut:")
		fmt.Println("  go run ./cmd/migration --up     (Menerapkan seluruh tabel database)")
		fmt.Println("  go run ./cmd/migration --down   (Membatalkan / Drop seluruh tabel)")
		fmt.Println("=============================================================")
		os.Exit(1)
	}

	// 1. Muat konfigurasi dari file .env
	cfg := config.LoadConfig()

	// 2. Hubungkan ke database MySQL
	db, err := database.Connect(&cfg.DB)
	if err != nil {
		log.Fatalf("[FATAL] Gagal menghubungkan ke database MySQL: %v\nPastikan MySQL (XAMPP/Docker) sudah berjalan dan database '%s' sudah dibuat.", err, cfg.DB.Database)
	}
	defer database.Close()

	// 3. Eksekusi aksi migrasi sesuai flag pilihan
	if action == "up" {
		log.Println("[START] Memulai proses MIGRATE UP ...")
		if err := database.MigrateUp(db); err != nil {
			log.Fatalf("[FATAL] Migrasi UP gagal: %v\n", err)
		}
		log.Println("[DONE] Seluruh tabel database Toko Manfaat telah siap digunakan!")
	} else if action == "down" {
		log.Println("[START] Memulai proses MIGRATE DOWN (Rollback) ...")
		if err := database.MigrateDown(db); err != nil {
			log.Fatalf("[FATAL] Migrasi DOWN gagal: %v\n", err)
		}
		log.Println("[DONE] Seluruh tabel database Toko Manfaat telah berhasil dibatalkan.")
	}
}
