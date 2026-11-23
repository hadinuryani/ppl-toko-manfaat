package model

import "time"

// SalesHistory merepresentasikan entitas riwayat penjualan 3 pekan terakhir (PPL-09)
type SalesHistory struct {
	ID          int64     `json:"id"`
	ProductID   string    `json:"productId"`
	WeekMinus2  int       `json:"weekMinus2"`  // Penjualan 2 pekan lalu (Dt-2)
	WeekMinus1  int       `json:"weekMinus1"`  // Penjualan 1 pekan lalu (Dt-1)
	WeekCurrent int       `json:"weekCurrent"` // Penjualan pekan berjalan (Dt)
	CreatedAt   time.Time `json:"createdAt"`
	UpdatedAt   time.Time `json:"updatedAt"`
}

// RestockRecommendation DTO hasil kalkulasi algoritma Simple Moving Average (SMA) 3 Periode (PPL-09)
type RestockRecommendation struct {
	ProductID        string  `json:"productId"`
	ProductName      string  `json:"name"`
	SKU              string  `json:"sku"`
	CategoryName     string  `json:"category"`
	Stock            int     `json:"stock"`
	MinStockAlert    int     `json:"minStockAlert"`
	WeekMinus2       int     `json:"weekMinus2"`
	WeekMinus1       int     `json:"weekMinus1"`
	WeekCurrent      int     `json:"weekCurrent"`
	TotalSales3Weeks int     `json:"totalSales3Weeks"`
	SMA              float64 `json:"sma"`
	RoundedSMA       int     `json:"roundedSMA"`
	Deficit          int     `json:"deficit"`
	RecommendedOrder int     `json:"recommendedOrder"`
	IsCritical       bool    `json:"isCritical"`
}

// UpdateSalesHistoryRequest payload untuk memperbarui data histori penjualan produk
type UpdateSalesHistoryRequest struct {
	WeekMinus2  int `json:"weekMinus2" binding:"min=0"`
	WeekMinus1  int `json:"weekMinus1" binding:"min=0"`
	WeekCurrent int `json:"weekCurrent" binding:"min=0"`
}

