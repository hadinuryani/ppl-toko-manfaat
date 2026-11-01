package middleware

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

// RequireRoles membatasi akses endpoint hanya untuk role tertentu (RBAC)
func RequireRoles(allowedRoles ...string) gin.HandlerFunc {
	return func(c *gin.Context) {
		roleVal, exists := c.Get("userRole")
		if !exists {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{
				"success": false,
				"message": "Akses ditolak: Informasi peran pengguna tidak ditemukan",
			})
			return
		}

		userRole, ok := roleVal.(string)
		if !ok {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{
				"success": false,
				"message": "Akses ditolak: Format peran pengguna tidak valid",
			})
			return
		}

		// Periksa apakah role user ada dalam daftar role yang diizinkan
		isAllowed := false
		for _, allowed := range allowedRoles {
			if userRole == allowed {
				isAllowed = true
				break
			}
		}

		if !isAllowed {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{
				"success": false,
				"message": "Akses ditolak: Anda tidak memiliki izin untuk mengakses fitur ini",
			})
			return
		}

		c.Next()
	}
}

// RequireAdmin adalah shortcut middleware khusus untuk pemilik/staf toko ("admin" atau "owner")
func RequireAdmin() gin.HandlerFunc {
	return RequireRoles("admin", "owner")
}

// RequireCustomer adalah shortcut middleware khusus untuk pembeli ("customer")
func RequireCustomer() gin.HandlerFunc {
	return RequireRoles("customer")
}

