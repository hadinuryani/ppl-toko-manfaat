import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Layouts
import CustomerLayout from '../layouts/CustomerLayout';
import AdminLayout from '../layouts/AdminLayout';

// Auth Pages
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';

// Customer Pages
import CatalogPage from '../pages/customer/CatalogPage';
import CartPage from '../pages/customer/CartPage';
import CheckoutPage from '../pages/customer/CheckoutPage';
import CustomerOrdersPage from '../pages/customer/OrdersPage';

// Admin Pages
import DashboardPage from '../pages/admin/DashboardPage';
import ProductsPage from '../pages/admin/ProductsPage';
import AdminOrdersPage from '../pages/admin/OrdersPage';
import RestockPage from '../pages/admin/RestockPage';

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
      <a
        href="/"
        className="mt-4 px-4 py-2 bg-[#173F70] text-white text-xs font-semibold rounded-lg hover:bg-[#12325A] transition-colors"
      >
        Kembali ke Katalog Toko
      </a>
    </div>
  );
}

/**
 * Konfigurasi Seluruh Rute Aplikasi Toko Manfaat
 * Memetakan 10 User Story PPL ke URL terstruktur
 */
export default function AppRoutes() {
  return (
    <Routes>
      {/* ==================================================================== */}
      {/* 1. RUTE AUTENTIKASI (Auth Pages)                                    */}
      {/* ==================================================================== */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* ==================================================================== */}
      {/* 2. RUTE PEMBELI (Customer Layout)                                   */}
      {/* ==================================================================== */}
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

      {/* ==================================================================== */}
      {/* 3. RUTE PEMILIK TOKO (Admin Layout)                                 */}
      {/* ==================================================================== */}
      <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
      
      <Route path="/admin" element={<AdminLayout />}>
        {/* [PPL-10] Dashboard Omzet & Metrik Penjualan */}
        <Route path="dashboard" element={<DashboardPage />} />

        {/* [PPL-07] Master Produk & Stok ATK (CRUD) */}
        <Route path="products" element={<ProductsPage />} />

        {/* [PPL-08] Pesanan Masuk, Cetak Label & Input Resi Kurir */}
        <Route path="orders" element={<AdminOrdersPage />} />

        {/* [PPL-09] Peramalan Kebutuhan Restock (SMA 3 Periode) */}
        <Route path="restock" element={<RestockPage />} />
      </Route>

      {/* ==================================================================== */}
      {/* 4. CATCH-ALL ROUTE (404 Not Found)                                  */}
      {/* ==================================================================== */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

