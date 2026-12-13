import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ShoppingCart,
  User,
  X,
  Clock,
  LogOut,
  Search,
  LayoutGrid,
  Package,
} from 'lucide-react';
import logo from '../../assets/logo-nav.png';
import { authService } from '../../service';
import { ConfirmModal } from '../common';

export default function Navbar({
  cartCount = 0,
  user = null,
}) {
  const [currentUser, setCurrentUser] = useState(() => user || authService.getCurrentUser());
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const profileDropdownRef = useRef(null);

  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const paramQ = searchParams.get('q') || '';
  const [prevParamQ, setPrevParamQ] = useState(paramQ);
  const [navSearch, setNavSearch] = useState(paramQ);

  if (paramQ !== prevParamQ) {
    setPrevParamQ(paramQ);
    setNavSearch(paramQ);
  }

  useEffect(() => {
    const handleAuthChange = () => {
      setCurrentUser(authService.getCurrentUser());
    };
    window.addEventListener('tm:auth-changed', handleAuthChange);
    return () => window.removeEventListener('tm:auth-changed', handleAuthChange);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(e.target)) {
        setProfileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleExecuteLogout = () => {
    setLogoutConfirmOpen(false);
    authService.logout();
    setCurrentUser(null);
    navigate('/login');
  };

  const handleNavSearchChange = (val) => {
    setNavSearch(val);
    if (location.pathname === '/' || location.pathname === '/catalog') {
      if (val.trim()) {
        navigate(`/?q=${encodeURIComponent(val.trim())}`, { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (navSearch.trim()) {
      navigate(`/?q=${encodeURIComponent(navSearch.trim())}`);
    } else {
      navigate('/');
    }
  };

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/' || location.pathname === '/catalog';
    return location.pathname.startsWith(path);
  };

  const getInitials = (name) => {
    if (!name) return 'TM';
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-40">
      {/* Main Navbar */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-6">
        {/* Brand Logo & Name (Tulisan Toko Manfaat Tetap Tampil di Atas) */}
        <Link to="/" className="flex items-center gap-2 sm:gap-2.5 shrink-0 group">
          <img
            src={logo}
            alt="Logo Toko Manfaat"
            className="h-8 w-8 sm:h-9 sm:w-9 object-contain rounded-md"
          />
          <span className="font-extrabold text-sm sm:text-base tracking-tight transition-colors">
            <span className="text-slate-900">Toko</span>{' '}
            <span className="text-[#356BF3] font-black">Manfaat</span>
          </span>
        </Link>

        {/* Center Search Bar (Desktop / Tablet) */}
        <div className="flex-1 max-w-md hidden sm:block">
          <form onSubmit={handleSearchSubmit} className="relative">
            <input
              type="text"
              placeholder="Cari buku tulis, pensil 2B, pulpen, kertas atau SKU..."
              value={navSearch}
              onChange={(e) => handleNavSearchChange(e.target.value)}
              className={`w-full bg-slate-50 hover:bg-slate-100 focus:bg-white text-xs text-slate-900 placeholder:text-slate-400 pl-9 py-2 sm:py-2.5 rounded-lg border border-slate-200 focus:border-[#356BF3] transition-all outline-none ${
                navSearch ? 'pr-8' : 'pr-3'
              }`}
            />
            <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            {navSearch && (
              <button
                type="button"
                onClick={() => {
                  setNavSearch('');
                  navigate('/');
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer transition-colors"
                title="Hapus kata kunci pencarian"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>
        </div>

        {/* Right Nav Actions */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Untuk Customer biasa: Link Pesanan & Keranjang Belanja */}
          {currentUser?.role !== 'admin' && (
            <>
              {/* Pesanan Saya Link (Desktop) */}
              <Link
                to="/orders"
                className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  isActive('/orders')
                    ? 'text-white bg-[#356BF3]'
                    : 'text-slate-700 hover:text-slate-950 hover:bg-slate-100'
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>Pesanan Saya</span>
              </Link>

              {/* Cart Button (Desktop) */}
              <Link
                to="/cart"
                className="hidden sm:flex relative p-2 rounded-xl text-slate-700 hover:text-[#356BF3] hover:bg-slate-100 transition-colors items-center justify-center cursor-pointer group"
                title="Keranjang Belanja"
                aria-label={`Keranjang Belanja (${cartCount} barang)`}
              >
                <ShoppingCart className="w-5 h-5 text-slate-700 group-hover:text-[#356BF3] transition-transform group-hover:scale-105" />
                {cartCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#EF4444] text-white font-mono text-[10px] font-black flex items-center justify-center ring-2 ring-white shadow-xs animate-in zoom-in-75 duration-150">
                    {cartCount > 99 ? '99+' : cartCount}
                  </span>
                )}
              </Link>
            </>
          )}

          {/* Vertical Divider (Desktop) */}
          <div className="h-5 w-px bg-slate-200 hidden sm:block mx-0.5" />

          {/* Paling Kanan: Buletan Profil (Avatar Bubble) */}
          <div className="relative" ref={profileDropdownRef}>
            {currentUser ? (
              <button
                type="button"
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#F5A623] hover:bg-[#E09612] text-white flex items-center justify-center text-xs font-black shrink-0 shadow-xs cursor-pointer transition-transform active:scale-95"
                title={`Profil: ${currentUser.name}`}
              >
                {getInitials(currentUser.name)}
              </button>
            ) : (
              <Link
                to="/login"
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border border-slate-200 flex items-center justify-center transition-all cursor-pointer shadow-2xs"
                title="Masuk ke Akun"
              >
                <User className="w-4 h-4" />
              </Link>
            )}

            {/* Dropdown Popup Profil saat Avatar Ditekan */}
            {currentUser && profileDropdownOpen && (
              <div className="absolute right-0 mt-2 w-52 rounded-xl bg-white border border-slate-200 shadow-xl py-1.5 z-50 text-xs animate-in fade-in slide-in-from-top-1 duration-150">
                <div className="px-3.5 py-2.5 border-b border-slate-100">
                  <span className="font-bold text-slate-900 block truncate">
                    {currentUser.name}
                  </span>
                  <span className="text-[10px] text-slate-400 block truncate">
                    {currentUser.role === 'admin' ? 'Pemilik Toko / Admin' : 'Pembeli Terverifikasi'}
                  </span>
                </div>

                <div className="py-1">
                  {currentUser.role === 'admin' ? (
                    <>
                      <Link
                        to="/admin/dashboard"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="flex items-center gap-2 px-3.5 py-2 text-[#356BF3] font-bold hover:bg-blue-50 transition-colors"
                      >
                        <LayoutGrid className="w-3.5 h-3.5" />
                        <span>Dashboard Admin</span>
                      </Link>
                      <Link
                        to="/admin/products"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="flex items-center gap-2 px-3.5 py-2 text-slate-700 hover:bg-slate-50 transition-colors"
                      >
                        <Package className="w-3.5 h-3.5 text-slate-400" />
                        <span>Master Produk</span>
                      </Link>
                      <Link
                        to="/admin/orders"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="flex items-center gap-2 px-3.5 py-2 text-slate-700 hover:bg-slate-50 transition-colors"
                      >
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>Pesanan Masuk</span>
                      </Link>
                    </>
                  ) : (
                    <>
                      <Link
                        to="/orders"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="flex items-center gap-2 px-3.5 py-2 text-slate-700 hover:bg-slate-50 transition-colors"
                      >
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>Pesanan Saya</span>
                      </Link>
                      <Link
                        to="/cart"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="flex items-center gap-2 px-3.5 py-2 text-slate-700 hover:bg-slate-50 transition-colors"
                      >
                        <ShoppingCart className="w-3.5 h-3.5 text-slate-400" />
                        <span>Keranjang Belanja ({cartCount})</span>
                      </Link>
                    </>
                  )}
                </div>

                <div className="pt-1 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      setLogoutConfirmOpen(true);
                    }}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-rose-600 hover:bg-rose-50 cursor-pointer font-semibold transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Keluar Sesi</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal Konfirmasi Logout Navbar (Disesuaikan Peran Pengguna) */}
      <ConfirmModal
        isOpen={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
        onConfirm={handleExecuteLogout}
        title={currentUser?.role === 'admin' ? 'Konfirmasi Keluar Sesi Admin' : 'Konfirmasi Keluar Akun'}
        message={
          currentUser?.role === 'admin'
            ? 'Apakah Anda yakin ingin keluar dari sesi Admin Toko Manfaat? Anda perlu login kembali untuk mengakses Dashboard Pengelolaan Toko.'
            : 'Apakah Anda yakin ingin keluar dari akun Toko Manfaat? Anda dapat masuk kembali kapan saja untuk melanjutkan checkout dan memantau riwayat pesanan.'
        }
        confirmText={currentUser?.role === 'admin' ? 'Ya, Keluar Sesi' : 'Ya, Keluar'}
        cancelText="Batal"
        confirmVariant="danger"
        type="warning"
      />
    </nav>
  );
}
