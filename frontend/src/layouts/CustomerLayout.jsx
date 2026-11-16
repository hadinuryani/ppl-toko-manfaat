import React, { useState, useEffect } from 'react';
import { Outlet, useLocation, Link } from 'react-router-dom';
import { LayoutGrid, ArrowRight } from 'lucide-react';
import { Navbar, CustomerBottomNav, AdminBottomNav } from '../components/navigation';
import { useCart } from '../context/CartContext';
import { authService } from '../service';
import { adminNavigation } from './AdminLayout';

/**
 * Modern Customer Layout (Tokopedia / Shopee Mobile Bottom Nav Pattern)
 * - Desktop: Sticky Top Navbar dengan pencarian, keranjang belanja & menu pengguna.
 * - Mobile: Top Header ringkas + Bottom Navigation Bar di bawah jempol (Thumb-Zone).
 */
export default function CustomerLayout({
  children,
  user = null,
}) {
  const { totalItems } = useCart();
  const location = useLocation();
  const [isAdmin, setIsAdmin] = useState(() => authService.isAdmin());

  useEffect(() => {
    const handleAuthChange = () => {
      setIsAdmin(authService.isAdmin());
    };
    window.addEventListener('tm:auth-changed', handleAuthChange);
    return () => window.removeEventListener('tm:auth-changed', handleAuthChange);
  }, []);

  // Bottom Nav tampil di mobile pada semua halaman customer kecuali saat proses Checkout aktif (yang ada isinya)
  const showBottomNav = location.pathname !== '/checkout' || totalItems === 0;

  return (
    <div
      className={`min-h-screen bg-[#F8FAFC] text-[#334155] flex flex-col font-sans ${
        showBottomNav ? (isAdmin ? 'pb-20 lg:pb-0' : 'pb-20 sm:pb-0') : ''
      }`}
    >
      {/* Admin Mode Top Preview Strip */}
      {isAdmin && (
        <aside aria-label="Mode Pratinjau Toko Admin" className="bg-[#1F345F] text-white text-xs px-4 py-2 flex items-center justify-between border-b border-[#172545] z-50">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            <span className="font-bold text-amber-300">Mode Pratinjau Toko</span>
            <span className="hidden sm:inline text-slate-300">&bull; Anda sedang melihat tampilan etalase dari sudut pandang pembeli.</span>
          </div>
          <Link
            to="/admin/dashboard"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#356BF3] hover:bg-blue-600 active:scale-95 text-white font-bold text-[11px] transition-all shadow-xs cursor-pointer"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Dashboard Admin</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </aside>
      )}

      {/* Sticky Top Navbar */}
      <Navbar cartCount={totalItems} user={user} />

      {/* Main Content Area */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex-1 w-full">
        {children || <Outlet />}
      </main>

      {/* Mobile Bottom Navigation Bar (Konsisten & Bebas Lompat Antar Mode) */}
      {showBottomNav && (
        isAdmin ? (
          <AdminBottomNav menuItems={adminNavigation} />
        ) : (
          <CustomerBottomNav cartCount={totalItems} user={user} />
        )
      )}
    </div>
  );
}
