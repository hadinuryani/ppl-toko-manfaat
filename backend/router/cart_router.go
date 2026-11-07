package router

import (
	"github.com/gin-gonic/gin"
	"github.com/hadi/backend-toko-manfaat/handler"
)

// SetupCartRoutes mendaftarkan endpoint Keranjang Belanja & Diskon Grosir (PPL-02)
func SetupCartRoutes(apiGroup *gin.RouterGroup, cartHandler *handler.CartHandler) {
	cartGroup := apiGroup.Group("/cart")
	{
		cartGroup.POST("/validate", cartHandler.ValidateCart)
		cartGroup.POST("/calculate", cartHandler.ValidateCart) // Alias
	}
}

