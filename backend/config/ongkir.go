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
		APIKey:       getEnv("RAJAONGKIR_API_KEY", ""),
		BaseURL:      getEnv("RAJAONGKIR_BASE_URL", "https://api.rajaongkir.com/starter"),
		OriginCityID: getEnv("RAJAONGKIR_ORIGIN_CITY_ID", "444"),
	}
}

func loadOngkirConfig() OngkirConfig {
	return loadShippingConfig()
}
