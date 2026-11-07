package handler

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/hadi/backend-toko-manfaat/model"
	"github.com/hadi/backend-toko-manfaat/service"
)

// CartHandler menangani request HTTP untuk perhitungan keranjang & diskon grosir (PPL-02)
type CartHandler struct {
	cartService service.CartService
}

// NewCartHandler membuat instance CartHandler baru
func NewCartHandler(cartService service.CartService) *CartHandler {
	return &CartHandler{cartService: cartService}
}

// Validate memvalidasi stok dan menghitung diskon grosir otomatis (POST /api/cart/validate)
func (h *CartHandler) Validate(c *gin.Context) {
	var req model.CartValidateRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Format daftar item keranjang belanja tidak valid",
			"error":   err.Error(),
		})
		return
	}

	result, err := h.cartService.ValidateAndCalculate(c.Request.Context(), &req)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "Terjadi kesalahan saat memvalidasi keranjang belanja",
			"error":   err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Kalkulasi keranjang belanja berhasil",
		"data":    result,
	})
}

// ValidateCart alias kompatibilitas penamaan handler
func (h *CartHandler) ValidateCart(c *gin.Context) {
	h.Validate(c)
}
