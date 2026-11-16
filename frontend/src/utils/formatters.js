/**
 * =============================================================================
 * UTILITY FORMATTER & ALGORITMA SISTEM (formatters.js)
 * DIREKTORI: src/utils/formatters.js
 * =============================================================================
 */

/**
 * Helper Format Mata Uang Rupiah (IDR)
 * @param {number} amount
 * @returns {string} Contoh: "Rp 36.000"
 */
export function formatRupiah(amount) {
  if (amount === undefined || amount === null) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Resolver URL Gambar Produk (Menangani Relative Upload Path dari Backend Go)
 * @param {string} path URL lengkap, base64, blob, atau relative path backend (/uploads/products/...)
 * @returns {string|null} URL gambar yang valid dan dapat diakses browser
 */
export function getImageUrl(path) {
  if (!path || typeof path !== 'string') return null;
  const trimmed = path.trim();
  if (!trimmed) return null;

  // Jika sudah merupakan absolute URL, data URL, atau blob URL
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }

  // Jika relative path hasil upload backend (misal: /uploads/products/...)
  const apiBase = import.meta.env?.VITE_API_BASE_URL || 'http://localhost:8080/api';
  const backendOrigin = apiBase.replace(/\/api\/?$/, '');
  const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${backendOrigin}${cleanPath}`;
}

/**
 * Algoritma Komputasi Simple Moving Average (SMA) 3 Periode (PPL-09)
 * Formula: SMA = (D(t-2) + D(t-1) + D(t)) / 3
 * @param {Object} history { weekMinus2, weekMinus1, weekCurrent }
 */
export function calculateSMA(history) {
  if (!history) return { sma: 0, roundedSMA: 0, totalSales3Weeks: 0 };
  const { weekMinus2 = 0, weekMinus1 = 0, weekCurrent = 0 } = history;
  const total = Number(weekMinus2) + Number(weekMinus1) + Number(weekCurrent);
  const sma = total / 3;
  return {
    sma: Number(sma.toFixed(2)),
    roundedSMA: Math.ceil(sma),
    totalSales3Weeks: total,
  };
}

