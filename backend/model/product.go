package model

import "time"

// Product merepresentasikan entitas produk ATK pada tabel 'products'
type Product struct {
	ID              string    `json:"id"`
	CategoryID      int64     `json:"category_id"`
	CategoryName    string    `json:"category"` // Nama kategori via JOIN
	Name            string    `json:"name"`
	SKU             string    `json:"sku"`
	Price           int64     `json:"price"`
	WholesaleMinQty int       `json:"wholesaleMinQty"`
	WholesalePrice  int64     `json:"wholesalePrice"`
	Weight          int       `json:"weight"`
	Stock           int       `json:"stock"`
	MinStockAlert   int       `json:"minStockAlert"`
	Description     string    `json:"description"`
	Image           string    `json:"image"`
	Status          string    `json:"status"` // 'active' | 'inactive'
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`
}

// ProductFilter parameter pencarian & filter untuk katalog produk (PPL-01)
type ProductFilter struct {
	Category string `form:"category"`
	Search   string `form:"q"`
	Status   string `form:"status"` // 'all' | 'active' | 'inactive' | 'low-stock'
	Sort     string `form:"sort"`   // 'cheapest' | 'priciest' | 'latest'
}

// CreateProductRequest payload pembuatan produk baru (PPL-07)
type CreateProductRequest struct {
	Name            string `json:"name" binding:"required"`
	Category        string `json:"category" binding:"required"` // Nama kategori, misal: "Buku & Kertas"
	SKU             string `json:"sku" binding:"required"`
	Price           int64  `json:"price" binding:"min=0"`
	WholesaleMinQty int    `json:"wholesaleMinQty"`
	WholesalePrice  int64  `json:"wholesalePrice"`
	Weight          int    `json:"weight" binding:"required,min=1"`
	Stock           int    `json:"stock" binding:"min=0"`
	MinStockAlert   int    `json:"minStockAlert"`
	Description     string `json:"description"`
	Image           string `json:"image"`
	Status          string `json:"status"` // default: "active"
}

// UpdateProductRequest payload pengeditan produk yang sudah ada (PPL-07)
type UpdateProductRequest struct {
	Name            string `json:"name" binding:"required"`
	Category        string `json:"category" binding:"required"`
	SKU             string `json:"sku" binding:"required"`
	Price           int64  `json:"price" binding:"min=0"`
	WholesaleMinQty int    `json:"wholesaleMinQty"`
	WholesalePrice  int64  `json:"wholesalePrice"`
	Weight          int    `json:"weight" binding:"required,min=1"`
	Stock           int    `json:"stock" binding:"min=0"`
	MinStockAlert   int    `json:"minStockAlert"`
	Description     string `json:"description"`
	Image           string `json:"image"`
	Status          string `json:"status"`
}

// UpdateStockRequest payload pembaruan stok cepat (PPL-07)
type UpdateStockRequest struct {
	Stock int `json:"stock" binding:"min=0"`
}

// UpdateProductStatusRequest payload pengubahan status aktif/nonaktif (PPL-07)
type UpdateProductStatusRequest struct {
	Status string `json:"status" binding:"required"` // "active" | "inactive"
}
