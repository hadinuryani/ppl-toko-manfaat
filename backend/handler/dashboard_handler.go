package handler

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/hadi/backend-toko-manfaat/service"
)

// DashboardHandler menangani request analitik dashboard admin (PPL-10)
type DashboardHandler struct {
	dashboardService service.DashboardService
}

// NewDashboardHandler membuat instance DashboardHandler baru
func NewDashboardHandler(dashboardService service.DashboardService) *DashboardHandler {
	return &DashboardHandler{dashboardService: dashboardService}
}

// GetOverview mengembalikan ringkasan omzet, grafik penjualan, produk terlaris, dan pesanan terbaru (GET /api/admin/dashboard/stats)
func (h *DashboardHandler) GetOverview(c *gin.Context) {
	period := c.DefaultQuery("period", "7_days")
	overview, err := h.dashboardService.GetOverview(c.Request.Context(), period)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "Gagal memuat analitik dashboard penjualan",
			"error":   err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Analitik penjualan dan omzet berhasil dimuat",
		"data":    overview,
	})
}

