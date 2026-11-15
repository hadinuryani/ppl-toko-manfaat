package handler

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/hadi/backend-toko-manfaat/model"
	"github.com/hadi/backend-toko-manfaat/service"
)

// ShippingHandler menangani endpoint API tarif kurir dan kota tujuan (PPL-03)
type ShippingHandler struct {
	shippingService service.ShippingService
}

// NewShippingHandler membuat instance ShippingHandler baru
func NewShippingHandler(shippingService service.ShippingService) *ShippingHandler {
	return &ShippingHandler{shippingService: shippingService}
}

// GetCities mengambil daftar kota tujuan pengiriman (GET /api/shipping/cities)
func (h *ShippingHandler) GetCities(c *gin.Context) {
	cities := h.shippingService.GetDestinationCities(c.Request.Context())
	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    cities,
	})
}

// CalculateCost menghitung tarif ongkir kurir JNE/J&T (POST /api/shipping/cost)
func (h *ShippingHandler) CalculateCost(c *gin.Context) {
	var req model.ShippingCostRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Parameter hitung ongkir tidak valid (destination_city dan weight wajib diisi)",
			"error":   err.Error(),
		})
		return
	}

	result, err := h.shippingService.CalculateCost(c.Request.Context(), &req)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "Gagal menghitung tarif ongkir",
			"error":   err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    result,
	})
}

