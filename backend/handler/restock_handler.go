package handler

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/hadi/backend-toko-manfaat/model"
	"github.com/hadi/backend-toko-manfaat/service"
)

// RestockHandler menangani request estimasi restock SMA (PPL-09)
type RestockHandler struct {
	restockService service.RestockService
}

// NewRestockHandler membuat instance RestockHandler baru
func NewRestockHandler(restockService service.RestockService) *RestockHandler {
	return &RestockHandler{restockService: restockService}
}

// GetRecommendations mengambil seluruh daftar produk beserta hasil perhitungan algoritma SMA 3 Periode (GET /api/admin/restock)
func (h *RestockHandler) GetRecommendations(c *gin.Context) {
	recommendations, err := h.restockService.GetRecommendations(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "Gagal menghitung rekomendasi restock produk",
			"error":   err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Data rekomendasi restock SMA berhasil dimuat",
		"data":    recommendations,
	})
}

// UpdateHistory memperbarui histori penjualan 3 periode suatu produk (PUT /api/admin/restock/:id/history)
func (h *RestockHandler) UpdateHistory(c *gin.Context) {
	productID := c.Param("id")
	var req model.UpdateSalesHistoryRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Data histori penjualan tidak valid",
			"error":   err.Error(),
		})
		return
	}

	if err := h.restockService.UpdateHistory(c.Request.Context(), productID, &req); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "Gagal memperbarui histori penjualan produk",
			"error":   err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Histori penjualan produk berhasil diperbarui",
	})
}

