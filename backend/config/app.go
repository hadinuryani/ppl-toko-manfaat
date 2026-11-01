package config

// AppConfig menyimpan konfigurasi dasar server aplikasi Toko Manfaat
type AppConfig struct {
	Name        string
	Env         string
	Port        string
	AppURL      string
	FrontendURL string
}

func loadAppConfig() AppConfig {
	return AppConfig{
		Name:        getEnv("APP_NAME", "Toko Manfaat API"),
		Env:         getEnv("APP_ENV", "development"),
		Port:        getEnv("APP_PORT", "8080"),
		AppURL:      getEnv("APP_URL", "http://localhost:8080"),
		FrontendURL: getEnv("FRONTEND_URL", "http://localhost:5173"),
	}
}

// IsProduction memeriksa apakah aplikasi berjalan di environment produksi
func (a *AppConfig) IsProduction() bool {
	return a.Env == "production"
}
