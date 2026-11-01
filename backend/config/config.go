package config

import (
	"log"
	"os"

	"github.com/joho/godotenv"
)

// Config adalah struktur master konfigurasi backend Toko Manfaat
type Config struct {
	App      AppConfig
	DB       DatabaseConfig
	JWT      JWTConfig
	Payment  PaymentConfig
	Shipping ShippingConfig
	Ongkir   ShippingConfig // Alias backward compatibility
}

// LoadConfig memuat environment variable dari file .env beserta default fallbacks
func LoadConfig() *Config {
	// Muat file .env jika ada (tidak panic jika file tidak ditemukan di server produksi)
	if err := godotenv.Load(); err != nil {
		log.Println("[INFO] File .env tidak ditemukan, menggunakan nilai environment system / fallback default.")
	}

	shippingCfg := loadShippingConfig()

	return &Config{
		App:      loadAppConfig(),
		DB:       loadDatabaseConfig(),
		JWT:      loadJWTConfig(),
		Payment:  loadPaymentConfig(),
		Shipping: shippingCfg,
		Ongkir:   shippingCfg,
	}
}

// getEnv membaca variabel environment dengan fallback nilai default jika tidak ditemukan
func getEnv(key string, fallback string) string {
	val, exists := os.LookupEnv(key)
	if !exists || val == "" {
		return fallback
	}
	return val
}
