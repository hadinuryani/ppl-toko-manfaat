package handler

import (
	"errors"
	"fmt"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/hadi/backend-toko-manfaat/model"
	"github.com/hadi/backend-toko-manfaat/service"
)

// OrderHandler menangani request pembuatan pesanan & integrasi pembayaran Midtrans (PPL-04)
type OrderHandler struct {
	orderService service.OrderService
}

// NewOrderHandler membuat instance OrderHandler baru
func NewOrderHandler(orderService service.OrderService) *OrderHandler {
	return &OrderHandler{orderService: orderService}
}

func getAuthenticatedContext(c *gin.Context) (int64, string, bool) {
	uidVal, exists := c.Get("userID")
	if !exists {
		return 0, "", false
	}
	uid, ok := uidVal.(int64)
	if !ok || uid <= 0 {
		return 0, "", false
	}
	role := ""
	if roleVal, rExists := c.Get("userRole"); rExists {
		if rStr, rOk := roleVal.(string); rOk {
			role = rStr
		}
	}
	return uid, role, true
}

func (h *OrderHandler) authorizeOrderAccess(c *gin.Context, orderID string) (*model.Order, bool) {
	uid, role, ok := getAuthenticatedContext(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{
			"success": false,
			"message": "Silakan login terlebih dahulu untuk mengakses pesanan.",
		})
		return nil, false
	}

	order, err := h.orderService.GetOrderByID(c.Request.Context(), orderID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "Gagal memuat rincian pesanan",
			"error":   err.Error(),
		})
		return nil, false
	}
	if order == nil {
		c.JSON(http.StatusNotFound, gin.H{
			"success": false,
			"message": "Pesanan tidak ditemukan",
		})
		return nil, false
	}

	if role != "admin" && (order.UserID == nil || *order.UserID != uid) {
		c.JSON(http.StatusForbidden, gin.H{
			"success": false,
			"message": "Akses ditolak: pesanan ini bukan milik akun Anda.",
		})
		return nil, false
	}

	return order, true
}

// CreateOrder membuat pesanan baru dan menerbitkan token Snap Midtrans (POST /api/orders)
func (h *OrderHandler) CreateOrder(c *gin.Context) {
	uid, role, ok := getAuthenticatedContext(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{
			"success": false,
			"message": "Silakan login sebagai Pembeli (Customer) terlebih dahulu sebelum melakukan checkout.",
		})
		return
	}

	// Validasi Peran: Admin/Pemilik Toko tidak diperkenankan melakukan pembelian barang
	if role == "admin" {
		c.JSON(http.StatusForbidden, gin.H{
			"success": false,
			"message": "Akun Admin/Pemilik Toko tidak dapat melakukan pembelian barang. Silakan login sebagai Pembeli (Customer).",
		})
		return
	}

	var req model.CreateOrderRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Data formulir pesanan tidak valid",
			"error":   err.Error(),
		})
		return
	}

	res, err := h.orderService.CreateOrder(c.Request.Context(), &uid, &req)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": err.Error(),
		})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"success": true,
		"message": "Pesanan berhasil dibuat. Silakan selesaikan pembayaran.",
		"data":    res,
	})
}

// SimulatePayment menyimulasikan konfirmasi pembayaran sukses dari Midtrans Sandbox (POST /api/payment/simulate)
func (h *OrderHandler) SimulatePayment(c *gin.Context) {
	var req model.PaymentSimulationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Parameter Order ID wajib disertakan",
			"error":   err.Error(),
		})
		return
	}

	if _, allowed := h.authorizeOrderAccess(c, req.OrderID); !allowed {
		return
	}

	if err := h.orderService.SimulatePaymentSuccess(c.Request.Context(), req.OrderID); err != nil {
		statusCode := http.StatusInternalServerError
		if strings.Contains(strings.ToLower(err.Error()), "tidak ditemukan") {
			statusCode = http.StatusNotFound
		}
		c.JSON(statusCode, gin.H{
			"success": false,
			"message": "Gagal mengonfirmasi status pembayaran",
			"error":   err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Pembayaran Midtrans Sandbox berhasil diverifikasi!",
	})
}

// HandlePaymentNotification memproses webhook callback resmi dari Midtrans (POST /api/payment/notification) (PPL-04)
func (h *OrderHandler) HandlePaymentNotification(c *gin.Context) {
	var req model.MidtransNotificationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Payload notifikasi Midtrans tidak valid (order_id wajib diisi)",
			"error":   err.Error(),
		})
		return
	}

	newStatus, err := h.orderService.HandlePaymentNotification(c.Request.Context(), &req)
	if err != nil {
		if errors.Is(err, service.ErrInvalidMidtransSignature) {
			c.JSON(http.StatusUnauthorized, gin.H{
				"success": false,
				"message": "Signature notifikasi Midtrans tidak valid",
			})
			return
		}
		statusCode := http.StatusInternalServerError
		if strings.Contains(strings.ToLower(err.Error()), "tidak ditemukan") {
			statusCode = http.StatusNotFound
		}
		c.JSON(statusCode, gin.H{
			"success": false,
			"message": "Gagal memproses notifikasi pembayaran Midtrans",
			"error":   err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": fmt.Sprintf("Notifikasi Midtrans berhasil diproses (status: %s)", newStatus),
		"status":  newStatus,
	})
}

// GetOrderDetail mengambil detail pesanan milik pembeli yang login atau admin (GET /api/orders/:id)
func (h *OrderHandler) GetOrderDetail(c *gin.Context) {
	id := c.Param("id")
	order, allowed := h.authorizeOrderAccess(c, id)
	if !allowed {
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    order,
	})
}

// GetCustomerOrders mengambil riwayat pesanan khusus milik pembeli yang login (GET /api/customer/orders) (PPL-05)
func (h *OrderHandler) GetCustomerOrders(c *gin.Context) {
	uid, _, ok := getAuthenticatedContext(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{
			"success": false,
			"message": "Silakan login terlebih dahulu untuk melihat riwayat pesanan Anda.",
		})
		return
	}

	status := c.Query("status")
	orders, err := h.orderService.GetCustomerOrders(c.Request.Context(), &uid, status)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "Gagal memuat riwayat pesanan",
			"error":   err.Error(),
		})
		return
	}
	if orders == nil {
		orders = []model.Order{}
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"count":   len(orders),
		"data":    orders,
	})
}

// ConfirmReceived mengonfirmasi bahwa pembeli telah menerima paket pesanan (status 'completed') (PPL-05)
func (h *OrderHandler) ConfirmReceived(c *gin.Context) {
	id := c.Param("id")
	if id == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "ID pesanan wajib disertakan",
		})
		return
	}

	if _, allowed := h.authorizeOrderAccess(c, id); !allowed {
		return
	}

	if err := h.orderService.ConfirmOrderReceived(c.Request.Context(), id); err != nil {
		if errors.Is(err, service.ErrOrderNotFound) {
			c.JSON(http.StatusNotFound, gin.H{
				"success": false,
				"message": "Pesanan tidak ditemukan",
			})
			return
		}
		if errors.Is(err, service.ErrInvalidOrderStatus) {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"message": err.Error(),
			})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "Gagal mengonfirmasi penerimaan pesanan",
			"error":   err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Pesanan telah dikonfirmasi selesai. Terima kasih telah berbelanja di Toko Manfaat!",
	})
}

// PayOrder menerbitkan token Snap Midtrans untuk melanjutkan pembayaran pesanan berstatus pending (POST /api/orders/:id/pay)
func (h *OrderHandler) PayOrder(c *gin.Context) {
	id := c.Param("id")
	if _, allowed := h.authorizeOrderAccess(c, id); !allowed {
		return
	}

	res, err := h.orderService.ResumeOrderPayment(c.Request.Context(), id)
	if err != nil {
		if errors.Is(err, service.ErrOrderNotFound) {
			c.JSON(http.StatusNotFound, gin.H{
				"success": false,
				"message": "Pesanan tidak ditemukan",
			})
			return
		}
		if errors.Is(err, service.ErrInvalidOrderStatus) {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"message": err.Error(),
			})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "Gagal menyiapkan sesi pembayaran Midtrans",
			"error":   err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Sesi pembayaran Midtrans siap dilanjutkan.",
		"data":    res,
	})
}

// CancelOrder membatalkan pesanan berstatus pending milik pembeli & mengembalikan stok (PATCH /api/customer/orders/:id/cancel)
func (h *OrderHandler) CancelOrder(c *gin.Context) {
	id := c.Param("id")
	if _, allowed := h.authorizeOrderAccess(c, id); !allowed {
		return
	}

	if err := h.orderService.CancelOrder(c.Request.Context(), id); err != nil {
		if errors.Is(err, service.ErrOrderNotFound) {
			c.JSON(http.StatusNotFound, gin.H{
				"success": false,
				"message": "Pesanan tidak ditemukan",
			})
			return
		}
		if errors.Is(err, service.ErrInvalidOrderStatus) {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"message": err.Error(),
			})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "Gagal membatalkan pesanan",
			"error":   err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Pesanan berhasil dibatalkan dan stok produk telah dikembalikan.",
	})
}

// GetAdminOrders mengambil seluruh pesanan masuk untuk dashboard admin (GET /api/admin/orders) (PPL-08)
func (h *OrderHandler) GetAdminOrders(c *gin.Context) {
	status := c.Query("status")
	orders, err := h.orderService.GetAllOrders(c.Request.Context(), status)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "Gagal memuat seluruh pesanan masuk",
			"error":   err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"count":   len(orders),
		"data":    orders,
	})
}

// UpdateTracking memperbarui nomor resi kurir dan mengubah status menjadi 'shipped' (PATCH /api/admin/orders/:id/tracking) (PPL-08)
func (h *OrderHandler) UpdateTracking(c *gin.Context) {
	id := c.Param("id")
	if id == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "ID pesanan wajib disertakan",
		})
		return
	}

	var req model.UpdateTrackingRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Nomor resi wajib diisi",
			"error":   err.Error(),
		})
		return
	}

	if err := h.orderService.UpdateTrackingNumber(c.Request.Context(), id, req.TrackingNumber); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "Gagal memperbarui nomor resi pengiriman",
			"error":   err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Nomor resi kurir berhasil diinput! Pesanan beralih ke status Dalam Pengiriman.",
	})
}

// UpdateStatus memperbarui status pesanan secara manual oleh admin (PATCH /api/admin/orders/:id/status) (PPL-08)
func (h *OrderHandler) UpdateStatus(c *gin.Context) {
	id := c.Param("id")
	var req model.UpdateOrderStatusRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Status baru pesanan wajib diisi",
			"error":   err.Error(),
		})
		return
	}

	if err := h.orderService.UpdateOrderStatus(c.Request.Context(), id, req.Status); err != nil {
		if errors.Is(err, service.ErrOrderNotFound) {
			c.JSON(http.StatusNotFound, gin.H{
				"success": false,
				"message": "Pesanan tidak ditemukan",
			})
			return
		}
		if errors.Is(err, service.ErrInvalidOrderStatus) {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"message": err.Error(),
			})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "Gagal memperbarui status pesanan",
			"error":   err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": fmt.Sprintf("Status pesanan berhasil diperbarui menjadi '%s'.", req.Status),
	})
}

