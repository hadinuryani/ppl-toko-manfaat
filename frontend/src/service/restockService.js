/**
 * =============================================================================
 * SERVICE ESTIMASI RESTOCK SMA 3 PERIODE (restockService.js)
 * DIREKTORI: src/service/restockService.js
 * TIKET BACKLOG: [PPL-09] Algoritma Estimasi Restock ATK (Simple Moving Average 3 Periode)
 * =============================================================================
 */

import api from './api';

export const restockService = {
  /**
   * Mengambil rekomendasi restock untuk seluruh produk ATK berdasarkan algoritma SMA
   * Formula: SMA = (Dt-2 + Dt-1 + Dt) / 3
   */
  async getRecommendations() {
    try {
      const response = await api.get('/admin/restock');
      return response?.data || [];
    } catch (error) {
      console.warn('[restockService.getRecommendations] Gagal memuat rekomendasi restock:', error.message);
      throw error;
    }
  },

  /**
   * Memperbarui riwayat penjualan 3 periode produk (misal setelah simulasi disetujui)
   * @param {string} productId
   * @param {Object} history { weekMinus2, weekMinus1, weekCurrent }
   */
  async updateSalesHistory(productId, history) {
    try {
      const response = await api.put(`/admin/restock/${productId}/history`, {
        weekMinus2: Number(history.weekMinus2),
        weekMinus1: Number(history.weekMinus1),
        weekCurrent: Number(history.weekCurrent),
      });
      return response;
    } catch (error) {
      console.warn(`[restockService.updateSalesHistory] Gagal update riwayat ID ${productId}:`, error.message);
      throw error;
    }
  },
};

export default restockService;

