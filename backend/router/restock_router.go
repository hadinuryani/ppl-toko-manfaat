package router

import (
	"github.com/gin-gonic/gin"
	"github.com/hadi/backend-toko-manfaat/config"
	"github.com/hadi/backend-toko-manfaat/handler"
)

// SetupRestockRoutes mendaftarkan endpoint estimasi restock SMA untuk admin (PPL-09)
func SetupRestockRoutes(apiGroup *gin.RouterGroup, h *handler.RestockHandler, jwtCfg *config.JWTConfig) {
	adminRestock := apiGroup.Group("/admin/restock")
	{
		adminRestock.GET("", h.GetRecommendations)
		adminRestock.PUT("/:id/history", h.UpdateHistory)
	}
}
