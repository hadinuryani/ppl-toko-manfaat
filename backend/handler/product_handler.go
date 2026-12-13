package handler

import (
	"errors"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/hadi/backend-toko-manfaat/model"
	"github.com/hadi/backend-toko-manfaat/service"
)

// ProductHandler menangani HTTP request untuk katalog & master produk ATK (PPL-01, PPL-07)
type ProductHandler struct {
	productService service.ProductService
}

// NewProductHandler menginisialisasi ProductHandler
func NewProductHandler(productService service.ProductService) *ProductHandler {
	return &ProductHandler{productService: productService}
}

// GetCatalog mengambil daftar produk dengan filter kategori & kata kunci (GET /api/products)
func (h *ProductHandler) GetCatalog(c *gin.Context) {
	var filter model.ProductFilter
	if err := c.ShouldBindQuery(&filter); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Parameter pencarian tidak valid",
			"error":   err.Error(),
		})
		return
	}

	products, err := h.productService.GetCatalog(c.Request.Context(), filter)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "Gagal memuat katalog produk",
			"error":   err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"count":   len(products),
		"data":    products,
	})
}

// GetDetail mengambil rincian satu produk ATK (GET /api/products/:id)
func (h *ProductHandler) GetDetail(c *gin.Context) {
	id := c.Param("id")
	if id == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "ID produk wajib disertakan",
		})
		return
	}

	product, err := h.productService.GetProductDetail(c.Request.Context(), id)
	if err != nil {
		if errors.Is(err, service.ErrProductNotFound) {
			c.JSON(http.StatusNotFound, gin.H{
				"success": false,
				"message": "Produk ATK tidak ditemukan",
			})
			return
		}

		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "Gagal memuat detail produk",
			"error":   err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    product,
	})
}

// Create menambahkan produk ATK baru ke database (POST /api/admin/products) (PPL-07)
func (h *ProductHandler) Create(c *gin.Context) {
	var req model.CreateProductRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Data formulir produk tidak valid. Pastikan nama, kategori, SKU, dan bobot gram terisi.",
			"error":   err.Error(),
		})
		return
	}

	product, err := h.productService.CreateProduct(c.Request.Context(), &req)
	if err != nil {
		if errors.Is(err, service.ErrSKUAlreadyExists) {
			c.JSON(http.StatusConflict, gin.H{
				"success": false,
				"message": "Kode SKU sudah digunakan oleh produk lain. Silakan gunakan kode unik.",
			})
			return
		}
		if errors.Is(err, service.ErrInvalidProductImage) {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"message": err.Error(),
			})
			return
		}

		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "Gagal menambahkan produk baru",
			"error":   err.Error(),
		})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"success": true,
		"message": fmt.Sprintf("Produk '%s' berhasil ditambahkan ke etalase toko.", product.Name),
		"data":    product,
	})
}

// Update memperbarui master produk yang ada (PUT /api/admin/products/:id) (PPL-07)
func (h *ProductHandler) Update(c *gin.Context) {
	id := c.Param("id")
	if id == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "ID produk wajib disertakan",
		})
		return
	}

	var req model.UpdateProductRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Data pembaruan produk tidak valid",
			"error":   err.Error(),
		})
		return
	}

	product, err := h.productService.UpdateProduct(c.Request.Context(), id, &req)
	if err != nil {
		if errors.Is(err, service.ErrProductNotFound) {
			c.JSON(http.StatusNotFound, gin.H{
				"success": false,
				"message": "Produk yang akan diedit tidak ditemukan",
			})
			return
		}
		if errors.Is(err, service.ErrSKUAlreadyExists) {
			c.JSON(http.StatusConflict, gin.H{
				"success": false,
				"message": "Kode SKU sudah digunakan oleh produk lain. Silakan gunakan kode unik.",
			})
			return
		}
		if errors.Is(err, service.ErrInvalidProductImage) {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"message": err.Error(),
			})
			return
		}

		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "Gagal memperbarui data produk",
			"error":   err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": fmt.Sprintf("Data produk '%s' berhasil diperbarui.", product.Name),
		"data":    product,
	})
}

// Delete menghapus produk master dari database (DELETE /api/admin/products/:id) (PPL-07)
func (h *ProductHandler) Delete(c *gin.Context) {
	id := c.Param("id")
	if id == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "ID produk wajib disertakan",
		})
		return
	}

	if err := h.productService.DeleteProduct(c.Request.Context(), id); err != nil {
		if errors.Is(err, service.ErrProductNotFound) {
			c.JSON(http.StatusNotFound, gin.H{
				"success": false,
				"message": "Produk tidak ditemukan",
			})
			return
		}

		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "Gagal menghapus produk",
			"error":   err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Produk berhasil dihapus dari sistem.",
	})
}

// UpdateStock memperbarui stok produk secara instan (PATCH /api/admin/products/:id/stock) (PPL-07)
func (h *ProductHandler) UpdateStock(c *gin.Context) {
	id := c.Param("id")
	var req model.UpdateStockRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Jumlah stok tidak valid (harus angka >= 0)",
			"error":   err.Error(),
		})
		return
	}

	if err := h.productService.UpdateStock(c.Request.Context(), id, req.Stock); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "Gagal memperbarui stok produk",
			"error":   err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Stok produk berhasil diperbarui.",
	})
}

// UpdateStatus mengubah status aktif/nonaktif produk (PATCH /api/admin/products/:id/status) (PPL-07)
func (h *ProductHandler) UpdateStatus(c *gin.Context) {
	id := c.Param("id")
	var req model.UpdateProductStatusRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Status wajib diisi ('active' atau 'inactive')",
			"error":   err.Error(),
		})
		return
	}

	if err := h.productService.UpdateStatus(c.Request.Context(), id, req.Status); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "Gagal memperbarui status produk",
			"error":   err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": fmt.Sprintf("Status produk berhasil diubah menjadi '%s'.", req.Status),
	})
}

// UploadImage mengunggah gambar produk ke direktori uploads/products/ (POST /api/admin/products/upload-image)
func (h *ProductHandler) UploadImage(c *gin.Context) {
	file, err := c.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "File foto produk wajib dipilih",
			"error":   err.Error(),
		})
		return
	}

	// Validasi ekstensi file
	ext := strings.ToLower(filepath.Ext(file.Filename))
	if ext != ".jpg" && ext != ".jpeg" && ext != ".png" && ext != ".webp" {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Format file tidak didukung. Harap unggah file foto (.jpg, .jpeg, .png, .webp)",
		})
		return
	}

	// Validasi batas ukuran (2MB)
	if file.Size > 2*1024*1024 {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Ukuran file melebihi batas maksimal 2MB.",
		})
		return
	}

	uploadDir := "./uploads/products"
	if err := os.MkdirAll(uploadDir, 0755); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "Gagal menyiapkan direktori penyimpanan foto produk",
			"error":   err.Error(),
		})
		return
	}

	filename := fmt.Sprintf("prod_%d%s", time.Now().UnixNano(), ext)
	dst := filepath.Join(uploadDir, filename)

	if err := c.SaveUploadedFile(file, dst); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "Gagal menyimpan file foto ke server",
			"error":   err.Error(),
		})
		return
	}

	fileURL := fmt.Sprintf("/uploads/products/%s", filename)
	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Foto produk berhasil diunggah!",
		"url":     fileURL,
	})
}
