/**
 * =============================================================================
 * HTTP CLIENT TERPUSAT (api.js)
 * DIREKTORI: src/service/api.js
 * DESKRIPSI: Wrapper fetch native untuk komunikasi dengan REST API Backend Golang
 * =============================================================================
 */

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

/**
 * Custom Error Class untuk menangani response error dari Backend
 */
export class ApiError extends Error {
  constructor(message, status = 500, data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

/**
 * Mengambil token JWT dari LocalStorage
 */
export function getStoredToken() {
  try {
    return localStorage.getItem('tm_token') || null;
  } catch {
    return null;
  }
}

/**
 * Core HTTP Request handler
 */
async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const headers = {
    Accept: 'application/json',
    ...options.headers,
  };

  // Jangan set Content-Type jika body adalah FormData (agar browser otomatis menyertakan boundary multipart)
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  // Sisipkan Authorization Header jika token tersedia
  const token = getStoredToken();
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const config = {
    ...options,
    headers,
  };

  try {
    const response = await fetch(url, config);

    // Parse JSON response jika ada
    let responseData = null;
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      responseData = await response.json();
    } else {
      responseData = await response.text();
    }

    if (!response.ok) {
      const errorMessage =
        (responseData && responseData.message) ||
        (responseData && responseData.error) ||
        `HTTP Error: Status ${response.status} (${response.statusText})`;

      throw new ApiError(errorMessage, response.status, responseData);
    }

    return responseData;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    // Tangani kemungkinan Backend offline / Network Error
    throw new ApiError(
      `Gagal terhubung ke server backend (${API_BASE_URL}). Pastikan backend Go sedang berjalan.`,
      0,
      { originalError: error.message }
    );
  }
}

/**
 * Shortcut HTTP Methods
 */
export const api = {
  get: (endpoint, options = {}) =>
    request(endpoint, { ...options, method: 'GET' }),

  post: (endpoint, body, options = {}) =>
    request(endpoint, {
      ...options,
      method: 'POST',
      body: JSON.stringify(body),
    }),

  put: (endpoint, body, options = {}) =>
    request(endpoint, {
      ...options,
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  patch: (endpoint, body, options = {}) =>
    request(endpoint, {
      ...options,
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  delete: (endpoint, options = {}) =>
    request(endpoint, { ...options, method: 'DELETE' }),

  upload: (endpoint, formData, options = {}) =>
    request(endpoint, {
      ...options,
      method: 'POST',
      body: formData,
    }),
};

export default api;

