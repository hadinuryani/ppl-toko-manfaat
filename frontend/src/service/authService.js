/**
 * =============================================================================
 * SERVICE AUTENTIKASI PENGGUNA (authService.js)
 * DIREKTORI: src/service/authService.js
 * TIKET BACKLOG: [PPL-06] Autentikasi Pengguna (Login & Register Pembeli / Owner)
 * =============================================================================
 */

import api from './api';

export const AUTH_KEYS = {
  TOKEN: 'tm_token',
  USER: 'tm_user',
  ROLE: 'tm_auth_role',
  ADMIN_TOKEN: 'tm_admin_token',
};

export const authService = {
  /**
   * Registrasi akun pembeli baru (PPL-06)
   * @param {Object} payload { name, email, phone, password, role? }
   */
  async register(payload) {
    try {
      const response = await api.post('/auth/register', payload);
      return response;
    } catch (error) {
      console.error('[authService.register] Gagal registrasi:', error);
      throw error;
    }
  },

  /**
   * Login pengguna (Customer / Admin) (PPL-06)
   * @param {Object} credentials { email, password }
   */
  async login(credentials) {
    try {
      const response = await api.post('/auth/login', credentials);
      if (response && response.data) {
        this.saveSession(response.data);
      }
      return response;
    } catch (error) {
      console.error('[authService.login] Gagal masuk:', error);
      throw error;
    }
  },

  /**
   * Ambil data profil pengguna yang sedang login dari server
   */
  async getProfile() {
    try {
      const response = await api.get('/auth/profile');
      if (response && response.data) {
        // Perbarui data user lokal jika ada perubahan
        try {
          localStorage.setItem(AUTH_KEYS.USER, JSON.stringify(response.data));
        } catch (e) {
          console.warn('Gagal sinkronisasi profil user:', e);
        }
      }
      return response;
    } catch (error) {
      console.error('[authService.getProfile] Gagal mengambil profil:', error);
      throw error;
    }
  },

  /**
   * Simpan sesi login ke LocalStorage
   * @param {Object} authData { token, user }
   */
  saveSession(authData) {
    try {
      localStorage.removeItem('tm_customer_orders');
      if (authData.token) {
        localStorage.setItem(AUTH_KEYS.TOKEN, authData.token);
      }
      if (authData.user) {
        localStorage.setItem(AUTH_KEYS.USER, JSON.stringify(authData.user));
        localStorage.setItem(AUTH_KEYS.ROLE, authData.user.role || 'customer');

        // Flag kompatibilitas untuk proteksi rute admin lama
        if (authData.user.role === 'admin') {
          localStorage.setItem(AUTH_KEYS.ADMIN_TOKEN, authData.token || 'demo_admin_token');
        } else {
          localStorage.removeItem(AUTH_KEYS.ADMIN_TOKEN);
        }
      }
      window.dispatchEvent(new CustomEvent('tm:auth-changed', { detail: authData }));
      window.dispatchEvent(new Event('tm:orders-updated'));
    } catch (e) {
      console.error('Gagal menyimpan sesi login:', e);
    }
  },

  /**
   * Logout dan bersihkan seluruh token & sesi
   */
  logout() {
    try {
      localStorage.removeItem(AUTH_KEYS.TOKEN);
      localStorage.removeItem(AUTH_KEYS.USER);
      localStorage.removeItem(AUTH_KEYS.ROLE);
      localStorage.removeItem(AUTH_KEYS.ADMIN_TOKEN);
      localStorage.removeItem('tm_customer_orders');
      try {
        sessionStorage.clear();
      } catch (storageErr) {
        console.warn('Gagal membersihkan sessionStorage:', storageErr);
      }
      window.dispatchEvent(new CustomEvent('tm:auth-changed', { detail: null }));
      window.dispatchEvent(new Event('tm:orders-updated'));
    } catch (e) {
      console.error('Gagal menghapus sesi login:', e);
    }
  },

  /**
   * Dapatkan data user yang tersimpan di LocalStorage
   */
  getCurrentUser() {
    try {
      const raw = localStorage.getItem(AUTH_KEYS.USER);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  /**
   * Dapatkan token JWT tersimpan
   */
  getToken() {
    try {
      return localStorage.getItem(AUTH_KEYS.TOKEN) || null;
    } catch {
      return null;
    }
  },

  /**
   * Dapatkan role user saat ini ('admin' | 'customer')
   */
  getRole() {
    try {
      return localStorage.getItem(AUTH_KEYS.ROLE) || 'customer';
    } catch {
      return 'customer';
    }
  },

  /**
   * Periksa apakah pengguna sedang login dengan token sesi valid
   */
  isAuthenticated() {
    return Boolean(this.getToken() && this.getCurrentUser());
  },

  /**
   * Periksa apakah pengguna memiliki hak akses Admin
   */
  isAdmin() {
    return this.isAuthenticated() && this.getRole() === 'admin';
  },
};

export default authService;

