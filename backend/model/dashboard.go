package model

// DashboardMetrics merepresentasikan indikator kinerja utama (KPI) penjualan (PPL-10)
type DashboardMetrics struct {
	TotalRevenue         int64  `json:"totalRevenue"`
	WeeklyRevenue        int64  `json:"weeklyRevenue"`
	RevenueGrowth        string `json:"revenueGrowth"`
	TotalOrders          int    `json:"totalOrders"`
	OrdersGrowth         string `json:"ordersGrowth"`
	AverageOrderValue    int64  `json:"averageOrderValue"`
	CriticalRestockCount int    `json:"criticalRestockCount"`
	WeeklyTarget         int64  `json:"weeklyTarget"`
	TargetPercentage     int    `json:"targetPercentage"`
	PendingShipmentCount int    `json:"pendingShipmentCount"`
}

// DailySalesItem data batang grafik penjualan harian
type DailySalesItem struct {
	Day    string `json:"day"`
	Amount int64  `json:"amount"`
	Label  string `json:"label"`
	Orders int    `json:"orders"`
}

// TopSellingProduct data produk terlaris di dashboard
type TopSellingProduct struct {
	ProductID  string `json:"productId"`
	Name       string `json:"name"`
	Category   string `json:"category"`
	SoldUnits  int    `json:"soldUnits"`
	TotalSales int64  `json:"totalSales"`
}

// DashboardOverviewResponse agregasi data lengkap untuk dashboard pemilik toko (PPL-10)
type DashboardOverviewResponse struct {
	Metrics      DashboardMetrics    `json:"metrics"`
	SalesChart   []DailySalesItem    `json:"salesChart"`
	TopProducts  []TopSellingProduct `json:"topProducts"`
	RecentOrders []Order             `json:"recentOrders"`
}
