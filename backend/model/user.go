package model

import "time"

// User merepresentasikan entitas pengguna dalam tabel MySQL 'users'
type User struct {
	ID        int64     `json:"id"`
	Name      string    `json:"name"`
	Email     string    `json:"email"`
	Phone     string    `json:"phone"`
	Password  string    `json:"-"` // Tidak diekspos ke respon JSON
	Role      string    `json:"role"` // "customer" | "admin"
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

// RegisterRequest payload input pendaftaran pengguna baru
type RegisterRequest struct {
	Name     string `json:"name" binding:"required,min=2,max=255"`
	Email    string `json:"email" binding:"required,email,max=191"`
	Phone    string `json:"phone" binding:"required,min=8,max=50"`
	Password string `json:"password" binding:"required,min=6,max=100"`
	Role     string `json:"role"` // Opsional, default: "customer"
}

// LoginRequest payload input autentikasi email & password
type LoginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

// UserResponse data pengguna aman (tanpa password) untuk dikembalikan ke frontend
type UserResponse struct {
	ID        int64     `json:"id"`
	Name      string    `json:"name"`
	Email     string    `json:"email"`
	Phone     string    `json:"phone"`
	Role      string    `json:"role"`
	CreatedAt time.Time `json:"created_at"`
}

// ToResponse mengonversi entitas User ke format UserResponse yang aman
func (u *User) ToResponse() UserResponse {
	return UserResponse{
		ID:        u.ID,
		Name:      u.Name,
		Email:     u.Email,
		Phone:     u.Phone,
		Role:      u.Role,
		CreatedAt: u.CreatedAt,
	}
}

// AuthResponse payload respon sukses login / registrasi disertai token JWT
type AuthResponse struct {
	Token string       `json:"token"`
	User  UserResponse `json:"user"`
}

