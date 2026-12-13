package service

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/hadi/backend-toko-manfaat/model"
	"github.com/hadi/backend-toko-manfaat/repository"
)

// ErrProductNotFound error jika produk tidak ditemukan
var ErrProductNotFound = errors.New("produk ATK tidak ditemukan")

// ErrSKUAlreadyExists error jika kode SKU sudah digunakan
var ErrSKUAlreadyExists = errors.New("kode SKU produk sudah terdaftar")

// ErrInvalidProductImage error jika URL/path gambar tidak valid atau terlalu panjang
var ErrInvalidProductImage = errors.New("tautan foto produk tidak valid (gunakan URL gambar maksimal 255 karakter atau upload file)")

func normalizeAndValidateProductImage(raw string) (string, error) {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return "", nil
	}
	lower := strings.ToLower(trimmed)
	if strings.HasPrefix(lower, "data:") || strings.HasPrefix(lower, "blob:") {
		return "", ErrInvalidProductImage
	}
	if len(trimmed) > 255 {
		return "", ErrInvalidProductImage
	}
	return trimmed, nil
}

// ProductService mendefinisikan logika bisnis katalog & master produk (PPL-01, PPL-07)
type ProductService interface {
	GetCatalog(ctx context.Context, filter model.ProductFilter) ([]model.Product, error)
	GetProductDetail(ctx context.Context, id string) (*model.Product, error)
	FindByID(ctx context.Context, id string) (*model.Product, error)
	CreateProduct(ctx context.Context, req *model.CreateProductRequest) (*model.Product, error)
	Create(ctx context.Context, req *model.CreateProductRequest) (*model.Product, error)
	UpdateProduct(ctx context.Context, id string, req *model.UpdateProductRequest) (*model.Product, error)
	Update(ctx context.Context, id string, req *model.UpdateProductRequest) (*model.Product, error)
	DeleteProduct(ctx context.Context, id string) error
	Delete(ctx context.Context, id string) error
	UpdateStock(ctx context.Context, id string, newStock int) error
	UpdateStatus(ctx context.Context, id string, status string) error
}

type productService struct {
	productRepo  repository.ProductRepository
	categoryRepo repository.CategoryRepository
}

// NewProductService membuat instance ProductService baru
func NewProductService(productRepo repository.ProductRepository, categoryRepo repository.CategoryRepository) ProductService {
	return &productService{
		productRepo:  productRepo,
		categoryRepo: categoryRepo,
	}
}

// GetCatalog mengambil daftar produk dengan filter dan pencarian
func (s *productService) GetCatalog(ctx context.Context, filter model.ProductFilter) ([]model.Product, error) {
	// Pada katalog umum jika status kosong, tampilkan yang aktif saja
	if filter.Status == "" {
		filter.Status = "active"
	}

	products, err := s.productRepo.FindAll(ctx, filter)
	if err != nil {
		return nil, fmt.Errorf("gagal memuat katalog produk: %w", err)
	}

	if products == nil {
		products = []model.Product{}
	}

	return products, nil
}

// GetProductDetail mengambil rincian satu produk ATK
func (s *productService) GetProductDetail(ctx context.Context, id string) (*model.Product, error) {
	product, err := s.productRepo.FindByID(ctx, id)
	if err != nil {
		return nil, fmt.Errorf("gagal memuat detail produk: %w", err)
	}
	if product == nil {
		return nil, ErrProductNotFound
	}
	return product, nil
}

// CreateProduct menambahkan produk ATK baru ke master database (PPL-07)
func (s *productService) CreateProduct(ctx context.Context, req *model.CreateProductRequest) (*model.Product, error) {
	sku := strings.TrimSpace(req.SKU)

	// 1. Cek apakah SKU sudah pernah terdaftar
	existing, err := s.productRepo.FindBySKU(ctx, sku)
	if err != nil {
		return nil, fmt.Errorf("gagal verifikasi SKU: %w", err)
	}
	if existing != nil {
		return nil, ErrSKUAlreadyExists
	}

	// 2. Cari category ID berdasarkan nama kategori
	categoryID := int64(1) // Default ID jika kategori tidak ditemukan
	if s.categoryRepo != nil {
		categories, err := s.categoryRepo.FindAll(ctx)
		if err == nil {
			for _, c := range categories {
				if strings.EqualFold(c.Name, req.Category) || strings.EqualFold(c.Slug, req.Category) {
					categoryID = c.ID
					break
				}
			}
		}
	}

	// 3. Generate ID unik untuk produk baru
	count, _ := s.productRepo.Count(ctx)
	productID := fmt.Sprintf("PRD-%03d", count+1)

	// Pastikan ID unik
	for {
		existingID, _ := s.productRepo.FindByID(ctx, productID)
		if existingID == nil {
			break
		}
		count++
		productID = fmt.Sprintf("PRD-%03d", count+1)
	}

	imageURL, err := normalizeAndValidateProductImage(req.Image)
	if err != nil {
		return nil, err
	}

	status := strings.TrimSpace(req.Status)
	if status == "" {
		status = "active"
	}

	now := time.Now()
	product := &model.Product{
		ID:              productID,
		CategoryID:      categoryID,
		CategoryName:    req.Category,
		Name:            strings.TrimSpace(req.Name),
		SKU:             sku,
		Price:           req.Price,
		WholesaleMinQty: req.WholesaleMinQty,
		WholesalePrice:  req.WholesalePrice,
		Weight:          req.Weight,
		Stock:           req.Stock,
		MinStockAlert:   req.MinStockAlert,
		Description:     strings.TrimSpace(req.Description),
		Image:           imageURL,
		Status:          status,
		CreatedAt:       now,
		UpdatedAt:       now,
	}

	if err := s.productRepo.Create(ctx, product); err != nil {
		return nil, fmt.Errorf("gagal menyimpan produk baru: %w", err)
	}

	return product, nil
}

// UpdateProduct memperbarui data master produk ATK (PPL-07)
func (s *productService) UpdateProduct(ctx context.Context, id string, req *model.UpdateProductRequest) (*model.Product, error) {
	product, err := s.productRepo.FindByID(ctx, id)
	if err != nil {
		return nil, fmt.Errorf("gagal mencari produk: %w", err)
	}
	if product == nil {
		return nil, ErrProductNotFound
	}

	sku := strings.TrimSpace(req.SKU)
	if sku != "" && !strings.EqualFold(sku, product.SKU) {
		existing, err := s.productRepo.FindBySKU(ctx, sku)
		if err != nil {
			return nil, fmt.Errorf("gagal verifikasi SKU: %w", err)
		}
		if existing != nil && existing.ID != id {
			return nil, ErrSKUAlreadyExists
		}
	}

	imageURL, err := normalizeAndValidateProductImage(req.Image)
	if err != nil {
		return nil, err
	}

	// Cari category ID jika kategori berubah
	categoryID := product.CategoryID
	categoryName := product.CategoryName
	if s.categoryRepo != nil && strings.TrimSpace(req.Category) != "" {
		categoryName = strings.TrimSpace(req.Category)
		categories, err := s.categoryRepo.FindAll(ctx)
		if err == nil {
			for _, c := range categories {
				if strings.EqualFold(c.Name, req.Category) || strings.EqualFold(c.Slug, req.Category) {
					categoryID = c.ID
					categoryName = c.Name
					break
				}
			}
		}
	}

	product.CategoryID = categoryID
	product.CategoryName = categoryName
	product.Name = strings.TrimSpace(req.Name)
	product.SKU = sku
	product.Price = req.Price
	product.WholesaleMinQty = req.WholesaleMinQty
	product.WholesalePrice = req.WholesalePrice
	product.Weight = req.Weight
	product.Stock = req.Stock
	product.MinStockAlert = req.MinStockAlert
	product.Description = strings.TrimSpace(req.Description)
	product.Image = imageURL
	if req.Status != "" {
		product.Status = req.Status
	}

	if err := s.productRepo.Update(ctx, product); err != nil {
		return nil, fmt.Errorf("gagal memperbarui produk: %w", err)
	}

	return product, nil
}

// DeleteProduct menghapus produk ATK dari katalog master (PPL-07)
func (s *productService) DeleteProduct(ctx context.Context, id string) error {
	product, err := s.productRepo.FindByID(ctx, id)
	if err != nil {
		return fmt.Errorf("gagal verifikasi produk: %w", err)
	}
	if product == nil {
		return ErrProductNotFound
	}

	return s.productRepo.Delete(ctx, id)
}

// UpdateStock memperbarui stok produk secara langsung (PPL-07)
func (s *productService) UpdateStock(ctx context.Context, id string, newStock int) error {
	product, err := s.productRepo.FindByID(ctx, id)
	if err != nil {
		return fmt.Errorf("gagal verifikasi produk: %w", err)
	}
	if product == nil {
		return ErrProductNotFound
	}

	return s.productRepo.UpdateStock(ctx, id, newStock)
}

// UpdateStatus mengubah status aktif/nonaktif produk (PPL-07)
func (s *productService) UpdateStatus(ctx context.Context, id string, status string) error {
	product, err := s.productRepo.FindByID(ctx, id)
	if err != nil {
		return fmt.Errorf("gagal verifikasi produk: %w", err)
	}
	if product == nil {
		return ErrProductNotFound
	}

	return s.productRepo.UpdateStatus(ctx, id, status)
}

// FindByID alias idiomatik untuk GetProductDetail
func (s *productService) FindByID(ctx context.Context, id string) (*model.Product, error) {
	return s.GetProductDetail(ctx, id)
}

// Create alias idiomatik untuk CreateProduct
func (s *productService) Create(ctx context.Context, req *model.CreateProductRequest) (*model.Product, error) {
	return s.CreateProduct(ctx, req)
}

// Update alias idiomatik untuk UpdateProduct
func (s *productService) Update(ctx context.Context, id string, req *model.UpdateProductRequest) (*model.Product, error) {
	return s.UpdateProduct(ctx, id, req)
}

// Delete alias idiomatik untuk DeleteProduct
func (s *productService) Delete(ctx context.Context, id string) error {
	return s.DeleteProduct(ctx, id)
}

