package middleware

import (
	"log"
	"net/http"

	"github.com/gin-gonic/gin"
)

// RecoveryMiddleware menangkap panic tak terduga pada handler dan mengembalikan respons JSON 500 terstruktur
func RecoveryMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		defer func() {
			if r := recover(); r != nil {
				log.Printf("[PANIC RECOVERED] Endpoint %s: %v\n", c.Request.URL.Path, r)
				c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{
					"success": false,
					"message": "Terjadi kesalahan internal pada server. Silakan coba beberapa saat lagi.",
					"error":   "internal_server_error",
				})
			}
		}()

		c.Next()
	}
}

