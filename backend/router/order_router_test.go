package router

import (
	"bytes"
	"context"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/hadi/backend-toko-manfaat/config"
	"github.com/hadi/backend-toko-manfaat/handler"
	"github.com/hadi/backend-toko-manfaat/middleware"
	"github.com/hadi/backend-toko-manfaat/model"
)

type stubOrderService struct {
	ownerID        int64
	lastUserID     *int64
	lastFilterStat string
}

func (s *stubOrderService) CreateOrder(_ context.Context, userID *int64, _ *model.CreateOrderRequest) (*model.CreateOrderResponse, error) {
	s.lastUserID = userID
	return &model.CreateOrderResponse{
		Order: model.Order{
			ID:          "ORD-TEST-1",
			OrderNumber: "TM-TEST-1",
			UserID:      userID,
		},
		SnapToken: "midtrans-snap-TM-TEST-1",
	}, nil
}

func (s *stubOrderService) Create(ctx context.Context, userID *int64, req *model.CreateOrderRequest) (*model.CreateOrderResponse, error) {
	return s.CreateOrder(ctx, userID, req)
}

func (s *stubOrderService) ResumeOrderPayment(_ context.Context, id string) (*model.CreateOrderResponse, error) {
	return &model.CreateOrderResponse{
		Order:     model.Order{ID: id, OrderNumber: "TM-TEST-1", Status: "pending"},
		SnapToken: "midtrans-snap-TM-TEST-1",
	}, nil
}

func (s *stubOrderService) CancelOrder(_ context.Context, _ string) error {
	return nil
}

func (s *stubOrderService) SimulatePaymentSuccess(_ context.Context, _ string) error {
	return nil
}

func (s *stubOrderService) HandlePaymentNotification(_ context.Context, _ *model.MidtransNotificationRequest) (string, error) {
	return "paid", nil
}

func (s *stubOrderService) ConfirmOrderReceived(_ context.Context, _ string) error {
	return nil
}

func (s *stubOrderService) GetOrderByID(_ context.Context, id string) (*model.Order, error) {
	uid := s.ownerID
	return &model.Order{ID: id, UserID: &uid, Status: "paid"}, nil
}

func (s *stubOrderService) FindByID(ctx context.Context, id string) (*model.Order, error) {
	return s.GetOrderByID(ctx, id)
}

func (s *stubOrderService) GetCustomerOrders(_ context.Context, userID *int64, status string) ([]model.Order, error) {
	s.lastUserID = userID
	s.lastFilterStat = status
	if userID == nil {
		return []model.Order{}, nil
	}
	uid := *userID
	return []model.Order{{ID: "ORD-OWN-1", UserID: &uid, Status: "paid"}}, nil
}

func (s *stubOrderService) GetUserOrders(_ context.Context, userID int64) ([]model.Order, error) {
	return []model.Order{{ID: "ORD-OWN-1", UserID: &userID, Status: "paid"}}, nil
}

func (s *stubOrderService) GetAllOrders(_ context.Context, _ string) ([]model.Order, error) {
	return []model.Order{}, nil
}

func (s *stubOrderService) FindAll(ctx context.Context, status string) ([]model.Order, error) {
	return s.GetAllOrders(ctx, status)
}

func (s *stubOrderService) UpdateTrackingNumber(_ context.Context, _ string, _ string) error {
	return nil
}

func (s *stubOrderService) UpdateOrderStatus(_ context.Context, _ string, _ string) error {
	return nil
}

func setupOrderTestRouter(svc *stubOrderService) (*gin.Engine, *config.JWTConfig) {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	jwtCfg := &config.JWTConfig{
		Secret:          "unit-test-secret",
		ExpirationHours: 24,
	}
	api := r.Group("/api")
	SetupOrderRoutes(api, handler.NewOrderHandler(svc), jwtCfg)
	SetupCatalogRoutes(api, handler.NewCategoryHandler(nil), handler.NewProductHandler(nil), jwtCfg)
	SetupRestockRoutes(api, handler.NewRestockHandler(nil), jwtCfg)
	SetupDashboardRoutes(api, handler.NewDashboardHandler(nil), jwtCfg)
	return r, jwtCfg
}

func TestOrderRoutesRequireCustomerAuthAndOwnership(t *testing.T) {
	svc := &stubOrderService{ownerID: 2}
	r, jwtCfg := setupOrderTestRouter(svc)

	custToken, err := middleware.GenerateToken(2, "budi@gmail.com", "customer", jwtCfg)
	if err != nil {
		t.Fatalf("failed to generate customer token: %v", err)
	}
	otherCustToken, err := middleware.GenerateToken(99, "other@gmail.com", "customer", jwtCfg)
	if err != nil {
		t.Fatalf("failed to generate other customer token: %v", err)
	}
	adminToken, err := middleware.GenerateToken(1, "admin@tokomanfaat.com", "admin", jwtCfg)
	if err != nil {
		t.Fatalf("failed to generate admin token: %v", err)
	}

	validOrderBody := `{"customer_name":"Budi","customer_phone":"081398765432","customer_address":"Jl. Merdeka 10","destination_city":"Kota Surabaya","courier_name":"JNE","courier_service":"REG","shipping_cost":19000,"items":[{"product_id":"PRD-001","qty":1}]}`

	cases := []struct {
		name       string
		method     string
		path       string
		body       string
		token      string
		wantStatus int
	}{
		{"guest create order rejected", http.MethodPost, "/api/orders", validOrderBody, "", http.StatusUnauthorized},
		{"admin create order forbidden", http.MethodPost, "/api/orders", validOrderBody, adminToken, http.StatusForbidden},
		{"customer create order allowed", http.MethodPost, "/api/orders", validOrderBody, custToken, http.StatusCreated},
		{"guest customer orders rejected", http.MethodGet, "/api/customer/orders", "", "", http.StatusUnauthorized},
		{"customer orders allowed", http.MethodGet, "/api/customer/orders", "", custToken, http.StatusOK},
		{"guest order detail rejected", http.MethodGet, "/api/orders/ORD-TEST-1", "", "", http.StatusUnauthorized},
		{"other customer order detail forbidden", http.MethodGet, "/api/orders/ORD-TEST-1", "", otherCustToken, http.StatusForbidden},
		{"owner order detail allowed", http.MethodGet, "/api/orders/ORD-TEST-1", "", custToken, http.StatusOK},
		{"other customer confirm forbidden", http.MethodPatch, "/api/customer/orders/ORD-TEST-1/complete", "", otherCustToken, http.StatusForbidden},
		{"owner confirm allowed", http.MethodPatch, "/api/customer/orders/ORD-TEST-1/complete", "", custToken, http.StatusOK},
		{"guest pay order rejected", http.MethodPost, "/api/orders/ORD-TEST-1/pay", "", "", http.StatusUnauthorized},
		{"other customer pay order forbidden", http.MethodPost, "/api/orders/ORD-TEST-1/pay", "", otherCustToken, http.StatusForbidden},
		{"owner pay order allowed", http.MethodPost, "/api/orders/ORD-TEST-1/pay", "", custToken, http.StatusOK},
		{"guest cancel order rejected", http.MethodPatch, "/api/customer/orders/ORD-TEST-1/cancel", "", "", http.StatusUnauthorized},
		{"other customer cancel forbidden", http.MethodPatch, "/api/customer/orders/ORD-TEST-1/cancel", "", otherCustToken, http.StatusForbidden},
		{"owner cancel allowed", http.MethodPatch, "/api/customer/orders/ORD-TEST-1/cancel", "", custToken, http.StatusOK},
		{"guest simulate payment rejected", http.MethodPost, "/api/payment/simulate", `{"order_id":"ORD-TEST-1"}`, "", http.StatusUnauthorized},
		{"other customer simulate forbidden", http.MethodPost, "/api/payment/simulate", `{"order_id":"ORD-TEST-1"}`, otherCustToken, http.StatusForbidden},
		{"owner simulate payment allowed", http.MethodPost, "/api/payment/simulate", `{"order_id":"ORD-TEST-1"}`, custToken, http.StatusOK},
		{"midtrans webhook stays public", http.MethodPost, "/api/payment/notification", `{"order_id":"ORD-TEST-1","transaction_status":"settlement"}`, "", http.StatusOK},
		{"guest admin orders rejected", http.MethodGet, "/api/admin/orders", "", "", http.StatusUnauthorized},
		{"customer admin orders forbidden", http.MethodGet, "/api/admin/orders", "", custToken, http.StatusForbidden},
		{"admin orders allowed", http.MethodGet, "/api/admin/orders", "", adminToken, http.StatusOK},
		{"guest admin products create rejected", http.MethodPost, "/api/admin/products", `{}`, "", http.StatusUnauthorized},
		{"customer admin products create forbidden", http.MethodPost, "/api/admin/products", `{}`, custToken, http.StatusForbidden},
		{"guest admin restock rejected", http.MethodGet, "/api/admin/restock", "", "", http.StatusUnauthorized},
		{"customer admin restock forbidden", http.MethodGet, "/api/admin/restock", "", custToken, http.StatusForbidden},
		{"guest admin dashboard rejected", http.MethodGet, "/api/admin/dashboard/stats", "", "", http.StatusUnauthorized},
		{"customer admin dashboard forbidden", http.MethodGet, "/api/admin/dashboard/stats", "", custToken, http.StatusForbidden},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			req := httptest.NewRequest(tc.method, tc.path, bytes.NewBufferString(tc.body))
			req.Header.Set("Content-Type", "application/json")
			if tc.token != "" {
				req.Header.Set("Authorization", "Bearer "+tc.token)
			}
			w := httptest.NewRecorder()
			r.ServeHTTP(w, req)
			if w.Code != tc.wantStatus {
				t.Fatalf("%s: got status %d, want %d (body=%s)", tc.name, w.Code, tc.wantStatus, w.Body.String())
			}
		})
	}
}
