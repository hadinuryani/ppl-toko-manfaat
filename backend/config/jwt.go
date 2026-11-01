package config

import (
	"strconv"
	"time"
)

// JWTConfig menyimpan konfigurasi otentikasi JSON Web Token (PPL-06)
type JWTConfig struct {
	Secret          string
	ExpirationHours int
}

func loadJWTConfig() JWTConfig {
	expHours, err := strconv.Atoi(getEnv("JWT_EXPIRATION_HOURS", "24"))
	if err != nil || expHours <= 0 {
		expHours = 24
	}

	return JWTConfig{
		Secret:          getEnv("JWT_SECRET", "toko_manfaat_jwt_secret_key_super_aman_2026_ppl"),
		ExpirationHours: expHours,
	}
}

// ExpireDuration mengembalikan durasi masa aktif token dalam time.Duration
func (j *JWTConfig) ExpireDuration() time.Duration {
	return time.Duration(j.ExpirationHours) * time.Hour
}
