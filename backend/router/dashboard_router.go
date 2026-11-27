package router

import (
	"github.com/gin-gonic/gin"
	"github.com/hadi/backend-toko-manfaat/config"
	"github.com/hadi/backend-toko-manfaat/handler"
)

// SetupDashboardRoutes mendaftarkan endpoint ringkasan penjualan & dashboard omzet (PPL-10)
func SetupDashboardRoutes(apiGroup *gin.RouterGroup, h *handler.DashboardHandler, jwtCfg *config.JWTConfig) {
	adminDashboard := apiGroup.Group("/admin/dashboard")
	{
		adminDashboard.GET("/stats", h.GetOverview)
	}
}

