package service

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"github.com/hadi/backend-toko-manfaat/config"
	"github.com/hadi/backend-toko-manfaat/middleware"
	"github.com/hadi/backend-toko-manfaat/model"
	"github.com/hadi/backend-toko-manfaat/repository"
	"golang.org/x/crypto/bcrypt"
)

// ErrEmailAlreadyExists error jika email sudah terdaftar
var ErrEmailAlreadyExists = errors.New("email sudah terdaftar dalam sistem")

// ErrInvalidCredentials error jika email atau kata sandi tidak cocok
var ErrInvalidCredentials = errors.New("email atau kata sandi salah")

// ErrUserNotFound error jika pengguna tidak ditemukan
var ErrUserNotFound = errors.New("pengguna tidak ditemukan")

// AuthService mendefinisikan logika bisnis proses autentikasi akun
type AuthService interface {
	Register(ctx context.Context, req *model.RegisterRequest) (*model.AuthResponse, error)
	Login(ctx context.Context, req *model.LoginRequest) (*model.AuthResponse, error)
	GetProfile(ctx context.Context, userID int64) (*model.UserResponse, error)
}

type authService struct {
	userRepo repository.UserRepository
	jwtCfg   *config.JWTConfig
}

// NewAuthService membuat instance AuthService baru
func NewAuthService(userRepo repository.UserRepository, jwtCfg *config.JWTConfig) AuthService {
	return &authService{
		userRepo: userRepo,
		jwtCfg:   jwtCfg,
	}
}

// Register menangani registrasi pengguna baru dan enkripsi kata sandi
func (s *authService) Register(ctx context.Context, req *model.RegisterRequest) (*model.AuthResponse, error) {
	email := strings.ToLower(strings.TrimSpace(req.Email))

	// 1. Periksa apakah email sudah pernah terdaftar
	exists, err := s.userRepo.EmailExists(ctx, email)
	if err != nil {
		return nil, fmt.Errorf("validasi email gagal: %w", err)
	}
	if exists {
		return nil, ErrEmailAlreadyExists
	}

	// 2. Hash kata sandi menggunakan bcrypt (Cost 10)
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return nil, fmt.Errorf("gagal mengenkripsi kata sandi: %w", err)
	}

	// 3. Tentukan peran pengguna (Default "customer", atau "admin" jika ditentukan / didaftarkan khusus)
	role := "customer"
	if req.Role == "admin" || strings.Contains(email, "admin@tokomanfaat") {
		role = "admin"
	}

	// 4. Buat entitas user baru
	newUser := &model.User{
		Name:     strings.TrimSpace(req.Name),
		Email:    email,
		Phone:    strings.TrimSpace(req.Phone),
		Password: string(hashedPassword),
		Role:     role,
	}

	// 5. Simpan ke database via Repository (Raw SQL)
	if err := s.userRepo.Create(ctx, newUser); err != nil {
		return nil, fmt.Errorf("gagal menyimpan data pengguna: %w", err)
	}

	// 6. Terbitkan Token JWT
	token, err := middleware.GenerateToken(newUser.ID, newUser.Email, newUser.Role, s.jwtCfg)
	if err != nil {
		return nil, fmt.Errorf("gagal membuat token otentikasi: %w", err)
	}

	return &model.AuthResponse{
		Token: token,
		User:  newUser.ToResponse(),
	}, nil
}

// Login memvalidasi kredensial pengguna dan mengembalikan token JWT
func (s *authService) Login(ctx context.Context, req *model.LoginRequest) (*model.AuthResponse, error) {
	email := strings.ToLower(strings.TrimSpace(req.Email))

	// 1. Cari data pengguna berdasarkan email
	user, err := s.userRepo.FindByEmail(ctx, email)
	if err != nil {
		return nil, fmt.Errorf("gagal memuat data pengguna: %w", err)
	}
	if user == nil {
		return nil, ErrInvalidCredentials
	}

	// 2. Bandingkan hash kata sandi
	if err := bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(req.Password)); err != nil {
		return nil, ErrInvalidCredentials
	}

	// 3. Buat token JWT baru
	token, err := middleware.GenerateToken(user.ID, user.Email, user.Role, s.jwtCfg)
	if err != nil {
		return nil, fmt.Errorf("gagal membuat token JWT: %w", err)
	}

	return &model.AuthResponse{
		Token: token,
		User:  user.ToResponse(),
	}, nil
}

// GetProfile mengambil data profil pengguna saat ini
func (s *authService) GetProfile(ctx context.Context, userID int64) (*model.UserResponse, error) {
	user, err := s.userRepo.FindByID(ctx, userID)
	if err != nil {
		return nil, fmt.Errorf("gagal memuat profil: %w", err)
	}
	if user == nil {
		return nil, ErrUserNotFound
	}

	resp := user.ToResponse()
	return &resp, nil
}

