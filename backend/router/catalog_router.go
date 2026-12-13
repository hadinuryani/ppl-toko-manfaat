package router

import (
	"github.com/gin-gonic/gin"
	"github.com/hadi/backend-toko-manfaat/config"
	"github.com/hadi/backend-toko-manfaat/handler"
	"github.com/hadi/backend-toko-manfaat/middleware"
)

// SetupCatalogRoutes mendaftarkan endpoint untuk Kategori, Katalog Produk, dan Admin Master Produk (PPL-01, PPL-07)
func SetupCatalogRoutes(apiGroup *gin.RouterGroup, catHandler *handler.CategoryHandler, prodHandler *handler.ProductHandler, jwtCfg *config.JWTConfig) {
	// Endpoint Kategori ATK
	apiGroup.GET("/categories", catHandler.GetCategories)

	// Endpoint Katalog Produk Pembeli (PPL-01)
	apiGroup.GET("/products", prodHandler.GetCatalog)
	apiGroup.GET("/products/:id", prodHandler.GetDetail)

	// Endpoint Pengelolaan Master Produk & Stok Pemilik Toko / Admin (PPL-07)
	adminProducts := apiGroup.Group("/admin/products")
	adminProducts.Use(middleware.JWTMiddleware(jwtCfg), middleware.RequireAdmin())
	{
		adminProducts.GET("", prodHandler.GetCatalog)
		adminProducts.POST("", prodHandler.Create)
		adminProducts.PUT("/:id", prodHandler.Update)
		adminProducts.DELETE("/:id", prodHandler.Delete)
		adminProducts.PATCH("/:id/stock", prodHandler.UpdateStock)
		adminProducts.PATCH("/:id/status", prodHandler.UpdateStatus)
		adminProducts.POST("/upload-image", prodHandler.UploadImage)
	}
}
