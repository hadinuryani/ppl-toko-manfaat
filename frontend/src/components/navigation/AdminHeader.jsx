import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Store, UserCheck, ExternalLink } from 'lucide-react';
import { authService } from '../../service';
import { ConfirmModal } from '../common';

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
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const currentUser = authService.getCurrentUser();

  const handleExecuteLogout = () => {
    setLogoutConfirmOpen(false);
    authService.logout();
    navigate('/login');
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setProfileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="h-16 bg-white border-b border-slate-100 sticky top-0 z-30 px-4 sm:px-6 flex items-center justify-between">
      {/* Left: Page Title + Subtitle (Tegas, Proporsional & Mudah Dibaca) */}
      <div className="flex items-center gap-3">
        <div>
          <h1 className="text-base sm:text-xl font-bold text-slate-900 leading-tight tracking-tight">
            {title}
          </h1>
          <p className="hidden sm:block text-xs text-slate-500 leading-none mt-1">
            {currentSubtitle}
          </p>
        </div>
      </div>

      {/* Right: Storefront Link & User Profile (Avatar TM Oranye Emas + Pemilik Toko) */}
      <div className="flex items-center gap-3">
        <Link
          to="/"
          target="_blank"
          rel="noopener noreferrer"
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#356BF3] bg-[#EBF2FF] hover:bg-[#DCE8FD] transition-colors border border-[#DCE8FD] group"
          title="Buka Halaman Etalase Toko untuk Pembeli di Tab Baru"
        >
          <Store className="w-3.5 h-3.5" />
          <span>Lihat Toko</span>
          <ExternalLink className="w-3 h-3 text-[#356BF3]/70 group-hover:text-[#356BF3]" />
        </Link>

        {/* Profile Dropdown Container */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
            className="flex items-center gap-2 cursor-pointer select-none py-1 px-1.5 rounded-lg hover:bg-slate-50 transition-colors"
            title="Menu Akun Admin"
          >
            <div className="w-8 h-8 rounded-full bg-[#F5A623] text-white flex items-center justify-center text-xs font-black shrink-0 shadow-xs">
              TM
            </div>
            <span className="hidden sm:inline text-xs font-semibold text-slate-800">
              {currentUser?.name || 'Pemilik Toko'}
            </span>
            <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${profileDropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Profile Dropdown Popup */}
          {profileDropdownOpen && (
            <div className="absolute right-0 mt-1.5 w-56 rounded-xl bg-white border border-slate-200 shadow-xl py-1.5 z-50 text-xs animate-in fade-in slide-in-from-top-1 duration-150">
              <div className="px-3.5 py-2 border-b border-slate-100">
                <span className="font-bold text-slate-900 block truncate">
                  {currentUser?.name || 'Ahmad Hadi'}
                </span>
                <span className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                  <UserCheck className="w-3 h-3 text-emerald-600" />
                  <span>Owner / Administrator</span>
                </span>
              </div>

              <div className="py-1">
                <Link
                  to="/"
                  onClick={() => setProfileDropdownOpen(false)}
                  className="flex items-center gap-2 px-3.5 py-2 text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <Store className="w-4 h-4 text-slate-400" />
                  <span>Kunjungi Etalase Toko</span>
                </Link>
              </div>

              <div className="border-t border-slate-100 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setProfileDropdownOpen(false);
                    setLogoutConfirmOpen(true);
                  }}
                  className="w-full flex items-center gap-2 px-3.5 py-2 text-rose-600 hover:bg-rose-50 transition-colors text-left font-semibold cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-rose-500" />
                  <span>Keluar Sesi Admin</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Quick Logout Button Khusus Mobile */}
        <button
          type="button"
          onClick={() => setLogoutConfirmOpen(true)}
          className="lg:hidden p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
          title="Keluar Sesi Admin"
          aria-label="Keluar Sesi Admin"
        >
          <LogOut className="w-4 h-4 text-rose-500" />
        </button>
      </div>

      {/* Modal Konfirmasi Logout Sesi Admin */}
      <ConfirmModal
        isOpen={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
        onConfirm={handleExecuteLogout}
        title="Konfirmasi Keluar Sesi Admin"
        message="Apakah Anda yakin ingin keluar dari sesi Dashboard Admin? Setiap perubahan data atau pengaturan yang belum disimpan akan dibatalkan."
        confirmText="Ya, Keluar Sesi"
        cancelText="Batal"
        confirmVariant="danger"
        type="warning"
      />
    </header>
  );
}
