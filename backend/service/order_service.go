package service

import (
	"context"
	"fmt"
	"math/rand"
	"strings"
	"time"

	"github.com/hadi/backend-toko-manfaat/config"
	"github.com/hadi/backend-toko-manfaat/model"
	"github.com/hadi/backend-toko-manfaat/repository"
)

// OrderService mendefinisikan alur pembuatan pesanan & integrasi Midtrans Sandbox (PPL-04, PPL-05, PPL-08)
type OrderService interface {
	CreateOrder(ctx context.Context, userID *int64, req *model.CreateOrderRequest) (*model.CreateOrderResponse, error)
	Create(ctx context.Context, userID *int64, req *model.CreateOrderRequest) (*model.CreateOrderResponse, error)
	SimulatePaymentSuccess(ctx context.Context, orderID string) error
	ConfirmOrderReceived(ctx context.Context, orderID string) error
	GetOrderByID(ctx context.Context, id string) (*model.Order, error)
	FindByID(ctx context.Context, id string) (*model.Order, error)
	GetCustomerOrders(ctx context.Context, userID *int64, status string) ([]model.Order, error)
	GetUserOrders(ctx context.Context, userID int64) ([]model.Order, error)
	GetAllOrders(ctx context.Context, status string) ([]model.Order, error)
	FindAll(ctx context.Context, status string) ([]model.Order, error)
	UpdateTrackingNumber(ctx context.Context, orderID string, trackingNumber string) error
	UpdateOrderStatus(ctx context.Context, orderID string, status string) error
}

type orderService struct {
	orderRepo   repository.OrderRepository
	productRepo repository.ProductRepository
	paymentCfg  *config.PaymentConfig
}

// NewOrderService membuat instance OrderService baru
func NewOrderService(
	orderRepo repository.OrderRepository,
	productRepo repository.ProductRepository,
	paymentCfg *config.PaymentConfig,
) OrderService {
	return &orderService{
		orderRepo:   orderRepo,
		productRepo: productRepo,
		paymentCfg:  paymentCfg,
	}
}

// CreateOrder memproses checkout, memotong stok, dan menerbitkan token pembayaran Midtrans Sandbox
func (s *orderService) CreateOrder(ctx context.Context, userID *int64, req *model.CreateOrderRequest) (*model.CreateOrderResponse, error) {
	now := time.Now()
	orderID := fmt.Sprintf("ORD-%s", now.Format("20060102150405"))
	orderNumber := fmt.Sprintf("TM-ORD-%04d", rand.Intn(9000)+1000)

	var orderItems []model.OrderItem
	var itemsSubtotal int64 = 0
	var totalWeight int = 0

	// 1. Validasi setiap item pesanan dengan data harga & bobot asli di MySQL
	for _, reqItem := range req.Items {
		product, err := s.productRepo.FindByID(ctx, reqItem.ProductID)
		if err != nil {
			return nil, fmt.Errorf("gagal memverifikasi produk %s: %w", reqItem.ProductID, err)
		}
		if product == nil {
			return nil, fmt.Errorf("produk ID %s tidak ditemukan dalam katalog", reqItem.ProductID)
		}
		if product.Stock < reqItem.Qty {
			return nil, fmt.Errorf("stok produk '%s' tidak mencukupi (sisa: %d pcs, diminta: %d pcs)", product.Name, product.Stock, reqItem.Qty)
		}

		// Hitung apakah memenuhi tier diskon grosir
		hasWholesale := product.WholesaleMinQty > 0 && product.WholesalePrice > 0 && product.WholesalePrice < product.Price
		isWholesale := hasWholesale && reqItem.Qty >= product.WholesaleMinQty

		unitPrice := product.Price
		if isWholesale {
			unitPrice = product.WholesalePrice
		}

		subtotal := unitPrice * int64(reqItem.Qty)
		itemWeight := product.Weight * reqItem.Qty

		orderItems = append(orderItems, model.OrderItem{
			OrderID:     orderID,
			ProductID:   product.ID,
			ProductName: product.Name,
			ProductSKU:  product.SKU,
			Image:       product.Image,
			Price:       unitPrice,
			IsWholesale: isWholesale,
			Qty:         reqItem.Qty,
			Weight:      product.Weight,
			Subtotal:    subtotal,
		})

		itemsSubtotal += subtotal
		totalWeight += itemWeight
	}

	// Hitung ulang & verifikasi ongkir di sisi server (PPL-03) untuk mencegah manipulasi ongkir dari klien
	verifiedShippingCost, err := calculateAuthoritativeShippingCost(
		ctx,
		req.DestinationCity,
		totalWeight,
		req.CourierName,
		req.CourierService,
		req.ShippingCost,
	)
	if err != nil {
		return nil, err
	}

	totalAmount := itemsSubtotal + verifiedShippingCost

	paymentMethod := strings.TrimSpace(req.PaymentMethod)
	if paymentMethod == "" {
		paymentMethod = "Midtrans QRIS (Sandbox)"
	}

	order := &model.Order{
		ID:                  orderID,
		OrderNumber:         orderNumber,
		UserID:              userID,
		CustomerName:        strings.TrimSpace(req.CustomerName),
		CustomerPhone:       strings.TrimSpace(req.CustomerPhone),
		CustomerAddress:     strings.TrimSpace(req.CustomerAddress),
		DestinationCity:     strings.TrimSpace(req.DestinationCity),
		DestinationProvince: strings.TrimSpace(req.DestinationProvince),
		PostalCode:          strings.TrimSpace(req.PostalCode),
		CourierName:         strings.TrimSpace(req.CourierName),
		CourierService:      strings.TrimSpace(req.CourierService),
		ShippingCost:        verifiedShippingCost,
		TotalWeight:         totalWeight,
		ItemsSubtotal:       itemsSubtotal,
		TotalAmount:         totalAmount,
		PaymentMethod:       paymentMethod,
		PaymentStatus:       "pending",
		Status:              "pending",
		TrackingNumber:      "",
		CreatedAt:           now,
		UpdatedAt:           now,
		Items:               orderItems,
	}

	// 2. Simpan pesanan & potong stok di MySQL secara atomik
	if err := s.orderRepo.CreateOrder(ctx, order, orderItems); err != nil {
		return nil, fmt.Errorf("gagal membuat pesanan di database: %w", err)
	}

	// 3. Bangun token & kredensial Midtrans Sandbox (PPL-04)
	snapToken := fmt.Sprintf("midtrans-snap-%s", orderNumber)
	redirectURL := fmt.Sprintf("https://app.sandbox.midtrans.com/snap/v2/vtweb/%s", snapToken)

	vaNumber := ""
	if strings.Contains(strings.ToLower(paymentMethod), "bca") {
		vaNumber = "8801234899123456"
	} else if strings.Contains(strings.ToLower(paymentMethod), "mandiri") {
		vaNumber = "8910234899123456"
	} else if strings.Contains(strings.ToLower(paymentMethod), "bni") {
		vaNumber = "9880234899123456"
	} else {
		vaNumber = "8801234899123456" // Default BCA VA
	}

	return &model.CreateOrderResponse{
		Order:       *order,
		SnapToken:   snapToken,
		RedirectURL: redirectURL,
		VANumber:    vaNumber,
		QRCodeURL:   "https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=00020101021226680016ID.CO.TOKOMANFAAT.WWW0118936009980000000001021500000000000000005204541153033605802ID5912TOKO MANFAAT6008SIDOARJO6304D1A4",
	}, nil
}

// SimulatePaymentSuccess menyimulasikan notifikasi sukses dari Midtrans Sandbox
func (s *orderService) SimulatePaymentSuccess(ctx context.Context, orderID string) error {
	return s.orderRepo.UpdatePaymentSuccess(ctx, orderID)
}

// GetOrderByID mengambil detail pesanan berdasarkan ID
func (s *orderService) GetOrderByID(ctx context.Context, id string) (*model.Order, error) {
	return s.orderRepo.FindByID(ctx, id)
}

// GetUserOrders mengambil riwayat pesanan milik pelanggan tertentu
func (s *orderService) GetUserOrders(ctx context.Context, userID int64) ([]model.Order, error) {
	return s.orderRepo.FindByUserID(ctx, userID)
}

// GetAllOrders mengambil seluruh pesanan masuk (untuk admin)
func (s *orderService) GetAllOrders(ctx context.Context, status string) ([]model.Order, error) {
	return s.orderRepo.FindAll(ctx, status)
}

// ConfirmOrderReceived mengonfirmasi bahwa barang telah diterima oleh pembeli (status 'completed') (PPL-05)
func (s *orderService) ConfirmOrderReceived(ctx context.Context, orderID string) error {
	return s.orderRepo.UpdateStatus(ctx, orderID, "completed")
}

// GetCustomerOrders mengambil daftar pesanan pembeli (PPL-05)
func (s *orderService) GetCustomerOrders(ctx context.Context, userID *int64, status string) ([]model.Order, error) {
	if userID != nil {
		return s.orderRepo.FindByUserID(ctx, *userID)
	}
	return s.orderRepo.FindAll(ctx, status)
}

// UpdateTrackingNumber memperbarui nomor resi kurir dan mengubah status menjadi 'shipped' (PPL-08)
func (s *orderService) UpdateTrackingNumber(ctx context.Context, orderID string, trackingNumber string) error {
	return s.orderRepo.UpdateTrackingNumber(ctx, orderID, strings.ToUpper(strings.TrimSpace(trackingNumber)))
}

// UpdateOrderStatus mengubah status alur pesanan oleh admin (PPL-08)
func (s *orderService) UpdateOrderStatus(ctx context.Context, orderID string, status string) error {
	return s.orderRepo.UpdateStatus(ctx, orderID, status)
}

// Create alias idiomatik untuk CreateOrder
func (s *orderService) Create(ctx context.Context, userID *int64, req *model.CreateOrderRequest) (*model.CreateOrderResponse, error) {
	return s.CreateOrder(ctx, userID, req)
}

// FindByID alias idiomatik untuk GetOrderByID
func (s *orderService) FindByID(ctx context.Context, id string) (*model.Order, error) {
	return s.GetOrderByID(ctx, id)
}

// FindAll alias idiomatik untuk GetAllOrders
func (s *orderService) FindAll(ctx context.Context, status string) ([]model.Order, error) {
	return s.GetAllOrders(ctx, status)
}


