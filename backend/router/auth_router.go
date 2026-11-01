package router

import (
	"github.com/gin-gonic/gin"
	"github.com/hadi/backend-toko-manfaat/config"
	"github.com/hadi/backend-toko-manfaat/handler"
	"github.com/hadi/backend-toko-manfaat/middleware"
)

// SetupAuthRoutes mendaftarkan seluruh endpoint yang berkaitan dengan Autentikasi Pengguna (PPL-06)
func SetupAuthRoutes(apiGroup *gin.RouterGroup, authHandler *handler.AuthHandler, jwtCfg *config.JWTConfig) {
	authGroup := apiGroup.Group("/auth")
	{
		// Endpoint Publik (Dapat diakses tanpa token)
		authGroup.POST("/register", authHandler.Register)
		authGroup.POST("/login", authHandler.Login)

		// Endpoint Terproteksi (Memerlukan header Authorization: Bearer <token>)
		protected := authGroup.Group("")
		protected.Use(middleware.JWTMiddleware(jwtCfg))
		{
			protected.GET("/profile", authHandler.Profile)
		}
	}
}

