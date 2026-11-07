/**
 * =============================================================================
 * SERVICE PRODUK & KATALOG ATK (productService.js)
 * DIREKTORI: src/service/productService.js
 * TIKET BACKLOG: [PPL-01] Katalog Produk & Filter 6 Kategori ATK
 * =============================================================================
 */

import api from './api';

export const productService = {
  /**
   * Mengambil seluruh daftar kategori ATK (PPL-01)
   */
  async getCategories() {
    try {
      const response = await api.get('/categories');
      return response?.data || [];
    } catch (error) {
      console.warn('[productService.getCategories] Gagal memuat dari API:', error.message);
      throw error;
    }
  },

  /**
   * Mengambil daftar produk untuk katalog pembeli dengan filter kategori & search (PPL-01)
   * @param {Object} params { category, q, sort, status }
   */
  async getProducts(params = {}) {
    try {
      const queryParams = new URLSearchParams();

      if (params.category && params.category !== 'Semua Kategori') {
        queryParams.append('category', params.category);
      }
      if (params.q && params.q.trim()) {
        queryParams.append('q', params.q.trim());
      }
      if (params.sort) {
        queryParams.append('sort', params.sort);
      }
      if (params.status) {
        queryParams.append('status', params.status);
      }

      const queryString = queryParams.toString();
      const endpoint = `/products${queryString ? `?${queryString}` : ''}`;

      const response = await api.get(endpoint);
      return response?.data || [];
    } catch (error) {
      console.warn('[productService.getProducts] Gagal memuat dari API:', error.message);
      throw error;
    }
  },

  /**
   * Mengambil detail satu produk ATK berdasarkan ID (PPL-01)
   * @param {string} id Contoh: 'PRD-001'
   */
  async getProductById(id) {
    try {
      const response = await api.get(`/products/${id}`);
      return response?.data || null;
    } catch (error) {
      console.warn(`[productService.getProductById] Gagal memuat ID ${id}:`, error.message);
      throw error;
    }
  },

  /**
   * Menambahkan master produk baru (PPL-07)
   * @param {Object} productData
   */
  async createProduct(productData) {
    try {
      const response = await api.post('/admin/products', productData);
      return response?.data;
    } catch (error) {
      console.warn('[productService.createProduct] Gagal menambah produk:', error.message);
      throw error;
    }
  },

  /**
   * Memperbarui data produk yang ada (PPL-07)
   * @param {string} id
   * @param {Object} productData
   */
  async updateProduct(id, productData) {
    try {
      const response = await api.put(`/admin/products/${id}`, productData);
      return response?.data;
    } catch (error) {
      console.warn(`[productService.updateProduct] Gagal mengedit ID ${id}:`, error.message);
      throw error;
    }
  },

  /**
   * Menghapus produk dari sistem (PPL-07)
   * @param {string} id
   */
  async deleteProduct(id) {
    try {
      const response = await api.delete(`/admin/products/${id}`);
      return response;
    } catch (error) {
      console.warn(`[productService.deleteProduct] Gagal menghapus ID ${id}:`, error.message);
      throw error;
    }
  },

  /**
   * Memperbarui stok inventaris secara cepat (PPL-07)
   * @param {string} id
   * @param {number} newStock
   */
  async updateStock(id, newStock) {
    try {
      const response = await api.patch(`/admin/products/${id}/stock`, { stock: Number(newStock) });
      return response;
    } catch (error) {
      console.warn(`[productService.updateStock] Gagal update stok ID ${id}:`, error.message);
      throw error;
    }
  },

  /**
   * Mengubah status aktif / nonaktif produk (PPL-07)
   * @param {string} id
   * @param {string} status 'active' | 'inactive'
   */
  async updateStatus(id, status) {
    try {
      const response = await api.patch(`/admin/products/${id}/status`, { status });
      return response;
    } catch (error) {
      console.warn(`[productService.updateStatus] Gagal update status ID ${id}:`, error.message);
      throw error;
    }
  },

  /**
   * Mengunggah file foto produk ke server
   * @param {File} file
   */
  async uploadImage(file) {
    const formData = new FormData();
    formData.append('file', file);
    try {
      const response = await api.upload('/admin/products/upload-image', formData);
      return response?.url;
    } catch (error) {
      console.warn('[productService.uploadImage] Gagal upload foto:', error.message);
      throw error;
    }
  },
};

export default productService;

