package service

import (
	"context"
	"fmt"

	"github.com/hadi/backend-toko-manfaat/model"
	"github.com/hadi/backend-toko-manfaat/repository"
)

// CategoryService menyediakan logika bisnis untuk kategori produk
type CategoryService interface {
	GetAll(ctx context.Context) ([]model.Category, error)
	GetAllCategories(ctx context.Context) ([]model.Category, error) // Alias kompatibilitas
}

type categoryService struct {
	categoryRepo repository.CategoryRepository
}

// NewCategoryService membuat instance CategoryService baru
func NewCategoryService(categoryRepo repository.CategoryRepository) CategoryService {
	return &categoryService{categoryRepo: categoryRepo}
}

// GetAll mengambil seluruh kategori ATK
func (s *categoryService) GetAll(ctx context.Context) ([]model.Category, error) {
	categories, err := s.categoryRepo.FindAll(ctx)
	if err != nil {
		return nil, fmt.Errorf("gagal memuat daftar kategori: %w", err)
	}
	return categories, nil
}

// GetAllCategories alias kompatibilitas penamaan
func (s *categoryService) GetAllCategories(ctx context.Context) ([]model.Category, error) {
	return s.GetAll(ctx)
}
