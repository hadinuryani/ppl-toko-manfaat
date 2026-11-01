package main

import (
	"log"

	"github.com/hadi/backend-toko-manfaat/config"
	"github.com/hadi/backend-toko-manfaat/database"
)

func main() {
	cfg := config.LoadConfig()

	db, err := database.Connect(&cfg.DB)
	if err != nil {
		log.Fatalf("[FATAL] Gagal menghubungkan ke database MySQL: %v\n", err)
	}
	defer database.Close()

	if err := database.SeedAll(db); err != nil {
		log.Fatalf("[FATAL] Gagal menjalankan seeding: %v\n", err)
	}

	log.Println("[DONE] Seeding database Toko Manfaat selesai dengan sukses!")
}
