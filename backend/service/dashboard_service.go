package service

import (
	"context"

	"github.com/hadi/backend-toko-manfaat/model"
	"github.com/hadi/backend-toko-manfaat/repository"
)

// DashboardService antarmuka layanan dashboard omzet dan analitik (PPL-10)
type DashboardService interface {
	GetOverview(ctx context.Context, period string) (*model.DashboardOverviewResponse, error)
}

type dashboardService struct {
	dashboardRepo repository.DashboardRepository
	orderRepo     repository.OrderRepository
}

// NewDashboardService membuat instance DashboardService baru
func NewDashboardService(dashboardRepo repository.DashboardRepository, orderRepo repository.OrderRepository) DashboardService {
	return &dashboardService{
		dashboardRepo: dashboardRepo,
		orderRepo:     orderRepo,
	}
}

// GetOverview mengagregasi seluruh ringkasan KPI, tren grafik, produk terlaris, dan pesanan terbaru
func (s *dashboardService) GetOverview(ctx context.Context, period string) (*model.DashboardOverviewResponse, error) {
	metrics, err := s.dashboardRepo.GetMetrics(ctx)
	if err != nil {
		return nil, err
	}

	chart, err := s.dashboardRepo.GetSalesChart(ctx, period)
	if err != nil {
		return nil, err
	}

	topProducts, err := s.dashboardRepo.GetTopProducts(ctx, 5)
	if err != nil {
		return nil, err
	}

	var recentOrders []model.Order
	allOrders, err := s.orderRepo.FindAll(ctx, "")
	if err == nil {
		if len(allOrders) > 5 {
			recentOrders = allOrders[:5]
		} else {
			recentOrders = allOrders
		}
	}

	return &model.DashboardOverviewResponse{
		Metrics:      *metrics,
		SalesChart:   chart,
		TopProducts:  topProducts,
		RecentOrders: recentOrders,
	}, nil
}

