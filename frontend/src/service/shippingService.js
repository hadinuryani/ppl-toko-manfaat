/**
 * =============================================================================
 * SERVICE INTEGRASI TARIF ONGKIR KURIR (shippingService.js)
 * DIREKTORI: src/service/shippingService.js
 * TIKET BACKLOG: [PPL-03] Checkout & Integrasi API Ongkir Kurir (JNE/J&T Sandbox)
 * =============================================================================
 */

import api from './api';

export const shippingService = {
  /**
   * Mengambil daftar kota tujuan pengiriman yang didukung (PPL-03)
   */
  async getCities() {
    try {
      const response = await api.get('/shipping/cities');
      return response?.data || [];
    } catch (error) {
      console.warn('[shippingService.getCities] Gagal mengambil dari API:', error.message);
      throw error;
    }
  },

  /**
   * Menghitung estimasi tarif ongkir kurir (JNE / J&T)
   * @param {Object} payload { destination_city, weight, courier? }
   */
  async calculateCost(payload) {
    try {
      const response = await api.post('/shipping/cost', payload);
      return response?.data;
    } catch (error) {
      console.warn('[shippingService.calculateCost] Gagal menghitung ongkir:', error.message);
      throw error;
    }
  },
};

export default shippingService;

