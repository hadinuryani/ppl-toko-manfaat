package router

import (
	"github.com/gin-gonic/gin"
	"github.com/hadi/backend-toko-manfaat/handler"
)

// SetupShippingRoutes mendaftarkan endpoint kalkulasi ongkir kurir (PPL-03)
func SetupShippingRoutes(apiGroup *gin.RouterGroup, shippingHandler *handler.ShippingHandler) {
	shippingGroup := apiGroup.Group("/shipping")
	{
		shippingGroup.GET("/cities", shippingHandler.GetCities)
		shippingGroup.POST("/cost", shippingHandler.CalculateCost)
	}
}

