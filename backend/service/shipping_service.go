package service

import (
	"context"
	"encoding/json"
	"fmt"
	"math"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/hadi/backend-toko-manfaat/config"
	"github.com/hadi/backend-toko-manfaat/model"
)

// ShippingService mendefinisikan operasi integrasi tarif kurir (PPL-03)
type ShippingService interface {
	GetDestinationCities(ctx context.Context) []model.DestinationCity
	CalculateCost(ctx context.Context, req *model.ShippingCostRequest) (*model.ShippingCostResponse, error)
}

type shippingService struct {
	cfg        *config.OngkirConfig
	httpClient *http.Client
}

var (
	activeShippingMu      sync.RWMutex
	activeShippingService ShippingService
)

func setActiveShippingService(svc ShippingService) {
	activeShippingMu.Lock()
	activeShippingService = svc
	activeShippingMu.Unlock()
}

func getActiveShippingService() ShippingService {
	activeShippingMu.RLock()
	svc := activeShippingService
	activeShippingMu.RUnlock()
	return svc
}

// NewShippingService membuat instance ShippingService baru
func NewShippingService(cfg *config.OngkirConfig) ShippingService {
	svc := &shippingService{
		cfg: cfg,
		httpClient: &http.Client{
			Timeout: 3 * time.Second,
		},
	}
	setActiveShippingService(svc)
	return svc
}

// Master daftar kota tujuan pengiriman dengan ID Destinasi Komerce v1 terverifikasi
var defaultDestinationCities = []model.DestinationCity{
	{ID: "66318", CityName: "Kab. Bojonegoro", Province: "Jawa Timur", PostalCode: "62191", RateMultiplier: 0.85},
	{ID: "69241", CityName: "Kota Surabaya", Province: "Jawa Timur", PostalCode: "60286", RateMultiplier: 1.0},
	{ID: "70915", CityName: "Kab. Sidoarjo", Province: "Jawa Timur", PostalCode: "61254", RateMultiplier: 1.05},
	{ID: "69379", CityName: "Kab. Gresik", Province: "Jawa Timur", PostalCode: "61111", RateMultiplier: 1.0},
	{ID: "46748", CityName: "Kota Malang", Province: "Jawa Timur", PostalCode: "65111", RateMultiplier: 1.25},
	{ID: "46118", CityName: "Kota Mojokerto", Province: "Jawa Timur", PostalCode: "61311", RateMultiplier: 1.1},
	{ID: "60202", CityName: "Kota Pasuruan", Province: "Jawa Timur", PostalCode: "67111", RateMultiplier: 1.2},
	{ID: "65042", CityName: "Kota Semarang", Province: "Jawa Tengah", PostalCode: "50131", RateMultiplier: 1.4},
	{ID: "31415", CityName: "Kota Yogyakarta", Province: "DI Yogyakarta", PostalCode: "55121", RateMultiplier: 1.45},
	{ID: "4949", CityName: "Kota Bandung", Province: "Jawa Barat", PostalCode: "40111", RateMultiplier: 1.7},
	{ID: "17544", CityName: "Kota Jakarta Selatan", Province: "DKI Jakarta", PostalCode: "12110", RateMultiplier: 1.8},
	{ID: "26062", CityName: "Kota Denpasar", Province: "Bali", PostalCode: "80111", RateMultiplier: 1.9},
}

// komerceCostResponse merepresentasikan struktur respon API RajaOngkir by Komerce v1
type komerceCostResponse struct {
	Meta struct {
		Code    int    `json:"code"`
		Message string `json:"message"`
		Status  string `json:"status"`
	} `json:"meta"`
	Data []struct {
		Name        string `json:"name"`
		Code        string `json:"code"`
		Service     string `json:"service"`
		Description string `json:"description"`
		Cost        int64  `json:"cost"`
		ETD         string `json:"etd"`
	} `json:"data"`
}

// GetDestinationCities mengambil daftar kota tujuan yang didukung
func (s *shippingService) GetDestinationCities(ctx context.Context) []model.DestinationCity {
	return defaultDestinationCities
}

// CalculateCost menghitung estimasi ongkir kurir JNE & J&T berdasarkan berat gram dan kota tujuan
func (s *shippingService) CalculateCost(ctx context.Context, req *model.ShippingCostRequest) (*model.ShippingCostResponse, error) {
	// 1. Cari data kota tujuan secara ketat berdasarkan nama kota atau ID destinasi
	targetCity := findDestinationCity(req.DestinationCity)

	// 2. Hitung pembulatan berat kurir dalam Kg (minimal 1 kg)
	weightInKg := int(math.Ceil(float64(req.Weight) / 1000.0))
	if weightInKg < 1 {
		weightInKg = 1
	}

	requestedCourier := strings.ToLower(strings.TrimSpace(req.Courier))

	// Validasi kurir: jika klien meminta kurir tertentu yang tidak didukung, kembalikan list kosong
	if requestedCourier != "" && requestedCourier != "all" && requestedCourier != "jne" && requestedCourier != "jnt" {
		return &model.ShippingCostResponse{
			OriginCity:      "Kec. Sumberrejo, Kab. Bojonegoro (Toko Manfaat)",
			DestinationCity: targetCity.CityName,
			TotalWeight:     req.Weight,
			WeightInKg:      weightInKg,
			Services:        make([]model.CourierService, 0),
		}, nil
	}

	// 3. Panggil API Live RajaOngkir / Komerce secara paralel (timeout 3 detik) jika konfigurasi valid
	var services []model.CourierService
	if s.hasLiveAPIKey() {
		couriersToQuery := []string{"jne", "jnt"}
		if requestedCourier == "jne" || requestedCourier == "jnt" {
			couriersToQuery = []string{requestedCourier}
		}

		originID := normalizeOriginID(s.cfg.OriginCityID)
		resultsPerCourier := make([][]model.CourierService, len(couriersToQuery))
		var wg sync.WaitGroup

		for idx, code := range couriersToQuery {
			wg.Add(1)
			go func(i int, courierCode string) {
				defer wg.Done()
				liveList, err := s.fetchKomerceDomesticCost(ctx, originID, targetCity.ID, req.Weight, courierCode)
				if err == nil && len(liveList) > 0 {
					resultsPerCourier[i] = liveList
				}
			}(idx, code)
		}
		wg.Wait()

		for _, list := range resultsPerCourier {
			if len(list) > 0 {
				services = append(services, list...)
			}
		}
	}

	// 4. Fallback ke kalkulasi sandbox lokal jika API live belum dikonfigurasi / sedang tidak tersedia
	if len(services) == 0 {
		services = buildFallbackCourierServices(weightInKg, targetCity.RateMultiplier, requestedCourier)
	}

	resp := &model.ShippingCostResponse{
		OriginCity:      "Kec. Sumberrejo, Kab. Bojonegoro (Toko Manfaat)",
		DestinationCity: targetCity.CityName,
		TotalWeight:     req.Weight,
		WeightInKg:      weightInKg,
		Services:        services,
	}

	return resp, nil
}

// normalizeOriginID menormalkan ID asal ke ID destinasi Komerce v1 Sumberrejo, Bojonegoro (66318)
func normalizeOriginID(originID string) string {
	trimmed := strings.TrimSpace(originID)
	if trimmed == "" || trimmed == "5682" || trimmed == "444" {
		return "66318"
	}
	return trimmed
}

// hasLiveAPIKey memeriksa apakah API key dan BaseURL RajaOngkir/Komerce siap digunakan secara live
func (s *shippingService) hasLiveAPIKey() bool {
	if s.cfg == nil {
		return false
	}
	key := strings.TrimSpace(s.cfg.APIKey)
	lowerKey := strings.ToLower(key)
	if key == "" || strings.HasPrefix(lowerKey, "xxxx") || strings.Contains(lowerKey, "mock") {
		return false
	}
	baseURL := strings.ToLower(strings.TrimSpace(s.cfg.BaseURL))
	if baseURL == "" || strings.Contains(baseURL, "api.rajaongkir.com") {
		return false
	}
	return true
}

// fetchKomerceDomesticCost memanggil endpoint POST /calculate/domestic-cost pada RajaOngkir Komerce v1
func (s *shippingService) fetchKomerceDomesticCost(
	ctx context.Context,
	originID string,
	destinationID string,
	weightGram int,
	courierCode string,
) ([]model.CourierService, error) {
	if weightGram < 1 {
		weightGram = 1
	}

	form := url.Values{}
	form.Set("origin", normalizeOriginID(originID))
	form.Set("destination", destinationID)
	form.Set("weight", strconv.Itoa(weightGram))
	form.Set("courier", courierCode)

	endpoint := fmt.Sprintf("%s/calculate/domestic-cost", strings.TrimRight(s.cfg.BaseURL, "/"))
	httpReq, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, strings.NewReader(form.Encode()))
	if err != nil {
		return nil, err
	}

	httpReq.Header.Set("key", s.cfg.APIKey)
	httpReq.Header.Set("Content-Type", "application/x-www-form-urlencoded")

	client := s.httpClient
	if client == nil {
		client = &http.Client{Timeout: 3 * time.Second}
	}

	resp, err := client.Do(httpReq)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("rajaongkir HTTP status %d", resp.StatusCode)
	}

	var kResp komerceCostResponse
	if err := json.NewDecoder(resp.Body).Decode(&kResp); err != nil {
		return nil, err
	}

	if kResp.Meta.Code != 200 || len(kResp.Data) == 0 {
		return nil, fmt.Errorf("rajaongkir meta error: %s", kResp.Meta.Message)
	}

	result := make([]model.CourierService, 0, len(kResp.Data))
	for _, item := range kResp.Data {
		serviceName := strings.TrimSpace(item.Service)
		// Abaikan tier kargo super berat (>130kg / >200kg) agar pilihan kurir ATK tetap relevan
		if strings.Contains(serviceName, "<") || strings.Contains(serviceName, ">") {
			continue
		}

		etd := strings.TrimSpace(item.ETD)
		if etd == "" {
			etd = "2-3 Hari"
		}
		code := strings.ToLower(strings.TrimSpace(item.Code))
		if code == "" {
			code = courierCode
		}
		result = append(result, model.CourierService{
			ID:          fmt.Sprintf("%s-%s", code, strings.ToLower(strings.ReplaceAll(serviceName, " ", "-"))),
			CourierCode: code,
			CourierName: item.Name,
			Service:     serviceName,
			Description: item.Description,
			Cost:        item.Cost,
			ETD:         etd,
		})
	}

	return result, nil
}

// stripCityPrefix menghapus awalan administratif ("kota ", "kab. ", "kabupaten ") untuk pencocokan akurat
func stripCityPrefix(name string) string {
	n := strings.ToLower(strings.TrimSpace(name))
	for _, prefix := range []string{"kabupaten ", "kab. ", "kab ", "kota "} {
		if strings.HasPrefix(n, prefix) {
			return strings.TrimSpace(strings.TrimPrefix(n, prefix))
		}
	}
	return n
}

// findDestinationCity mencari kota tujuan secara ketat berdasarkan ID atau nama kota valid
func findDestinationCity(destination string) model.DestinationCity {
	targetCity := defaultDestinationCities[1] // Default Kota Surabaya
	trimmed := strings.TrimSpace(destination)
	destLower := strings.ToLower(trimmed)
	if destLower == "" {
		return targetCity
	}

	// Kompatibilitas ID kecamatan Sumberrejo lama ("5682") -> Kab. Bojonegoro
	if trimmed == "5682" {
		return defaultDestinationCities[0]
	}

	destCore := stripCityPrefix(destLower)

	// 1. Prioritas: exact match pada ID, nama lengkap, atau nama inti kota
	for _, c := range defaultDestinationCities {
		cityLower := strings.ToLower(c.CityName)
		cityCore := stripCityPrefix(cityLower)
		if c.ID == trimmed || cityLower == destLower || (destCore != "" && cityCore == destCore) {
			return c
		}
	}

	// 2. Sekunder: input lengkap yang memuat nama penuh kota (misal: "Kota Surabaya, Jawa Timur")
	for _, c := range defaultDestinationCities {
		cityLower := strings.ToLower(c.CityName)
		cityCore := stripCityPrefix(cityLower)
		if strings.Contains(destLower, cityLower) || (len(cityCore) >= 4 && strings.Contains(destLower, cityCore)) {
			return c
		}
	}

	return targetCity
}

// buildFallbackCourierServices membangun opsi layanan kurir sandbox lokal dengan filter kurir ketat
func buildFallbackCourierServices(weightInKg int, multiplier float64, requestedCourier string) []model.CourierService {
	allServices := []model.CourierService{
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

	if requestedCourier == "" || requestedCourier == "all" {
		return allServices
	}

	filtered := make([]model.CourierService, 0)
	for _, svc := range allServices {
		if svc.CourierCode == requestedCourier {
			filtered = append(filtered, svc)
		}
	}
	return filtered
}

// calculateAuthoritativeShippingCost menghitung ulang ongkir di sisi server untuk mencegah manipulasi ongkir dari klien
func calculateAuthoritativeShippingCost(
	ctx context.Context,
	destinationCity string,
	totalWeight int,
	courierName string,
	courierService string,
	submittedCost int64,
) (int64, error) {
	if submittedCost < 0 {
		return 0, fmt.Errorf("biaya pengiriman tidak valid")
	}

	weight := totalWeight
	if weight < 1 {
		weight = 1
	}

	courierCode := "all"
	lowerName := strings.ToLower(courierName)
	switch {
	case strings.Contains(lowerName, "jne"):
		courierCode = "jne"
	case strings.Contains(lowerName, "j&t") || strings.Contains(lowerName, "jnt"):
		courierCode = "jnt"
	}

	svc := getActiveShippingService()
	if svc == nil {
		svc = NewShippingService(nil)
	}
	res, err := svc.CalculateCost(ctx, &model.ShippingCostRequest{
		DestinationCity: destinationCity,
		Weight:          weight,
		Courier:         courierCode,
	})
	if err != nil || res == nil || len(res.Services) == 0 {
		weightInKg := int(math.Ceil(float64(weight) / 1000.0))
		if weightInKg < 1 {
			weightInKg = 1
		}
		city := findDestinationCity(destinationCity)
		fallback := buildFallbackCourierServices(weightInKg, city.RateMultiplier, "jne")
		return fallback[0].Cost, nil
	}

	lowerService := strings.ToLower(strings.TrimSpace(courierService))
	for _, option := range res.Services {
		optService := strings.ToLower(strings.TrimSpace(option.Service))
		if optService != "" && (strings.Contains(lowerService, optService) || strings.Contains(optService, lowerService)) {
			return option.Cost, nil
		}
	}

	return res.Services[0].Cost, nil
}
