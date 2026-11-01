package config

import (
	"strconv"
)

// PaymentConfig menyimpan konfigurasi Payment Gateway Midtrans Sandbox (PPL-04)
type PaymentConfig struct {
	ServerKey    string
	ClientKey    string
	IsProduction bool
}

func loadPaymentConfig() PaymentConfig {
	isProd, err := strconv.ParseBool(getEnv("MIDTRANS_IS_PRODUCTION", "false"))
	if err != nil {
		isProd = false
	}

	return PaymentConfig{
		ServerKey:    getEnv("MIDTRANS_SERVER_KEY", ""),
		ClientKey:    getEnv("MIDTRANS_CLIENT_KEY", ""),
		IsProduction: isProd,
	}
}

// SnapURL mengembalikan URL endpoint Midtrans Snap API sesuai mode sandbox / production
func (p *PaymentConfig) SnapURL() string {
	if p.IsProduction {
		return "https://app.midtrans.com/snap/v1/transactions"
	}
	return "https://app.sandbox.midtrans.com/snap/v1/transactions"
}
