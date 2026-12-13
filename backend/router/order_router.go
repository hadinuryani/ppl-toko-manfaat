package router

import (
	"github.com/gin-gonic/gin"
	"github.com/hadi/backend-toko-manfaat/config"
	"github.com/hadi/backend-toko-manfaat/handler"
	"github.com/hadi/backend-toko-manfaat/middleware"
)

// SetupOrderRoutes mendaftarkan endpoint Pembuatan Pesanan & Pembayaran Midtrans (PPL-04, PPL-05)
func SetupOrderRoutes(apiGroup *gin.RouterGroup, orderHandler *handler.OrderHandler, jwtCfg *config.JWTConfig) {
	// Endpoint Pesanan Terproteksi JWT (Wajib Login Pembeli; Admin ditolak di handler CreateOrder)
	authRequired := middleware.JWTMiddleware(jwtCfg)

	apiGroup.POST("/orders", authRequired, orderHandler.CreateOrder)
	apiGroup.GET("/orders/:id", authRequired, orderHandler.GetOrderDetail)
	apiGroup.POST("/orders/:id/pay", authRequired, orderHandler.PayOrder)

	// Endpoint Riwayat & Konfirmasi Pesanan Pembeli (PPL-05)
	customerOrders := apiGroup.Group("/customer/orders")
	customerOrders.Use(authRequired)
	{
		customerOrders.GET("", orderHandler.GetCustomerOrders)
		customerOrders.PATCH("/:id/complete", orderHandler.ConfirmReceived)
		customerOrders.PATCH("/:id/cancel", orderHandler.CancelOrder)
	}
	apiGroup.PATCH("/orders/:id/complete", authRequired, orderHandler.ConfirmReceived)
	apiGroup.POST("/orders/:id/confirm-received", authRequired, orderHandler.ConfirmReceived)

	// Endpoint Manajemen Pesanan Admin, Cetak Label & Input Resi (PPL-08)
	adminOrders := apiGroup.Group("/admin/orders")
	adminOrders.Use(authRequired, middleware.RequireAdmin())
	{
		adminOrders.GET("", orderHandler.GetAdminOrders)
		adminOrders.PATCH("/:id/tracking", orderHandler.UpdateTracking)
		adminOrders.PATCH("/:id/status", orderHandler.UpdateStatus)
	}

	// Endpoint Simulasi & Notifikasi Pembayaran Midtrans (PPL-04)
	paymentGroup := apiGroup.Group("/payment")
	{
		paymentGroup.POST("/simulate", authRequired, orderHandler.SimulatePayment)
		paymentGroup.POST("/notification", orderHandler.HandlePaymentNotification) // Webhook callback
	}
}
