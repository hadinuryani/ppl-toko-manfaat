package model

// CartItemRequest payload item produk dari keranjang belanja
type CartItemRequest struct {
	ProductID string `json:"product_id" binding:"required"`
	Qty       int    `json:"qty" binding:"required,min=1"`
}

// CartValidateRequest payload validasi & kalkulasi keranjang belanja (PPL-02)
type CartValidateRequest struct {
	Items []CartItemRequest `json:"items" binding:"required"`
}

// CartItemResponse rincian item keranjang yang telah divalidasi oleh database
type CartItemResponse struct {
	ProductID       string `json:"product_id"`
	Name            string `json:"name"`
	SKU             string `json:"sku"`
	Image           string `json:"image"`
	Qty             int    `json:"qty"`
	AvailableStock  int    `json:"available_stock"`
	StockSufficient bool   `json:"stock_sufficient"`
	Price           int64  `json:"price"`
	WholesaleMinQty int    `json:"wholesale_min_qty"`
	WholesalePrice  int64  `json:"wholesale_price"`
	IsWholesale     bool   `json:"is_wholesale"`
	UnitPrice       int64  `json:"unit_price"`
	Subtotal        int64  `json:"subtotal"`
	Savings         int64  `json:"savings"`
	Weight          int    `json:"weight"`
	TotalWeight     int    `json:"total_weight"`
}

// CartCalculationResponse hasil kalkulasi resmi harga, diskon grosir, bobot, dan stok keranjang
type CartCalculationResponse struct {
	Items         []CartItemResponse `json:"items"`
	TotalItems    int                `json:"total_items"`
	ItemsSubtotal int64              `json:"items_subtotal"`
	TotalWeight   int                `json:"total_weight"` // gram
	TotalSavings  int64              `json:"total_savings"`
	IsValid       bool               `json:"is_valid"`
	Warnings      []string           `json:"warnings"`
}

