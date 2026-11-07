package service

import (
	"context"
	"fmt"

	"github.com/hadi/backend-toko-manfaat/model"
	"github.com/hadi/backend-toko-manfaat/repository"
)

// CartService mendefinisikan logika kalkulasi keranjang & diskon grosir (PPL-02)
type CartService interface {
	ValidateAndCalculate(ctx context.Context, req *model.CartValidateRequest) (*model.CartCalculationResponse, error)
}

type cartService struct {
	productRepo repository.ProductRepository
}

// NewCartService membuat instance CartService baru
func NewCartService(productRepo repository.ProductRepository) CartService {
	return &cartService{productRepo: productRepo}
}

// ValidateAndCalculate memvalidasi ketersediaan stok & menghitung skema harga grosir otomatis
func (s *cartService) ValidateAndCalculate(ctx context.Context, req *model.CartValidateRequest) (*model.CartCalculationResponse, error) {
	resp := &model.CartCalculationResponse{
		Items:         []model.CartItemResponse{},
		TotalItems:    0,
		ItemsSubtotal: 0,
		TotalWeight:   0,
		TotalSavings:  0,
		IsValid:       true,
		Warnings:      []string{},
	}

	for _, reqItem := range req.Items {
		product, err := s.productRepo.FindByID(ctx, reqItem.ProductID)
		if err != nil {
			return nil, fmt.Errorf("gagal memvalidasi produk %s: %w", reqItem.ProductID, err)
		}

		if product == nil {
			resp.IsValid = false
			resp.Warnings = append(resp.Warnings, fmt.Sprintf("Produk dengan ID %s tidak ditemukan dalam katalog.", reqItem.ProductID))
			continue
		}

		if product.Status != "active" {
			resp.IsValid = false
			resp.Warnings = append(resp.Warnings, fmt.Sprintf("Produk '%s' saat ini sedang tidak aktif/tersedia.", product.Name))
			continue
		}

		// Validasi Stok
		stockSufficient := product.Stock >= reqItem.Qty
		if !stockSufficient {
			resp.IsValid = false
			resp.Warnings = append(resp.Warnings, fmt.Sprintf("Stok '%s' tidak mencukupi (Tersedia: %d pcs, Diminta: %d pcs).", product.Name, product.Stock, reqItem.Qty))
		}

		// Logika Diskon Grosir Otomatis (PPL-02)
		// Jika kuantitas >= wholesale_min_qty dan wholesale_price valid
		hasWholesaleTier := product.WholesaleMinQty > 0 && product.WholesalePrice > 0 && product.WholesalePrice < product.Price
		isWholesale := hasWholesaleTier && reqItem.Qty >= product.WholesaleMinQty

		var unitPrice int64 = product.Price
		var savingsPerUnit int64 = 0

		if isWholesale {
			unitPrice = product.WholesalePrice
			savingsPerUnit = product.Price - product.WholesalePrice
		}

		itemSubtotal := unitPrice * int64(reqItem.Qty)
		itemSavings := savingsPerUnit * int64(reqItem.Qty)
		itemTotalWeight := product.Weight * reqItem.Qty

		itemResp := model.CartItemResponse{
			ProductID:       product.ID,
			Name:            product.Name,
			SKU:             product.SKU,
			Image:           product.Image,
			Qty:             reqItem.Qty,
			AvailableStock:  product.Stock,
			StockSufficient: stockSufficient,
			Price:           product.Price,
			WholesaleMinQty: product.WholesaleMinQty,
			WholesalePrice:  product.WholesalePrice,
			IsWholesale:     isWholesale,
			UnitPrice:       unitPrice,
			Subtotal:        itemSubtotal,
			Savings:         itemSavings,
			Weight:          product.Weight,
			TotalWeight:     itemTotalWeight,
		}

		resp.Items = append(resp.Items, itemResp)
		resp.TotalItems += reqItem.Qty
		resp.ItemsSubtotal += itemSubtotal
		resp.TotalWeight += itemTotalWeight
		resp.TotalSavings += itemSavings
	}

	return resp, nil
}

