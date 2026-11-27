/**
 * =============================================================================
 * SERVICE DASHBOARD & ANALITIK PENJUALAN TOKO (dashboardService.js)
 * DIREKTORI: src/service/dashboardService.js
 * TIKET BACKLOG: [PPL-10] Ringkasan Penjualan & Dashboard Omzet Toko
 * =============================================================================
 */

import api from './api';

export const dashboardService = {
  /**
   * Mengambil data agregasi dashboard penjualan, omzet toko, grafik, dan produk terlaris (PPL-10)
   * @param {string} period '7_days' | '30_days'
   */
  async getOverview(period = '7_days') {
    try {
      const response = await api.get(`/admin/dashboard/stats?period=${period}`);
      return response?.data;
    } catch (error) {
      console.warn('[dashboardService.getOverview] Gagal memuat ringkasan omzet dari backend:', error.message);
      throw error;
    }
  },
};

export default dashboardService;

