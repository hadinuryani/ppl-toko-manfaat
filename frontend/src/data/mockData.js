/**
 * Mock Data Terpusat E-Commerce UMKM Toko Manfaat (ATK)
 * Digunakan untuk prototipe tampilan antarmuka (Front-Office & Back-Office)
 * Memetakan 10 User Story PPL: PPL-01 s.d. PPL-10
 */

// Kategori Resmi Produk Alat Tulis Toko Manfaat
export const CATEGORIES = [
  'Semua Kategori',
  'Buku & Kertas',
  'Alat Tulis (Pulpen & Pensil)',
  'Berkas & Map Organizer',
  'Perekat & Lakban',
  'Peralatan Sekolah & Meja',
];

// Master Data Produk ATK dengan Skema Harga Grosir & Bobot Gram (PPL-01, PPL-02, PPL-07, PPL-09)
export const INITIAL_PRODUCTS = [
  {
    id: 'PRD-001',
    name: 'Buku Tulis Sinar Dunia (SIDU) 38 Lembar - Pack isi 10',
    category: 'Buku & Kertas',
    sku: 'BK-SIDU-38',
    price: 36000,
    wholesaleMinQty: 5,
    wholesalePrice: 32500,
    weight: 1200, // gram
    stock: 8,
    minStockAlert: 15,
    salesHistory: {
      weekMinus2: 20, // 2 minggu lalu
      weekMinus1: 25, // 1 minggu lalu
      weekCurrent: 30, // minggu ini
    },
    description: 'Buku tulis garis isi 38 lembar per buku. Kertas putih tebal tidak tembus tinta. 1 pack isi 10 buku.',
    status: 'active',
  },
  {
    id: 'PRD-002',
    name: 'Kertas HVS PaperOne A4 75gsm - 1 Rim (500 Lembar)',
    category: 'Buku & Kertas',
    sku: 'KRT-PONE-A4',
    price: 49000,
    wholesaleMinQty: 5,
    wholesalePrice: 46000,
    weight: 2350, // gram
    stock: 24,
    minStockAlert: 20,
    salesHistory: {
      weekMinus2: 35,
      weekMinus1: 38,
      weekCurrent: 42,
    },
    description: 'Kertas fotokopi & print premium PaperOne A4 75 gram dengan teknologi ProDigi Nanotechnology.',
    status: 'active',
  },
  {
    id: 'PRD-003',
    name: 'Pulpen Standard AE7 0.5 mm Hitam - Box isi 12 pcs',
    category: 'Alat Tulis (Pulpen & Pensil)',
    sku: 'PLP-STD-AE7',
    price: 24000,
    wholesaleMinQty: 6,
    wholesalePrice: 21500,
    weight: 140, // gram
    stock: 5,
    minStockAlert: 12,
    salesHistory: {
      weekMinus2: 18,
      weekMinus1: 22,
      weekCurrent: 26,
    },
    description: 'Ballpoint pen legendaris Standard AE7 tip 0.5mm mata jarum, tinta hitam pekat dan awet.',
    status: 'active',
  },
  {
    id: 'PRD-004',
    name: 'Pensil 2B Faber-Castell Ujian - Pack isi 12 pcs',
    category: 'Alat Tulis (Pulpen & Pensil)',
    sku: 'PNS-FC-2B',
    price: 52000,
    wholesaleMinQty: 4,
    wholesalePrice: 48000,
    weight: 120, // gram
    stock: 19,
    minStockAlert: 10,
    salesHistory: {
      weekMinus2: 12,
      weekMinus1: 15,
      weekCurrent: 14,
    },
    description: 'Pensil standar komputer OMR 2B Faber-Castell original, lead kuat tidak mudah patah.',
    status: 'active',
  },
  {
    id: 'PRD-005',
    name: 'Map Kancing Plastik Eagle Clear F4 - Lusin isi 12 pcs',
    category: 'Berkas & Map Organizer',
    sku: 'MAP-EGL-F4',
    price: 38000,
    wholesaleMinQty: 3,
    wholesalePrice: 34000,
    weight: 380, // gram
    stock: 32,
    minStockAlert: 15,
    salesHistory: {
      weekMinus2: 8,
      weekMinus1: 10,
      weekCurrent: 9,
    },
    description: 'Stopmap kancing 1 transparan ukuran Folio F4 dari bahan polimer tebal anti air.',
    status: 'active',
  },
  {
    id: 'PRD-006',
    name: 'Lakban Coklat Daimaru 2 Inch (48mm x 90 Yard)',
    category: 'Perekat & Lakban',
    sku: 'LKB-DMR-48',
    price: 16500,
    wholesaleMinQty: 6,
    wholesalePrice: 14000,
    weight: 220, // gram
    stock: 14,
    minStockAlert: 10,
    salesHistory: {
      weekMinus2: 15,
      weekMinus1: 18,
      weekCurrent: 20,
    },
    description: 'Lakban packing coklat super lengket merk Daimaru, tidak gampang sobek saat segel kardus.',
    status: 'active',
  },
  {
    id: 'PRD-007',
    name: 'Penghapus Joyko B40 Putih - Box isi 40 pcs',
    category: 'Peralatan Sekolah & Meja',
    sku: 'HPS-JYK-B40',
    price: 35000,
    wholesaleMinQty: 3,
    wholesalePrice: 31000,
    weight: 450, // gram
    stock: 3,
    minStockAlert: 8,
    salesHistory: {
      weekMinus2: 10,
      weekMinus1: 11,
      weekCurrent: 12,
    },
    description: 'Penghapus pensil Joyko putih bersih bebas debu (dust-free), tidak merusak serat kertas.',
    status: 'active',
  },
  {
    id: 'PRD-008',
    name: 'Buku Gambar Sinar Dunia A3 - Pack isi 5 Buku',
    category: 'Buku & Kertas',
    sku: 'BG-SIDU-A3',
    price: 32000,
    wholesaleMinQty: 4,
    wholesalePrice: 28500,
    weight: 850, // gram
    stock: 16,
    minStockAlert: 10,
    salesHistory: {
      weekMinus2: 6,
      weekMinus1: 8,
      weekCurrent: 7,
    },
    description: 'Buku gambar ukuran A3 kertas tebal 120gsm, cocok untuk pensil warna, krayon, dan cat air anak.',
    status: 'active',
  },
];

// Data Riwayat Pesanan Masuk & Pengiriman (PPL-05, PPL-08, PPL-10)
export const INITIAL_ORDERS = [
  {
    id: 'ORD-2026-001',
    orderNumber: 'TM-ORD-8821',
    createdAt: '2026-10-31 09:15',
    customer: {
      name: 'Rahmat Hidayat',
      phone: '081234567890',
      address: 'Jl. Ahmad Yani No. 42, RT 02 / RW 05, Kel. Gedangan, Kec. Gedangan',
      city: 'Kab. Sidoarjo',
      province: 'Jawa Timur',
      postalCode: '61254',
    },
    courier: {
      name: 'JNE Express',
      service: 'REG (Reguler 1-2 Hari)',
      cost: 12000,
    },
    trackingNumber: 'JNE88291039912',
    status: 'shipped', // 'pending' | 'paid' | 'shipped' | 'completed' | 'cancelled'
    paymentMethod: 'Midtrans QRIS (Sandbox)',
    paidAt: '2026-10-31 09:18',
    shippedAt: '2026-10-31 11:30',
    totalWeight: 3550, // gram
    items: [
      {
        id: 'PRD-001',
        name: 'Buku Tulis Sinar Dunia 38 Lembar - Pack isi 10',
        qty: 5,
        price: 32500, // Harga grosir tier
        isWholesale: true,
        subtotal: 162500,
      },
      {
        id: 'PRD-002',
        name: 'Kertas HVS PaperOne A4 75gsm - 1 Rim',
        qty: 1,
        price: 49000, // Harga ecer
        isWholesale: false,
        subtotal: 49000,
      },
    ],
    itemsSubtotal: 211500,
    shippingCost: 12000,
    totalAmount: 223500,
  },
  {
    id: 'ORD-2026-002',
    orderNumber: 'TM-ORD-8822',
    createdAt: '2026-10-31 10:45',
    customer: {
      name: 'Sekretariat Yayasan Bina Mandiri',
      phone: '085788990011',
      address: 'Kompleks Ruko Mega Galaxy Blok B-14, Jl. Kertajaya Indah Timur',
      city: 'Kota Surabaya',
      province: 'Jawa Timur',
      postalCode: '60117',
    },
    courier: {
      name: 'J&T Express',
      service: 'EZ (Reguler 1 Hari)',
      cost: 15000,
    },
    trackingNumber: '',
    status: 'paid', // Butuh diproses & diinput resi
    paymentMethod: 'Midtrans BCA Virtual Account (Sandbox)',
    paidAt: '2026-10-31 10:47',
    shippedAt: null,
    totalWeight: 4700, // gram
    items: [
      {
        id: 'PRD-002',
        name: 'Kertas HVS PaperOne A4 75gsm - 1 Rim',
        qty: 2,
        price: 49000,
        isWholesale: false,
        subtotal: 98000,
      },
      {
        id: 'PRD-003',
        name: 'Pulpen Standard AE7 0.5 mm Hitam - Box isi 12',
        qty: 6,
        price: 21500,
        isWholesale: true,
        subtotal: 129000,
      },
      {
        id: 'PRD-006',
        name: 'Lakban Coklat Daimaru 2 Inch',
        qty: 3,
        price: 16500,
        isWholesale: false,
        subtotal: 49500,
      },
    ],
    itemsSubtotal: 276500,
    shippingCost: 15000,
    totalAmount: 291500,
  },
  {
    id: 'ORD-2026-003',
    orderNumber: 'TM-ORD-8823',
    createdAt: '2026-10-31 11:20',
    customer: {
      name: 'Budi Santoso (Koperasi Guru)',
      phone: '081398765432',
      address: 'SMP Negeri 1 Taman, Jl. Raya Bebekan No. 12',
      city: 'Kab. Sidoarjo',
      province: 'Jawa Timur',
      postalCode: '61257',
    },
    courier: {
      name: 'JNE Express',
      service: 'REG (Reguler 1 Hari)',
      cost: 10000,
    },
    trackingNumber: '',
    status: 'paid', // Butuh diproses
    paymentMethod: 'Midtrans Mandiri Bill (Sandbox)',
    paidAt: '2026-10-31 11:24',
    shippedAt: null,
    totalWeight: 1800, // gram
    items: [
      {
        id: 'PRD-004',
        name: 'Pensil 2B Faber-Castell - Pack isi 12 pcs',
        qty: 4,
        price: 48000,
        isWholesale: true,
        subtotal: 192000,
      },
      {
        id: 'PRD-007',
        name: 'Penghapus Joyko B40 Putih - Box isi 40 pcs',
        qty: 1,
        price: 35000,
        isWholesale: false,
        subtotal: 35000,
      },
    ],
    itemsSubtotal: 227000,
    shippingCost: 10000,
    totalAmount: 237000,
  },
  {
    id: 'ORD-2026-004',
    orderNumber: 'TM-ORD-8820',
    createdAt: '2026-10-30 14:10',
    customer: {
      name: 'Dewi Lestari',
      phone: '082155443322',
      address: 'Perumahan Delta Sari Indah Blok AC-9, Waru',
      city: 'Kab. Sidoarjo',
      province: 'Jawa Timur',
      postalCode: '61256',
    },
    courier: {
      name: 'J&T Express',
      service: 'EZ',
      cost: 10000,
    },
    trackingNumber: 'JT99201129381',
    status: 'completed',
    paymentMethod: 'Midtrans QRIS (Sandbox)',
    paidAt: '2026-10-30 14:12',
    shippedAt: '2026-10-30 16:00',
    totalWeight: 1400,
    items: [
      {
        id: 'PRD-001',
        name: 'Buku Tulis Sinar Dunia 38 Lembar - Pack isi 10',
        qty: 1,
        price: 36000,
        isWholesale: false,
        subtotal: 36000,
      },
      {
        id: 'PRD-005',
        name: 'Map Kancing Plastik Eagle Clear F4 - Lusin isi 12',
        qty: 1,
        price: 38000,
        isWholesale: false,
        subtotal: 38000,
      },
    ],
    itemsSubtotal: 74000,
    shippingCost: 10000,
    totalAmount: 84000,
  },
  {
    id: 'ORD-2026-005',
    orderNumber: 'TM-ORD-8824',
    createdAt: '2026-10-31 12:05',
    customer: {
      name: 'Anton Wijaya',
      phone: '087711223344',
      address: 'Jl. Rungkut Asri Timur V No. 18',
      city: 'Kota Surabaya',
      province: 'Jawa Timur',
      postalCode: '60293',
    },
    courier: {
      name: 'JNE Express',
      service: 'REG',
      cost: 11000,
    },
    trackingNumber: '',
    status: 'pending', // Belum bayar
    paymentMethod: 'Midtrans BNI Virtual Account (Sandbox)',
    paidAt: null,
    shippedAt: null,
    totalWeight: 2350,
    items: [
      {
        id: 'PRD-002',
        name: 'Kertas HVS PaperOne A4 75gsm - 1 Rim',
        qty: 1,
        price: 49000,
        isWholesale: false,
        subtotal: 49000,
      },
    ],
    itemsSubtotal: 49000,
    shippingCost: 11000,
    totalAmount: 60000,
  },
];

// Helper Format Rupiah
export function formatRupiah(amount) {
  if (amount === undefined || amount === null) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

// Helper Rumus Simple Moving Average 3 Periode (PPL-09)
export function calculateSMA(history) {
  if (!history) return { sma: 0, roundedSMA: 0 };
  const { weekMinus2 = 0, weekMinus1 = 0, weekCurrent = 0 } = history;
  const sma = (weekMinus2 + weekMinus1 + weekCurrent) / 3;
  return {
    sma: Number(sma.toFixed(2)),
    roundedSMA: Math.ceil(sma),
    totalSales3Weeks: weekMinus2 + weekMinus1 + weekCurrent,
  };
}

// Helper Sinkronisasi Produk ke LocalStorage
export const PRODUCTS_STORAGE_KEY = 'tm_master_products';

export function getStoredProducts() {
  try {
    const saved = localStorage.getItem(PRODUCTS_STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.error('Gagal membaca tm_master_products:', e);
  }
  return INITIAL_PRODUCTS;
}

export function setStoredProducts(products) {
  try {
    localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
  } catch (e) {
    console.error('Gagal menyimpan tm_master_products:', e);
  }
}


