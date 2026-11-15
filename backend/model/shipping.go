package model

// DestinationCity data kota tujuan pengiriman
type DestinationCity struct {
	ID             string  `json:"id"`
	CityName       string  `json:"city_name"`
	Province       string  `json:"province"`
	PostalCode     string  `json:"postal_code"`
	RateMultiplier float64 `json:"rate_multiplier"` // Pengali tarif dasar jarak dari Toko Sidoarjo
}

// ShippingCostRequest payload permintaan estimasi tarif ongkir kurir (PPL-03)
type ShippingCostRequest struct {
	DestinationCity string `json:"destination_city" binding:"required"`
	Weight          int    `json:"weight" binding:"required,min=1"` // Bobot total paket dalam satuan gram
	Courier         string `json:"courier"`                          // "jne" | "jnt" | "all"
}

// CourierService rincian tarif layanan pengiriman per kurir
type CourierService struct {
	ID          string `json:"id"`
	CourierCode string `json:"courier_code"` // "jne", "jnt", "sicepat"
	CourierName string `json:"courier_name"` // "JNE Express", "J&T Express"
	Service     string `json:"service"`      // "REG", "YES", "EZ"
	Description string `json:"description"`
	Cost        int64  `json:"cost"` // Tarif ongkir final (Rp)
	ETD         string `json:"etd"`  // Estimasi lama pengiriman (Hari)
}

// ShippingCostResponse hasil kalkulasi tarif ongkir resmi
type ShippingCostResponse struct {
	OriginCity      string           `json:"origin_city"`
	DestinationCity string           `json:"destination_city"`
	TotalWeight     int              `json:"total_weight"` // gram
	WeightInKg      int              `json:"weight_in_kg"` // Pembulatan kurir ke atas
	Services        []CourierService `json:"services"`
}

