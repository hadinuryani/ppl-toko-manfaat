package main

import (
	"fmt"
	"log"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/hadi/backend-toko-manfaat/config"
	"github.com/hadi/backend-toko-manfaat/database"
	"github.com/hadi/backend-toko-manfaat/handler"
	"github.com/hadi/backend-toko-manfaat/middleware"
	"github.com/hadi/backend-toko-manfaat/repository"
	"github.com/hadi/backend-toko-manfaat/router"
	"github.com/hadi/backend-toko-manfaat/service"
)

func main() {
	// 1. Muat Konfigurasi dari .env
	cfg := config.LoadConfig()

	// 2. Inisialisasi Koneksi Database MySQL (Raw SQL - database/sql)
	db, err := database.Connect(&cfg.DB)
	if err != nil {
		log.Printf("[WARN] Tidak dapat terhubung ke MySQL secara langsung (Pastikan XAMPP/MySQL aktif): %v\n", err)
	} else {
		defer database.Close()
	}

	// 3. Atur Mode Gin (Release pada production, Debug pada development)
	if cfg.App.IsProduction() {
		gin.SetMode(gin.ReleaseMode)
	} else {
		gin.SetMode(gin.DebugMode)
	}

	// 4. Inisialisasi Router Gin & Pasang Middleware Global
	r := gin.New()
	r.Use(gin.Logger())
	r.Use(middleware.RecoveryMiddleware())
	r.Use(middleware.CORSMiddleware(cfg.App.FrontendURL))

	// Static Route untuk melayani file upload gambar produk
	r.Static("/uploads", "./uploads")

	// Grouping Endpoint API
	apiGroup := r.Group("/api")

	// Health Check Route
	apiGroup.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"status":  "ok",
			"app":     cfg.App.Name,
			"version": "1.0.0",
		})
	})

	// =========================================================================
	// [PPL-06] Inisialisasi Layer Modul Autentikasi Pengguna (Login & Register)
	// =========================================================================
	userRepo := repository.NewUserRepository(db)
	authService := service.NewAuthService(userRepo, &cfg.JWT)
	authHandler := handler.NewAuthHandler(authService)

	router.SetupAuthRoutes(apiGroup, authHandler, &cfg.JWT)

	// =========================================================================
	// [PPL-01] Inisialisasi Layer Modul Katalog & Kategori Produk ATK
	// =========================================================================
	catRepo := repository.NewCategoryRepository(db)
	catService := service.NewCategoryService(catRepo)
	catHandler := handler.NewCategoryHandler(catService)

	prodRepo := repository.NewProductRepository(db)
	prodService := service.NewProductService(prodRepo, catRepo)
	prodHandler := handler.NewProductHandler(prodService)

	router.SetupCatalogRoutes(apiGroup, catHandler, prodHandler, &cfg.JWT)

	// =========================================================================
	// [PPL-02] Inisialisasi Layer Modul Keranjang Belanja & Diskon Grosir
	// =========================================================================
	cartService := service.NewCartService(prodRepo)
	cartHandler := handler.NewCartHandler(cartService)

	router.SetupCartRoutes(apiGroup, cartHandler)

	// =========================================================================
	// [PPL-05] Inisialisasi Layer Modul Riwayat & Status Pesanan Pembeli (Order)
	// =========================================================================
	orderRepo := repository.NewOrderRepository(db)
	orderService := service.NewOrderService(orderRepo, prodRepo, &cfg.Payment)
	orderHandler := handler.NewOrderHandler(orderService)

	router.SetupOrderRoutes(apiGroup, orderHandler, &cfg.JWT)

	// =========================================================================
	// [PPL-03] Inisialisasi Layer Modul Integrasi Ongkir Kurir (JNE/J&T)
	// =========================================================================
	shippingService := service.NewShippingService(&cfg.Shipping)
	shippingHandler := handler.NewShippingHandler(shippingService)

	router.SetupShippingRoutes(apiGroup, shippingHandler)

	// =========================================================================
	// [PPL-09] Inisialisasi Layer Modul Estimasi Restock SMA 3 Periode
	// =========================================================================
	salesHistoryRepo := repository.NewSalesHistoryRepository(db)
	restockService := service.NewRestockService(salesHistoryRepo)
	restockHandler := handler.NewRestockHandler(restockService)

	router.SetupRestockRoutes(apiGroup, restockHandler, &cfg.JWT)

	// =========================================================================
	// [PPL-10] Inisialisasi Layer Modul Ringkasan Penjualan & Dashboard Omzet
	// =========================================================================
	dashboardRepo := repository.NewDashboardRepository(db)
	dashboardService := service.NewDashboardService(dashboardRepo, orderRepo)
	dashboardHandler := handler.NewDashboardHandler(dashboardService)

	router.SetupDashboardRoutes(apiGroup, dashboardHandler, &cfg.JWT)

	// Jalankan Server HTTP Gin
	serverAddr := fmt.Sprintf(":%s", cfg.App.Port)
	log.Printf("[INFO] Server %s siap berjalan di http://localhost%s\n", cfg.App.Name, serverAddr)
	if err := r.Run(serverAddr); err != nil {
		log.Fatalf("[FATAL] Gagal menjalankan server Gin: %v\n", err)
	}
}
