/**
 * =============================================================================
 * SERVICE KERANJANG BELANJA & DISKON GROSIR (cartService.js)
 * DIREKTORI: src/service/cartService.js
 * TIKET BACKLOG: [PPL-02] Keranjang Belanja (Shopping Cart) & Diskon Grosir
 * =============================================================================
 */

import api from './api';

export const cartService = {
  /**
   * Memvalidasi ketersediaan stok & menghitung skema diskon grosir resmi dari backend (PPL-02)
   * @param {Array<{ id: string, qty: number }>} items
   */
  async validateCart(items = []) {
    if (!items || items.length === 0) {
      return {
        items: [],
        total_items: 0,
        items_subtotal: 0,
        total_weight: 0,
        total_savings: 0,
        is_valid: true,
        warnings: [],
      };
    }

    const payload = {
      items: items.map((it) => ({
        product_id: it.id || it.product_id,
        qty: Number(it.qty) || 1,
      })),
    };

    try {
      const response = await api.post('/cart/validate', payload);
      return response?.data;
    } catch (error) {
      console.warn('[cartService.validateCart] Gagal validasi ke API Backend:', error.message);
      throw error;
    }
  },
};

export default cartService;

