import React from 'react';
import { Link } from 'react-router-dom';
import { LayoutGrid, ChevronDown, LogOut, Store } from 'lucide-react';

const defaultSubtitles = {
  Dashboard: 'Ringkasan performa toko Anda hari ini',
  'Master Produk': 'Katalog inventaris & pengelolaan stok ATK',
  'Master Produk & Stok': 'Katalog inventaris & pengelolaan stok ATK',
  'Pesanan Masuk': 'Daftar transaksi pesanan & status pengiriman',
  'Pesanan & Resi': 'Daftar transaksi pesanan & status pengiriman',
  'Peramalan Restock (SMA)': 'Estimasi kebutuhan stok metode Simple Moving Average',
};

/**
 * Clean & Modern Admin Header - Sesuai Mockup Desain
 * - Kiri: Ikon button kotak biru muda (#EBF2FF) sebagai toggle sidebar + Judul & Subtitle
 * - Kanan: Avatar bundar TM warna emas oranye (#F5A623) + label Pemilik Toko & ChevronDown
 */
export default function AdminHeader({
  title = 'Dashboard',
  subtitle,
  onToggleSidebar,
  sidebarOpen = true,
  onLogout,
}) {
  const currentSubtitle = subtitle || defaultSubtitles[title] || 'Ringkasan performa toko Anda hari ini';

  return (
    <header className="h-16 bg-white border-b border-slate-100 sticky top-0 z-30 px-4 sm:px-6 flex items-center justify-between">
      {/* Left: Sidebar Toggle Button (Square Light Blue) & Page Title + Subtitle */}
      <div className="flex items-center gap-3">
        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            className="w-9 h-9 rounded-xl bg-[#EBF2FF] text-[#356BF3] border border-[#DCE8FD] flex items-center justify-center hover:bg-[#DCE8FD] transition-colors cursor-pointer shrink-0"
            title={sidebarOpen ? 'Sembunyikan Sidebar' : 'Tampilkan Sidebar'}
            aria-label="Toggle Sidebar"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
        )}

        <div>
          <h1 className="text-sm sm:text-base font-bold text-slate-900 leading-tight tracking-tight">
            {title}
          </h1>
          <p className="hidden sm:block text-[11px] text-slate-400 leading-none mt-0.5">
            {currentSubtitle}
          </p>
        </div>
      </div>

      {/* Right: Storefront Link & User Profile (Avatar TM Oranye Emas + Pemilik Toko) */}
      <div className="flex items-center gap-3">
        <Link
          to="/"
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#356BF3] bg-[#EBF2FF] hover:bg-[#DCE8FD] transition-colors border border-[#DCE8FD]"
          title="Buka Halaman Etalase Toko untuk Pembeli"
        >
          <Store className="w-3.5 h-3.5" />
          <span>Lihat Toko</span>
        </Link>

        <div className="flex items-center gap-2 cursor-pointer select-none py-1 px-1.5 rounded-lg hover:bg-slate-50 transition-colors">
          <div className="w-8 h-8 rounded-full bg-[#F5A623] text-white flex items-center justify-center text-xs font-black shrink-0 shadow-xs">
            TM
          </div>
          <span className="hidden sm:inline text-xs font-semibold text-slate-800">
            Pemilik Toko
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        </div>

        {/* Mobile Quick Logout Icon */}
        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            className="lg:hidden p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            title="Keluar Sesi Admin"
          >
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>
    </header>
  );
}
