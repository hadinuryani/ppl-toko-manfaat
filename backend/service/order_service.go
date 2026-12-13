package service

import (
	"bytes"
	"context"
	"crypto/sha512"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"math/rand"
	"net/http"
	"strings"
	"time"

	"github.com/hadi/backend-toko-manfaat/config"
	"github.com/hadi/backend-toko-manfaat/model"
	"github.com/hadi/backend-toko-manfaat/repository"
)

// ErrInvalidMidtransSignature menandakan signature_key webhook Midtrans tidak valid
var ErrInvalidMidtransSignature = errors.New("signature_key notifikasi Midtrans tidak valid")

// ErrOrderNotFound menandakan pesanan tidak ditemukan
var ErrOrderNotFound = errors.New("pesanan tidak ditemukan")

// ErrInvalidOrderStatus menandakan transisi status pesanan tidak valid
var ErrInvalidOrderStatus = errors.New("perubahan status pesanan tidak valid")

// OrderService mendefinisikan alur pembuatan pesanan & integrasi Midtrans Sandbox (PPL-04, PPL-05, PPL-08)
type OrderService interface {
	CreateOrder(ctx context.Context, userID *int64, req *model.CreateOrderRequest) (*model.CreateOrderResponse, error)
	Create(ctx context.Context, userID *int64, req *model.CreateOrderRequest) (*model.CreateOrderResponse, error)
	ResumeOrderPayment(ctx context.Context, orderID string) (*model.CreateOrderResponse, error)
	CancelOrder(ctx context.Context, orderID string) error
	SimulatePaymentSuccess(ctx context.Context, orderID string) error
	HandlePaymentNotification(ctx context.Context, req *model.MidtransNotificationRequest) (string, error)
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
	httpClient  *http.Client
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
		httpClient: &http.Client{
			Timeout: 8 * time.Second,
		},
	}
}

// CreateOrder memproses checkout, memotong stok, dan menerbitkan token pembayaran Midtrans Sandbox
func (s *orderService) CreateOrder(ctx context.Context, userID *int64, req *model.CreateOrderRequest) (*model.CreateOrderResponse, error) {
	now := time.Now()
	suffix := rand.Intn(9000) + 1000
	orderID := fmt.Sprintf("ORD-%s-%04d", now.Format("20060102150405"), suffix)
	orderNumber := fmt.Sprintf("TM-%s-%04d", now.Format("060102150405"), suffix)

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

	// 3. Terbitkan token Midtrans Snap Live Sandbox (PPL-04) dengan fallback simulasi otomatis jika offline/key kosong
	snapToken := fmt.Sprintf("midtrans-snap-%s", orderNumber)
	redirectURL := fmt.Sprintf("https://app.sandbox.midtrans.com/snap/v2/vtweb/%s", snapToken)

	if liveSnap, err := s.requestMidtransSnapToken(ctx, order, order.ID); err == nil && liveSnap != nil {
		snapToken = liveSnap.Token
		redirectURL = liveSnap.RedirectURL
	} else if err != nil {
		log.Printf("[WARN] Fallback token Midtrans Snap untuk pesanan %s: %v\n", order.ID, err)
	}

	vaNumber := "8801234899123456" // Default BCA VA
	lowerMethod := strings.ToLower(paymentMethod)
	if strings.Contains(lowerMethod, "mandiri") {
		vaNumber = "8910234899123456"
	} else if strings.Contains(lowerMethod, "bni") {
		vaNumber = "9880234899123456"
	} else if strings.Contains(lowerMethod, "bri") {
		vaNumber = "1280234899123456"
	}

	return &model.CreateOrderResponse{
		Order:       *order,
		SnapToken:   snapToken,
		RedirectURL: redirectURL,
		VANumber:    vaNumber,
		QRCodeURL:   "https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=00020101021226680016ID.CO.TOKOMANFAAT.WWW0118936009980000000001021500000000000000005204541153033605802ID5912TOKO MANFAAT6010BOJONEGORO6304D1A4",
	}, nil
}

type midtransSnapResponse struct {
	Token       string `json:"token"`
	RedirectURL string `json:"redirect_url"`
}

func (s *orderService) hasLiveMidtransServerKey() bool {
	if s.paymentCfg == nil {
		return false
	}
	key := strings.TrimSpace(s.paymentCfg.ServerKey)
	lower := strings.ToLower(key)
	return key != "" && !strings.Contains(lower, "xxxx")
}

// requestMidtransSnapToken memanggil endpoint Midtrans Snap Sandbox API untuk mendapatkan token transaksi asli
func (s *orderService) requestMidtransSnapToken(ctx context.Context, order *model.Order, midtransOrderID string) (*midtransSnapResponse, error) {
	if !s.hasLiveMidtransServerKey() {
		return nil, fmt.Errorf("server key midtrans belum dikonfigurasi")
	}
	if strings.TrimSpace(midtransOrderID) == "" {
		midtransOrderID = order.ID
	}

	payload := map[string]interface{}{
		"transaction_details": map[string]interface{}{
			"order_id":     midtransOrderID,
			"gross_amount": order.TotalAmount,
		},
		"customer_details": map[string]interface{}{
			"first_name": order.CustomerName,
			"phone":      order.CustomerPhone,
			"shipping_address": map[string]interface{}{
				"first_name":  order.CustomerName,
				"phone":       order.CustomerPhone,
				"address":     order.CustomerAddress,
				"city":        order.DestinationCity,
				"postal_code": order.PostalCode,
			},
		},
		"enabled_payments": []string{"qris", "gopay", "bca_va", "bni_va", "bri_va", "echannel"},
	}

	bodyBytes, err := json.Marshal(payload)
	if err != nil {
		return nil, err
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, s.paymentCfg.SnapURL(), bytes.NewReader(bodyBytes))
	if err != nil {
		return nil, err
	}

	auth := base64.StdEncoding.EncodeToString([]byte(strings.TrimSpace(s.paymentCfg.ServerKey) + ":"))
	req.Header.Set("Authorization", "Basic "+auth)
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Accept", "application/json")

	client := s.httpClient
	if client == nil {
		client = &http.Client{Timeout: 8 * time.Second}
	}

	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK && resp.StatusCode != http.StatusCreated {
		return nil, fmt.Errorf("midtrans snap HTTP status %d", resp.StatusCode)
	}

	var snapResp midtransSnapResponse
	if err := json.NewDecoder(resp.Body).Decode(&snapResp); err != nil {
		return nil, err
	}
	if strings.TrimSpace(snapResp.Token) == "" {
		return nil, fmt.Errorf("midtrans tidak mengembalikan snap token")
	}

	return &snapResp, nil
}

// SimulatePaymentSuccess menyimulasikan konfirmasi pembayaran sukses dari Midtrans Sandbox
func (s *orderService) SimulatePaymentSuccess(ctx context.Context, orderID string) error {
	return s.orderRepo.UpdatePaymentSuccess(ctx, orderID)
}

// HandlePaymentNotification memverifikasi webhook callback Midtrans (wajib SHA-512 signature_key saat ServerKey live aktif) (PPL-04)
func (s *orderService) HandlePaymentNotification(ctx context.Context, req *model.MidtransNotificationRequest) (string, error) {
	// 1. Verifikasi signature_key SHA-512 wajib saat ServerKey Midtrans live aktif
	if s.hasLiveMidtransServerKey() {
		sig := strings.TrimSpace(req.SignatureKey)
		if sig == "" {
			return "", ErrInvalidMidtransSignature
		}
		raw := req.OrderID + req.StatusCode + req.GrossAmount + strings.TrimSpace(s.paymentCfg.ServerKey)
		sum := sha512.Sum512([]byte(raw))
		expectedSig := hex.EncodeToString(sum[:])
		if !strings.EqualFold(expectedSig, sig) {
			return "", ErrInvalidMidtransSignature
		}
	}

	txStatus := strings.ToLower(strings.TrimSpace(req.TransactionStatus))
	fraudStatus := strings.ToLower(strings.TrimSpace(req.FraudStatus))
	baseOrderID := strings.SplitN(req.OrderID, "-RETRY-", 2)[0]

	// Kompatibilitas fallback: jika payload tanpa transaction_status (mode non-live), anggap settlement
	if txStatus == "" {
		txStatus = "settlement"
	}

	switch txStatus {
	case "capture":
		if fraudStatus == "challenge" {
			return "pending", nil
		}
		if err := s.orderRepo.UpdatePaymentSuccess(ctx, baseOrderID); err != nil {
			return "", err
		}
		return "paid", nil
	case "settlement":
		if err := s.orderRepo.UpdatePaymentSuccess(ctx, baseOrderID); err != nil {
			return "", err
		}
		return "paid", nil
	case "pending":
		return "pending", nil
	case "expire":
		if err := s.orderRepo.UpdatePaymentFailed(ctx, baseOrderID, "expired"); err != nil {
			return "", err
		}
		return "expired", nil
	case "deny", "cancel":
		if err := s.orderRepo.UpdatePaymentFailed(ctx, baseOrderID, "failed"); err != nil {
			return "", err
		}
		return "cancelled", nil
	default:
		return txStatus, nil
	}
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

// ResumeOrderPayment menerbitkan token Snap Midtrans baru untuk melanjutkan pembayaran pesanan berstatus pending
func (s *orderService) ResumeOrderPayment(ctx context.Context, orderID string) (*model.CreateOrderResponse, error) {
	order, err := s.orderRepo.FindByID(ctx, orderID)
	if err != nil {
		return nil, err
	}
	if order == nil {
		return nil, ErrOrderNotFound
	}
	if order.Status != "pending" || order.PaymentStatus != "pending" {
		return nil, fmt.Errorf("%w: hanya pesanan berstatus Menunggu Pembayaran yang dapat dilanjutkan", ErrInvalidOrderStatus)
	}

	retryOrderID := fmt.Sprintf("%s-RETRY-%d", order.ID, time.Now().Unix()%100000)
	snapToken := fmt.Sprintf("midtrans-snap-%s", order.OrderNumber)
	redirectURL := fmt.Sprintf("https://app.sandbox.midtrans.com/snap/v2/vtweb/%s", snapToken)

	if liveSnap, err := s.requestMidtransSnapToken(ctx, order, retryOrderID); err == nil && liveSnap != nil {
		snapToken = liveSnap.Token
		redirectURL = liveSnap.RedirectURL
	} else if err != nil {
		log.Printf("[WARN] Fallback retry token Midtrans Snap untuk pesanan %s: %v\n", order.ID, err)
	}

	return &model.CreateOrderResponse{
		Order:       *order,
		SnapToken:   snapToken,
		RedirectURL: redirectURL,
	}, nil
}

// CancelOrder membatalkan pesanan berstatus pending dan mengembalikan stok produk (PPL-04/PPL-05)
func (s *orderService) CancelOrder(ctx context.Context, orderID string) error {
	order, err := s.orderRepo.FindByID(ctx, orderID)
	if err != nil {
		return err
	}
	if order == nil {
		return ErrOrderNotFound
	}
	if order.Status != "pending" || order.PaymentStatus != "pending" {
		return fmt.Errorf("%w: hanya pesanan berstatus Menunggu Pembayaran yang dapat dibatalkan pembeli", ErrInvalidOrderStatus)
	}
	return s.orderRepo.UpdatePaymentFailed(ctx, order.ID, "failed")
}

// ConfirmOrderReceived mengonfirmasi bahwa barang telah diterima oleh pembeli (status 'completed') (PPL-05)
func (s *orderService) ConfirmOrderReceived(ctx context.Context, orderID string) error {
	order, err := s.orderRepo.FindByID(ctx, orderID)
	if err != nil {
		return err
	}
	if order == nil {
		return ErrOrderNotFound
	}
	if order.Status != "shipped" && order.Status != "paid" {
		return fmt.Errorf("%w: pesanan berstatus '%s' tidak dapat dikonfirmasi selesai", ErrInvalidOrderStatus, order.Status)
	}
	return s.orderRepo.UpdateStatus(ctx, order.ID, "completed")
}

// GetCustomerOrders mengambil daftar pesanan milik pembeli yang terautentikasi (PPL-05)
func (s *orderService) GetCustomerOrders(ctx context.Context, userID *int64, status string) ([]model.Order, error) {
	if userID == nil || *userID <= 0 {
		return []model.Order{}, nil
	}
	orders, err := s.orderRepo.FindByUserID(ctx, *userID)
	if err != nil {
		return nil, err
	}
	if status == "" || status == "all" {
		if orders == nil {
			return []model.Order{}, nil
		}
		return orders, nil
	}
	filtered := []model.Order{}
	for _, o := range orders {
		if o.Status == status {
			filtered = append(filtered, o)
		}
	}
	return filtered, nil
}

// UpdateTrackingNumber memperbarui nomor resi kurir dan mengubah status menjadi 'shipped' (PPL-08)
func (s *orderService) UpdateTrackingNumber(ctx context.Context, orderID string, trackingNumber string) error {
	return s.orderRepo.UpdateTrackingNumber(ctx, orderID, strings.ToUpper(strings.TrimSpace(trackingNumber)))
}

// UpdateOrderStatus mengubah status alur pesanan oleh admin (PPL-08)
func (s *orderService) UpdateOrderStatus(ctx context.Context, orderID string, status string) error {
	cleanStatus := strings.ToLower(strings.TrimSpace(status))
	switch cleanStatus {
	case "pending", "paid", "shipped", "completed", "cancelled":
	default:
		return fmt.Errorf("%w: status '%s' tidak dikenali", ErrInvalidOrderStatus, status)
	}

	order, err := s.orderRepo.FindByID(ctx, orderID)
	if err != nil {
		return err
	}
	if order == nil {
		return ErrOrderNotFound
	}
	if order.Status == "completed" && cleanStatus == "cancelled" {
		return fmt.Errorf("%w: pesanan yang sudah selesai tidak dapat dibatalkan", ErrInvalidOrderStatus)
	}

	return s.orderRepo.UpdateStatus(ctx, order.ID, cleanStatus)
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


