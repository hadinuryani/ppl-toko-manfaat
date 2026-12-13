/**
 * =============================================================================
 * SERVICE PESANAN & PEMBAYARAN MIDTRANS (orderService.js)
 * DIREKTORI: src/service/orderService.js
 * TIKET BACKLOG: [PPL-04] Integrasi API Pembayaran Online (Midtrans Sandbox)
 * =============================================================================
 */

import api from './api';

/**
 * Normalisasi objek pesanan dari format backend (snake_case) ke format frontend (camelCase & nested)
 * Menjamin kompatibilitas dua arah agar aman dari TypeError undefined.
 */
export function normalizeOrder(raw) {
  if (!raw) return null;
  const orderNumber = raw.orderNumber || raw.order_number || raw.id || '';
  const customerName = raw.customer?.name || raw.customer_name || 'Pelanggan';
  const customerPhone = raw.customer?.phone || raw.customer_phone || '-';
  const customerAddress = raw.customer?.address || raw.customer_address || '-';
  const customerCity = raw.customer?.city || raw.destination_city || '-';
  const customerProvince = raw.customer?.province || raw.destination_province || '';
  const customerPostalCode = raw.customer?.postalCode || raw.postal_code || '';

  const courierName = raw.courier?.name || raw.courier_name || 'Kurir Standar';
  const courierService = raw.courier?.service || raw.courier_service || 'Reguler';
  const courierCost = raw.courier?.cost ?? raw.shipping_cost ?? 0;

  const trackingNumber = raw.trackingNumber || raw.tracking_number || '';
  const totalAmount = raw.totalAmount ?? raw.total_amount ?? 0;
  const itemsSubtotal = raw.itemsSubtotal ?? raw.items_subtotal ?? 0;
  const shippingCost = raw.shippingCost ?? raw.shipping_cost ?? 0;
  const totalWeight = raw.totalWeight ?? raw.total_weight ?? 0;
  const paymentMethod = raw.paymentMethod || raw.payment_method || 'Midtrans (Sandbox)';

  let createdAt = raw.createdAt || raw.created_at || '';
  if (typeof createdAt === 'string' && createdAt.includes('T')) {
    createdAt = createdAt.replace('T', ' ').slice(0, 16);
  }

  const items = Array.isArray(raw.items)
    ? raw.items.map((it) => ({
        ...it,
        id: it.id || it.product_id,
        name: it.name || it.product_name || 'Produk ATK',
        sku: it.sku || it.product_sku || '',
        image: it.image || '',
        qty: Number(it.qty) || 1,
        price: Number(it.price) || 0,
        subtotal: Number(it.subtotal) || 0,
        isWholesale: Boolean(it.is_wholesale ?? it.isWholesale),
      }))
    : [];

  return {
    ...raw,
    id: raw.id,
    orderNumber,
    order_number: orderNumber,
    customer: {
      name: customerName,
      phone: customerPhone,
      address: customerAddress,
      city: customerCity,
      province: customerProvince,
      postalCode: customerPostalCode,
    },
    customer_name: customerName,
    customer_phone: customerPhone,
    customer_address: customerAddress,
    destination_city: customerCity,
    destination_province: customerProvince,
    postal_code: customerPostalCode,
    courier: {
      name: courierName,
      service: courierService,
      cost: courierCost,
    },
    courier_name: courierName,
    courier_service: courierService,
    shipping_cost: shippingCost,
    trackingNumber,
    tracking_number: trackingNumber,
    totalAmount,
    total_amount: totalAmount,
    itemsSubtotal,
    items_subtotal: itemsSubtotal,
    shippingCost,
    totalWeight,
    total_weight: totalWeight,
    paymentMethod,
    payment_method: paymentMethod,
    createdAt,
    created_at: createdAt,
    status: raw.status || 'pending',
    items,
  };
}

export const orderService = {
  /**
   * Membuat transaksi pesanan baru & menerbitkan token Midtrans Snap (PPL-04)
   * @param {Object} orderData
   */
  async createOrder(orderData) {
    try {
      const response = await api.post('/orders', orderData);
      return response?.data;
    } catch (error) {
      console.warn('[orderService.createOrder] Gagal membuat pesanan via API:', error.message);
      throw error;
    }
  },

  /**
   * Menyimulasikan konfirmasi pembayaran berhasil dari Midtrans Sandbox
   * @param {string} orderId
   */
  async simulatePayment(orderId) {
    try {
      const response = await api.post('/payment/simulate', { order_id: orderId });
      return response;
    } catch (error) {
      console.warn('[orderService.simulatePayment] Gagal simulasi pembayaran:', error.message);
      throw error;
    }
  },

  /**
   * Mengambil detail satu pesanan berdasarkan ID atau Nomor Pesanan
   * @param {string} orderId
   */
  async getOrderById(orderId) {
    try {
      const response = await api.get(`/orders/${orderId}`);
      return normalizeOrder(response?.data);
    } catch (error) {
      console.warn(`[orderService.getOrderById] Gagal memuat ID ${orderId}:`, error.message);
      throw error;
    }
  },

  /**
   * Mengambil riwayat pesanan milik pelanggan (PPL-05)
   * @param {Object} params { status }
   */
  async getCustomerOrders(params = {}) {
    try {
      const query = new URLSearchParams();
      if (params.status && params.status !== 'all') {
        query.append('status', params.status);
      }
      const qs = query.toString();
      const endpoint = `/customer/orders${qs ? `?${qs}` : ''}`;
      const response = await api.get(endpoint);
      const list = response?.data || [];
      return Array.isArray(list) ? list.map(normalizeOrder) : [];
    } catch (error) {
      console.warn('[orderService.getCustomerOrders] Gagal memuat riwayat pesanan:', error.message);
      throw error;
    }
  },

  /**
   * Menerbitkan ulang token Snap Midtrans untuk melanjutkan pembayaran pesanan pending (PPL-04/PPL-05)
   * @param {string} orderId
   */
  async resumeOrderPayment(orderId) {
    try {
      const response = await api.post(`/orders/${orderId}/pay`);
      return response?.data;
    } catch (error) {
      console.warn(`[orderService.resumeOrderPayment] Gagal memulai pembayaran ID ${orderId}:`, error.message);
      throw error;
    }
  },

  /**
   * Membatalkan pesanan berstatus pending milik pelanggan dan mengembalikan stok (PPL-04/PPL-05)
   * @param {string} orderId
   */
  async cancelOrder(orderId) {
    try {
      const response = await api.patch(`/customer/orders/${orderId}/cancel`);
      return response;
    } catch (error) {
      console.warn(`[orderService.cancelOrder] Gagal membatalkan pesanan ID ${orderId}:`, error.message);
      throw error;
    }
  },

  /**
   * Mengonfirmasi bahwa paket pesanan telah diterima (status 'completed') (PPL-05)
   * @param {string} orderId
   */
  async confirmOrderReceived(orderId) {
    try {
      const response = await api.patch(`/customer/orders/${orderId}/complete`);
      return response;
    } catch (error) {
      console.warn(`[orderService.confirmOrderReceived] Gagal konfirmasi ID ${orderId}:`, error.message);
      throw error;
    }
  },

  /**
   * Mengambil daftar pesanan pelanggan untuk admin / pemilik toko (PPL-08)
   * @param {Object} params { status, search }
   */
  async getAdminOrders(params = {}) {
    try {
      const query = new URLSearchParams();
      if (params.status && params.status !== 'all') {
        query.append('status', params.status);
      }
      if (params.search) {
        query.append('search', params.search);
      }
      const qs = query.toString();
      const endpoint = `/admin/orders${qs ? `?${qs}` : ''}`;
      const response = await api.get(endpoint);
      const list = response?.data || [];
      return Array.isArray(list) ? list.map(normalizeOrder) : [];
    } catch (error) {
      console.warn('[orderService.getAdminOrders] Gagal memuat pesanan admin:', error.message);
      throw error;
    }
  },

  /**
   * Input nomor resi pengiriman kurir dan beralih ke status shipped (PPL-08)
   * @param {string} orderId
   * @param {string} trackingNumber
   */
  async updateTrackingNumber(orderId, trackingNumber) {
    try {
      const response = await api.patch(`/admin/orders/${orderId}/tracking`, {
        tracking_number: trackingNumber,
      });
      return response;
    } catch (error) {
      console.warn(`[orderService.updateTrackingNumber] Gagal update resi ID ${orderId}:`, error.message);
      throw error;
    }
  },

  /**
   * Memperbarui status pesanan secara manual oleh admin (PPL-08)
   * @param {string} orderId
   * @param {string} status
   */
  async updateOrderStatus(orderId, status) {
    try {
      const response = await api.patch(`/admin/orders/${orderId}/status`, {
        status: status,
      });
      return response;
    } catch (error) {
      console.warn(`[orderService.updateOrderStatus] Gagal ubah status ID ${orderId}:`, error.message);
      throw error;
    }
  },
};

export default orderService;

