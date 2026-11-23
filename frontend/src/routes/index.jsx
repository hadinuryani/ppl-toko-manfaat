import React from 'react';
import { Routes, Route, Navigate, Link } from 'react-router-dom';

// Layouts
import CustomerLayout from '../layouts/CustomerLayout';
import AdminLayout from '../layouts/AdminLayout';

// Auth Pages (PPL-06)
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import { authService } from '../service';

// Customer Pages
import CatalogPage from '../pages/customer/CatalogPage';
import CartPage from '../pages/customer/CartPage';
import CheckoutPage from '../pages/customer/CheckoutPage';
import CustomerOrdersPage from '../pages/customer/OrdersPage';

// Admin Pages (PPL-07, PPL-08, PPL-09)
import ProductsPage from '../pages/admin/ProductsPage';
import AdminOrdersPage from '../pages/admin/OrdersPage';
import RestockPage from '../pages/admin/RestockPage';

// Halaman Sementara (Placeholder) untuk Admin setelah Login (PPL-06)
function AdminDashboardPlaceholder() {
  const user = authService.getCurrentUser();

  return (
    <div className="max-w-md mx-auto my-12 p-8 bg-white rounded-2xl border border-slate-200 text-center space-y-4 shadow-xs">
      <div className="w-12 h-12 bg-blue-100 text-[#356BF3] rounded-xl flex items-center justify-center mx-auto text-xl font-bold">
        ⚡
      </div>
      <div>
        <h2 className="text-base font-bold text-slate-900">
          Panel Admin Terotentikasi
        </h2>
        <p className="text-xs text-slate-600 mt-1">
          Selamat datang, <strong>{user?.name || 'Pemilik Toko'}</strong> ({user?.email}). Sesi JWT Token terverifikasi.
        </p>
      </div>

      <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600 leading-relaxed">
        <strong>Sprint PPL Toko Manfaat:</strong><br />
        Autentikasi Hak Akses Admin <strong>[PPL-06]</strong> aktif.<br />
        Modul <strong>[PPL-07] Master Produk</strong> dan <strong>[PPL-10] Dashboard Omzet</strong> akan diisi pada tiket sprint berikutnya.
      </div>
    </div>
  );
}

// 404 Not Found Page Component
function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#F5F7FA] flex flex-col items-center justify-center p-4 text-center">
      <div className="w-12 h-12 rounded-xl bg-slate-200 text-slate-500 flex items-center justify-center font-bold text-lg mb-3">
        404
      </div>
      <h1 className="text-base font-bold text-slate-900">Halaman Tidak Ditemukan</h1>
      <p className="text-xs text-slate-500 mt-1 max-w-sm">
        Rute URL yang Anda tuju tidak tersedia atau telah dipindahkan.
      </p>
      <Link
        to="/"
        className="mt-4 px-4 py-2 bg-[#173F70] text-white text-xs font-semibold rounded-lg hover:bg-[#12325A] transition-colors"
      >
        Kembali ke Katalog Toko
      </Link>
    </div>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* 1. Rute Autentikasi Pengguna (PPL-06) */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* 2. Rute Pembeli (Customer Layout) */}
      <Route element={<CustomerLayout />}>
        {/* [PPL-01] Katalog Produk & Filter 6 Kategori ATK */}
        <Route path="/" element={<CatalogPage />} />
        <Route path="/catalog" element={<Navigate to="/" replace />} />

        {/* [PPL-02] Keranjang Belanja & Diskon Grosir */}
        <Route path="/cart" element={<CartPage />} />

        {/* [PPL-03] & [PPL-04] Checkout, Ongkir Kurir & Midtrans Sandbox */}
        <Route path="/checkout" element={<CheckoutPage />} />

        {/* [PPL-05] Riwayat & Status Pesanan Pembeli */}
        <Route path="/orders" element={<CustomerOrdersPage />} />
      </Route>

      {/* 3. Rute Pemilik Toko / Admin (Admin Layout) */}
      <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route path="dashboard" element={<AdminDashboardPlaceholder />} />

        {/* [PPL-07] Master Produk & Stok ATK (CRUD) */}
        <Route path="products" element={<ProductsPage />} />

        {/* [PPL-08] Pesanan Masuk, Cetak Label & Input Resi Kurir */}
        <Route path="orders" element={<AdminOrdersPage />} />

        {/* [PPL-09] Peramalan Kebutuhan Restock (SMA 3 Periode) */}
        <Route path="restock" element={<RestockPage />} />
      </Route>

      {/* 4. Fallback */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
