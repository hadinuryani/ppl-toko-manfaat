package config

// ShippingConfig menyimpan konfigurasi API Tarif Pengiriman Kurir (PPL-03)
type ShippingConfig struct {
	APIKey       string
	BaseURL      string
	OriginCityID string // ID Kota Asal Toko Manfaat (Default: 444 = Kab. Sidoarjo / Surabaya, Jatim)
}

// OngkirConfig alias untuk kompatibilitas penamaan lokal
type OngkirConfig = ShippingConfig

func loadShippingConfig() ShippingConfig {
	return ShippingConfig{
		APIKey:       getEnv("RAJAONGKIR_API_KEY", "KBQLMIYc9ac0a6a1af30bb5bQYb0PHop"),
		BaseURL:      getEnv("RAJAONGKIR_BASE_URL", "https://rajaongkir.komerce.id/api/v1"),
		OriginCityID: getEnv("RAJAONGKIR_ORIGIN_CITY_ID", "5682"),
	}
}

func loadOngkirConfig() OngkirConfig {
	return loadShippingConfig()
}
