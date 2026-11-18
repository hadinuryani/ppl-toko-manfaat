package config

// ShippingConfig menyimpan konfigurasi API Tarif Pengiriman Kurir (PPL-03)
type ShippingConfig struct {
	APIKey       string
	BaseURL      string
	OriginCityID string // ID Destinasi Komerce Asal Toko Manfaat (Default: 66318 = Sumberrejo, Bojonegoro, Jatim)
}

// OngkirConfig alias untuk kompatibilitas penamaan lokal
type OngkirConfig = ShippingConfig

func loadShippingConfig() ShippingConfig {
	return ShippingConfig{
		APIKey:       getEnv("RAJAONGKIR_API_KEY", ""),
		BaseURL:      getEnv("RAJAONGKIR_BASE_URL", "https://rajaongkir.komerce.id/api/v1"),
		OriginCityID: getEnv("RAJAONGKIR_ORIGIN_CITY_ID", "66318"),
	}
}

func loadOngkirConfig() OngkirConfig {
	return loadShippingConfig()
}
