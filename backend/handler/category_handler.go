package handler

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/hadi/backend-toko-manfaat/service"
)

// CategoryHandler menangani request HTTP seputar kategori produk (PPL-01)
type CategoryHandler struct {
	categoryService service.CategoryService
}

// NewCategoryHandler membuat instance CategoryHandler baru
func NewCategoryHandler(categoryService service.CategoryService) *CategoryHandler {
	return &CategoryHandler{categoryService: categoryService}
}

// GetAll mengambil seluruh kategori ATK (GET /api/categories)
func (h *CategoryHandler) GetAll(c *gin.Context) {
	categories, err := h.categoryService.GetAll(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "Gagal memuat kategori produk",
			"error":   err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    categories,
	})
}

// GetCategories alias kompatibilitas penamaan handler
func (h *CategoryHandler) GetCategories(c *gin.Context) {
	h.GetAll(c)
}
