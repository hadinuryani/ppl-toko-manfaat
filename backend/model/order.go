package model

import "time"

// Order merepresentasikan entitas pesanan dalam tabel 'orders'
type Order struct {
	ID                  string      `json:"id"`
	OrderNumber         string      `json:"order_number"`
	UserID              *int64      `json:"user_id,omitempty"`
	CustomerName        string      `json:"customer_name"`
	CustomerPhone       string      `json:"customer_phone"`
	CustomerAddress     string      `json:"customer_address"`
	DestinationCity     string      `json:"destination_city"`
	DestinationProvince string      `json:"destination_province"`
	PostalCode          string      `json:"postal_code"`
	CourierName         string      `json:"courier_name"`
	CourierService      string      `json:"courier_service"`
	ShippingCost        int64       `json:"shipping_cost"`
	TotalWeight         int         `json:"total_weight"` // gram
	ItemsSubtotal       int64       `json:"items_subtotal"`
	TotalAmount         int64       `json:"total_amount"`
	PaymentMethod       string      `json:"payment_method"`
	PaymentStatus       string      `json:"payment_status"` // 'pending', 'paid', 'failed', 'expired'
	Status              string      `json:"status"`         // 'pending', 'paid', 'shipped', 'completed', 'cancelled'
	TrackingNumber      string      `json:"tracking_number"`
	PaidAt              *time.Time  `json:"paid_at,omitempty"`
	ShippedAt           *time.Time  `json:"shipped_at,omitempty"`
	CompletedAt         *time.Time  `json:"completed_at,omitempty"`
	CreatedAt           time.Time   `json:"created_at"`
	UpdatedAt           time.Time   `json:"updated_at"`
	Items               []OrderItem `json:"items,omitempty"`
}

// OrderItem merepresentasikan entitas item barang pesanan dalam tabel 'order_items'
type OrderItem struct {
	ID          int64     `json:"id"`
	OrderID     string    `json:"order_id"`
	ProductID   string    `json:"product_id"`
	ProductName string    `json:"name"` // Alias 'name' agar selaras dengan frontend
	ProductSKU  string    `json:"product_sku"`
	Image       string    `json:"image"`
	Price       int64     `json:"price"` // Harga satuan efektif (bisa harga grosir)
	IsWholesale bool      `json:"is_wholesale"`
	Qty         int       `json:"qty"`
	Weight      int       `json:"weight"`
	Subtotal    int64     `json:"subtotal"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

// CreateOrderRequest payload pembuatan pesanan saat checkout (PPL-03, PPL-04)
type CreateOrderRequest struct {
	CustomerName        string            `json:"customer_name" binding:"required"`
	CustomerPhone       string            `json:"customer_phone" binding:"required"`
	CustomerAddress     string            `json:"customer_address" binding:"required"`
	DestinationCity     string            `json:"destination_city" binding:"required"`
	DestinationProvince string            `json:"destination_province"`
	PostalCode          string            `json:"postal_code"`
	CourierName         string            `json:"courier_name" binding:"required"`
	CourierService      string            `json:"courier_service" binding:"required"`
	ShippingCost        int64             `json:"shipping_cost"`
	PaymentMethod       string            `json:"payment_method"` // misal: "Midtrans QRIS (Sandbox)", "Midtrans BCA VA"
	Items               []CartItemRequest `json:"items" binding:"required,min=1"`
}

// CreateOrderResponse respon setelah pesanan dan token Midtrans berhasil dibuat (PPL-04)
type CreateOrderResponse struct {
	Order       Order  `json:"order"`
	SnapToken   string `json:"snap_token"`
	RedirectURL string `json:"redirect_url"`
	VANumber    string `json:"va_number,omitempty"`
	QRCodeURL   string `json:"qr_code_url,omitempty"`
}

// PaymentSimulationRequest payload untuk mensimulasikan notifikasi sukses bayar Midtrans
type PaymentSimulationRequest struct {
	OrderID       string `json:"order_id" binding:"required"`
	PaymentStatus string `json:"payment_status"` // default: "paid"
}

// MidtransNotificationRequest payload webhook callback dari Midtrans Sandbox (PPL-04)
type MidtransNotificationRequest struct {
	OrderID           string `json:"order_id" binding:"required"`
	StatusCode        string `json:"status_code"`
	GrossAmount       string `json:"gross_amount"`
	SignatureKey      string `json:"signature_key"`
	TransactionStatus string `json:"transaction_status"`
	FraudStatus       string `json:"fraud_status"`
	PaymentType       string `json:"payment_type"`
}

// UpdateTrackingRequest payload input nomor resi kurir oleh admin (PPL-08)
type UpdateTrackingRequest struct {
	TrackingNumber string `json:"tracking_number" binding:"required"`
}

// UpdateOrderStatusRequest payload perubahan status pesanan (PPL-08)
type UpdateOrderStatusRequest struct {
	Status string `json:"status" binding:"required"`
}

