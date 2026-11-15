package service

import (
	"context"
	"math"
	"strings"

	"github.com/hadi/backend-toko-manfaat/config"
	"github.com/hadi/backend-toko-manfaat/model"
)

// ShippingService mendefinisikan operasi integrasi tarif kurir (PPL-03)
type ShippingService interface {
	GetDestinationCities(ctx context.Context) []model.DestinationCity
	CalculateCost(ctx context.Context, req *model.ShippingCostRequest) (*model.ShippingCostResponse, error)
}

type shippingService struct {
	cfg *config.OngkirConfig
}

// NewShippingService membuat instance ShippingService baru
func NewShippingService(cfg *config.OngkirConfig) ShippingService {
	return &shippingService{cfg: cfg}
}

// Master daftar kota tujuan pengiriman
var defaultDestinationCities = []model.DestinationCity{
	{ID: "444", CityName: "Kab. Sidoarjo", Province: "Jawa Timur", PostalCode: "61219", RateMultiplier: 0.9},
	{ID: "444", CityName: "Kota Surabaya", Province: "Jawa Timur", PostalCode: "60286", RateMultiplier: 1.0},
	{ID: "133", CityName: "Kab. Gresik", Province: "Jawa Timur", PostalCode: "61111", RateMultiplier: 1.15},
	{ID: "256", CityName: "Kota Malang", Province: "Jawa Timur", PostalCode: "65111", RateMultiplier: 1.3},
	{ID: "289", CityName: "Kota Mojokerto", Province: "Jawa Timur", PostalCode: "61311", RateMultiplier: 1.15},
	{ID: "338", CityName: "Kota Pasuruan", Province: "Jawa Timur", PostalCode: "67111", RateMultiplier: 1.2},
	{ID: "399", CityName: "Kota Semarang", Province: "Jawa Tengah", PostalCode: "50131", RateMultiplier: 1.5},
	{ID: "501", CityName: "Kota Yogyakarta", Province: "DI Yogyakarta", PostalCode: "55111", RateMultiplier: 1.5},
	{ID: "22", CityName: "Kota Bandung", Province: "Jawa Barat", PostalCode: "40111", RateMultiplier: 1.7},
	{ID: "152", CityName: "Kota Jakarta Selatan", Province: "DKI Jakarta", PostalCode: "12110", RateMultiplier: 1.8},
	{ID: "114", CityName: "Kota Denpasar", Province: "Bali", PostalCode: "80111", RateMultiplier: 1.9},
}

// GetDestinationCities mengambil daftar kota tujuan yang didukung
func (s *shippingService) GetDestinationCities(ctx context.Context) []model.DestinationCity {
	return defaultDestinationCities
}

// CalculateCost menghitung estimasi ongkir kurir JNE & J&T berdasarkan berat gram dan kota tujuan
func (s *shippingService) CalculateCost(ctx context.Context, req *model.ShippingCostRequest) (*model.ShippingCostResponse, error) {
	// 1. Cari data kota tujuan atau gunakan default Surabaya jika tidak ada
	targetCity := defaultDestinationCities[1] // Default Surabaya
	destNameLower := strings.ToLower(strings.TrimSpace(req.DestinationCity))

	for _, c := range defaultDestinationCities {
		if strings.ToLower(c.CityName) == destNameLower || strings.Contains(destNameLower, strings.ToLower(c.CityName)) {
			targetCity = c
			break
		}
	}

	// 2. Hitung pembulatan berat kurir dalam Kg (minimal 1 kg)
	weightInKg := int(math.Ceil(float64(req.Weight) / 1000.0))
	if weightInKg < 1 {
		weightInKg = 1
	}

	multiplier := targetCity.RateMultiplier

	// 3. Bangun opsi layanan kurir resmi (JNE & J&T Sandbox)
	services := []model.CourierService{
		{
			ID:          "jne-reg",
			CourierCode: "jne",
			CourierName: "JNE Express",
			Service:     "REG (Reguler)",
			Description: "Layanan Pengiriman Reguler JNE",
			Cost:        int64(math.Round(11000.0 * float64(weightInKg) * multiplier)),
			ETD:         "1-2 Hari",
		},
		{
			ID:          "jne-yes",
			CourierCode: "jne",
			CourierName: "JNE Express",
			Service:     "YES (Yakin Esok Sampai)",
			Description: "Layanan Pengiriman Ekspres Esok Hari",
			Cost:        int64(math.Round(19000.0 * float64(weightInKg) * multiplier)),
			ETD:         "1 Hari",
		},
		{
			ID:          "jnt-ez",
			CourierCode: "jnt",
			CourierName: "J&T Express",
			Service:     "EZ (Reguler Standard)",
			Description: "Layanan Pengiriman Standard J&T",
			Cost:        int64(math.Round(12000.0 * float64(weightInKg) * multiplier)),
			ETD:         "1-2 Hari",
		},
		{
			ID:          "jnt-eco",
			CourierCode: "jnt",
			CourierName: "J&T Express",
			Service:     "ECO (Ekonomis)",
			Description: "Layanan Pengiriman Hemat J&T",
			Cost:        int64(math.Round(9500.0 * float64(weightInKg) * multiplier)),
			ETD:         "2-3 Hari",
		},
	}

	// Filter jika kurir tertentu yang dipilih
	requestedCourier := strings.ToLower(strings.TrimSpace(req.Courier))
	if requestedCourier != "" && requestedCourier != "all" {
		var filtered []model.CourierService
		for _, s := range services {
			if s.CourierCode == requestedCourier {
				filtered = append(filtered, s)
			}
		}
		if len(filtered) > 0 {
			services = filtered
		}
	}

	resp := &model.ShippingCostResponse{
		OriginCity:      "Kabupaten Bojonegoro (Toko Manfaat)",
		DestinationCity: targetCity.CityName,
		TotalWeight:     req.Weight,
		WeightInKg:      weightInKg,
		Services:        services,
	}

	return resp, nil
}
