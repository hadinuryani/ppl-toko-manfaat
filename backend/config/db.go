package config

import (
	"fmt"
)

// DatabaseConfig menyimpan parameter koneksi database MySQL
type DatabaseConfig struct {
	Connection string
	Host       string
	Port       string
	Database   string
	Username   string
	Password   string
}

func loadDatabaseConfig() DatabaseConfig {
	// Mendukung naming standar DB_NAME (umum di Go, Docker, 12-factor) dengan fallback DB_DATABASE
	dbName := getEnv("DB_NAME", "")
	if dbName == "" {
		dbName = getEnv("DB_DATABASE", "toko_manfaat")
	}

	// Mendukung naming standar DB_USER dengan fallback DB_USERNAME
	dbUser := getEnv("DB_USER", "")
	if dbUser == "" {
		dbUser = getEnv("DB_USERNAME", "root")
	}

	return DatabaseConfig{
		Connection: getEnv("DB_CONNECTION", "mysql"),
		Host:       getEnv("DB_HOST", "127.0.0.1"),
		Port:       getEnv("DB_PORT", "3306"),
		Database:   dbName,
		Username:   dbUser,
		Password:   getEnv("DB_PASSWORD", ""),
	}
}

// DSN mengembalikan Data Source Name untuk driver MySQL / GORM
// Format: username:password@tcp(host:port)/database?charset=utf8mb4&parseTime=True&loc=Local
func (d *DatabaseConfig) DSN() string {
	return fmt.Sprintf(
		"%s:%s@tcp(%s:%s)/%s?charset=utf8mb4&parseTime=True&loc=Local",
		d.Username,
		d.Password,
		d.Host,
		d.Port,
		d.Database,
	)
}
