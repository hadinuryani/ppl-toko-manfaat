import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ShoppingCart,
  User,
  Menu,
  X,
  Clock,
  LogIn,
  LogOut,
  Search,
  Package,
  LayoutGrid,
} from 'lucide-react';
import logo from '../../assets/logo-nav.png';
import { Button } from '../common';
import { authService } from '../../service';

export default function Navbar({
  cartCount = 0,
  user = null,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(() => user || authService.getCurrentUser());
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [navSearch, setNavSearch] = useState(searchParams.get('q') || '');

  useEffect(() => {
    setNavSearch(searchParams.get('q') || '');
  }, [searchParams]);

  useEffect(() => {
    const handleAuthChange = () => {
      setCurrentUser(authService.getCurrentUser());
    };
    window.addEventListener('tm:auth-changed', handleAuthChange);
    return () => window.removeEventListener('tm:auth-changed', handleAuthChange);
  }, []);

  const handleLogout = () => {
    authService.logout();
    setCurrentUser(null);
    navigate('/login');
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

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-40">
      {/* Main Navbar */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Brand Logo & Name */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
          <img
            src={logo}
            alt="Logo Toko Manfaat"
            className="h-9 w-9 object-contain rounded-md"
          />
          <span className="font-extrabold text-base tracking-tight transition-colors">
            <span className="text-slate-900">Toko</span>{' '}
            <span className="text-[#356BF3] font-black">Manfaat</span>
          </span>
        </Link>

        {/* Center Search Bar */}
        <div className="flex-1 max-w-lg hidden sm:block">
          <form onSubmit={handleSearchSubmit} className="relative">
            <input
              type="text"
              placeholder="Cari buku tulis, pensil 2B, pulpen, kertas HVS..."
              value={navSearch}
              onChange={(e) => setNavSearch(e.target.value)}
              className="w-full bg-slate-50 hover:bg-slate-100 focus:bg-white text-xs text-slate-900 placeholder:text-slate-400 pl-9 pr-4 py-2.5 rounded-lg border border-slate-200 focus:border-[#356BF3] transition-all outline-none"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </form>
        </div>

        {/* Right Nav Actions */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {/* Mobile Quick Search Toggle */}
          <button
            type="button"
            onClick={() => {
              setMobileSearchOpen(!mobileSearchOpen);
              if (mobileMenuOpen) setMobileMenuOpen(false);
            }}
            className={`sm:hidden p-2 rounded-lg transition-colors cursor-pointer ${
              mobileSearchOpen ? 'bg-blue-50 text-[#356BF3]' : 'text-slate-600 hover:bg-slate-100'
            }`}
            title="Cari Produk ATK"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Pesanan Saya Link */}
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

          {/* Cart Button */}
          <Link to="/cart">
            <button
              type="button"
              className="relative inline-flex items-center gap-2 px-2.5 sm:px-3 py-2 rounded-lg border border-slate-200 bg-white hover:border-[#356BF3] hover:bg-slate-50 text-slate-800 text-xs font-semibold transition-colors cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4 text-slate-700" />
              <span className="hidden sm:inline">Keranjang</span>
              <span className="text-[10px] font-mono bg-[#356BF3] text-white px-1.5 py-0.2 rounded-full font-bold">
                {cartCount}
              </span>
            </button>
          </Link>

          {/* User Auth Status / CTA */}
          {currentUser ? (
            <div className="flex items-center gap-2">
              {currentUser.role === 'admin' ? (
                <Link to="/admin/dashboard">
                  <Button variant="secondary" size="sm" icon={LayoutGrid} className="px-2.5 sm:px-3 text-xs">
                    <span className="hidden sm:inline">Dashboard Admin</span>
                    <span className="sm:hidden">Admin</span>
                  </Button>
                </Link>
              ) : (
                <div className="hidden sm:flex items-center gap-2 px-2 py-1 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="w-6 h-6 rounded-full bg-[#356BF3]/10 text-[#356BF3] flex items-center justify-center font-bold text-[10px]">
                    <User className="w-3.5 h-3.5" />
                  </div>
                  <div className="flex flex-col text-left pr-1">
                    <span className="text-[11px] font-bold text-slate-800 leading-tight max-w-[120px] truncate">
                      {currentUser.name}
                    </span>
                    <span className="text-[9px] text-slate-400 font-medium">Pembeli</span>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleLogout}
                title="Keluar Sesi Akun"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 text-slate-600 hover:text-rose-600 text-xs font-semibold transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </div>
          ) : (
            <Link to="/login">
              <Button variant="outline" size="sm" icon={LogIn} className="px-2.5 sm:px-3">
                <span className="hidden sm:inline">Masuk</span>
              </Button>
            </Link>
          )}

          {/* Mobile Hamburger Toggle */}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(!mobileMenuOpen);
              if (mobileSearchOpen) setMobileSearchOpen(false);
            }}
            className="sm:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors cursor-pointer"
            title="Menu Navigasi"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dedicated Quick-Search Bar */}
      {mobileSearchOpen && (
        <div className="sm:hidden border-t border-slate-100 bg-slate-50/90 backdrop-blur-xs px-4 py-2.5 animate-in slide-in-from-top-1 duration-150">
          <form
            onSubmit={(e) => {
              handleSearchSubmit(e);
              setMobileSearchOpen(false);
            }}
            className="relative"
          >
            <input
              type="text"
              autoFocus
              placeholder="Cari buku, pulpen, lakban, kertas..."
              value={navSearch}
              onChange={(e) => setNavSearch(e.target.value)}
              className="w-full bg-white text-xs text-slate-900 placeholder:text-slate-400 pl-9 pr-8 py-2 rounded-lg border border-slate-200 focus:border-[#356BF3] outline-none shadow-2xs"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            {navSearch && (
              <button
                type="button"
                onClick={() => setNavSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>
        </div>
      )}

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="sm:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-3">
          <form
            onSubmit={(e) => {
              handleSearchSubmit(e);
              setMobileMenuOpen(false);
            }}
            className="relative"
          >
            <input
              type="text"
              placeholder="Cari ATK..."
              value={navSearch}
              onChange={(e) => setNavSearch(e.target.value)}
              className="w-full bg-slate-50 text-xs text-slate-800 placeholder:text-slate-400 pl-9 pr-4 py-2 rounded-lg border border-slate-200 outline-none"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </form>

          <div className="space-y-1 pt-1">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Package className="w-4 h-4 text-slate-400" />
              <span>Katalog ATK</span>
            </Link>
            <Link
              to="/orders"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Clock className="w-4 h-4 text-slate-400" />
              <span>Pesanan Saya</span>
            </Link>

            {currentUser ? (
              <div className="pt-2 border-t border-slate-100 space-y-1">
                {currentUser.role === 'admin' ? (
                  <Link
                    to="/admin/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold text-[#356BF3] bg-blue-50"
                  >
                    <LayoutGrid className="w-4 h-4" />
                    <span>Masuk ke Dashboard Admin</span>
                  </Link>
                ) : (
                  <div className="px-3 py-1.5 text-xs text-slate-600">
                    Masuk sebagai: <strong className="text-slate-900">{currentUser.name}</strong>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Keluar dari Akun</span>
                </button>
              </div>
            ) : (
              <div className="pt-2 border-t border-slate-100">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-[#356BF3] hover:bg-blue-50"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Masuk / Daftar Akun</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
