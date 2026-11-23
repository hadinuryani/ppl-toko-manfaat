package service

import (
	"context"
	"math"

	"github.com/hadi/backend-toko-manfaat/model"
	"github.com/hadi/backend-toko-manfaat/repository"
)

// RestockService antarmuka layanan estimasi restock dengan algoritma SMA 3 Periode (PPL-09)
type RestockService interface {
	GetRecommendations(ctx context.Context) ([]model.RestockRecommendation, error)
	UpdateHistory(ctx context.Context, productID string, req *model.UpdateSalesHistoryRequest) error
}

type restockService struct {
	repo repository.SalesHistoryRepository
}

// NewRestockService membuat instance RestockService baru
func NewRestockService(repo repository.SalesHistoryRepository) RestockService {
	return &restockService{repo: repo}
}

// GetRecommendations menghitung rekomendasi restock untuk seluruh produk aktif menggunakan rumus SMA 3 Periode
func (s *restockService) GetRecommendations(ctx context.Context) ([]model.RestockRecommendation, error) {
	rawData, err := s.repo.GetRawProductSalesData(ctx)
	if err != nil {
		return nil, err
	}

	for i := range rawData {
		w2 := rawData[i].WeekMinus2
		w1 := rawData[i].WeekMinus1
		w0 := rawData[i].WeekCurrent
		stock := rawData[i].Stock

		// Hitung Total Penjualan 3 Pekan
		totalSales := w2 + w1 + w0
		rawData[i].TotalSales3Weeks = totalSales

		// Rumus Simple Moving Average: (D(t-2) + D(t-1) + D(t)) / 3
		sma := float64(totalSales) / 3.0
		// Pembulatan 2 desimal untuk display
		rawData[i].SMA = math.Round(sma*100) / 100

		// Pembulatan ke atas (Ceil) untuk estimasi kebutuhan unit fisik
		roundedSMA := int(math.Ceil(sma))
		rawData[i].RoundedSMA = roundedSMA

		// Defisit Kebutuhan = Kebutuhan Estimasi - Stok Gudang Saat Ini
		deficit := roundedSMA - stock
		rawData[i].Deficit = deficit

		// Rekomendasi Pesan Ulang: max(0, Defisit)
		if deficit > 0 {
			rawData[i].RecommendedOrder = deficit
		} else {
			rawData[i].RecommendedOrder = 0
		}

		// Status Kritis jika stok saat ini lebih kecil dari rata-rata kebutuhan pekan depan
		rawData[i].IsCritical = stock < roundedSMA
	}

	return rawData, nil
}

// UpdateHistory memperbarui histori penjualan 3 pekan untuk produk tertentu (misal setelah simulasi)
func (s *restockService) UpdateHistory(ctx context.Context, productID string, req *model.UpdateSalesHistoryRequest) error {
	return s.repo.UpsertSalesHistory(ctx, productID, req.WeekMinus2, req.WeekMinus1, req.WeekCurrent)
}

