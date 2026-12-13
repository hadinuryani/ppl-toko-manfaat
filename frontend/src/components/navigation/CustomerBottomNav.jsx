import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Store,
  ShoppingCart,
  Package,
  LogOut,
  LogIn,
} from 'lucide-react';
import { authService } from '../../service';
import { ConfirmModal } from '../common';

/**
 * Mobile Bottom Navigation Bar untuk Customer Toko Manfaat
 * - Etalase (Home)
 * - Keranjang (dengan badge merah jumlah item)
 * - Pesanan (Lacak transaksi)
 * - Logout / Masuk di pojok kanan bawah dengan dialog konfirmasi aman
 */
export default function CustomerBottomNav({ cartCount = 0, user = null }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(() => user || authService.getCurrentUser());
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  useEffect(() => {
    const handleAuthChange = () => {
      setCurrentUser(authService.getCurrentUser());
    };
    window.addEventListener('tm:auth-changed', handleAuthChange);
    return () => window.removeEventListener('tm:auth-changed', handleAuthChange);
  }, []);

  const handleExecuteLogout = () => {
    setLogoutConfirmOpen(false);
    authService.logout();
    setCurrentUser(null);
    navigate('/login');
  };

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/' || location.pathname === '/catalog';
    return location.pathname.startsWith(path);
  };

  const mainTabs = [
    {
      label: 'Etalase',
      path: '/',
      icon: Store,
    },
    {
      label: 'Keranjang',
      path: '/cart',
      icon: ShoppingCart,
      badge: cartCount > 0 ? (cartCount > 99 ? '99+' : cartCount) : null,
    },
    {
      label: 'Pesanan',
      path: '/orders',
      icon: Package,
    },
  ];

  return (
    <>
      <nav className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 sm:hidden shadow-[0_-4px_16px_rgba(0,0,0,0.05)]">
        <div className="grid grid-cols-4 h-16 max-w-md mx-auto px-1">
          {/* 3 Tab Utama: Etalase, Keranjang, Pesanan */}
          {mainTabs.map((item) => {
            const active = isActive(item.path);
            const Icon = item.icon;

            return (
              <Link
                key={item.label}
                to={item.path}
                className={`flex flex-col items-center justify-center gap-1 relative transition-all touch-manipulation active:scale-95 ${
                  active
                    ? 'text-slate-950 font-black'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {/* Active Top Bar Indicator */}
                {active && (
                  <span className="absolute top-0 w-8 h-1 bg-[#356BF3] rounded-full shadow-xs" />
                )}

                {/* Icon Container with subtle background when active & Badge for Cart */}
                <div className="relative">
                  <div
                    className={`p-1.5 rounded-lg transition-all ${
                      active
                        ? 'bg-[#356BF3] text-white scale-105 shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    <Icon
                      className={`w-5 h-5 ${
                        active ? 'stroke-[2.2]' : 'stroke-[1.8]'
                      }`}
                    />
                  </div>

                  {/* Floating Red Notification Badge for Cart */}
                  {item.badge && (
                    <span className="absolute -top-1 -right-2 min-w-[17px] h-4 px-1 rounded-full bg-[#EF4444] text-white font-mono text-[9px] font-bold flex items-center justify-center ring-2 ring-white shadow-xs pointer-events-none animate-in zoom-in-50 duration-150">
                      {item.badge}
                    </span>
                  )}
                </div>

                {/* Text Label */}
                <span
                  className={`text-[10px] tracking-tight leading-none truncate max-w-[70px] ${
                    active ? 'text-[#356BF3] font-bold' : 'text-slate-500 font-medium'
                  }`}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}

          {/* Tab 4 Paling Kanan Bawah: Logout (jika login) / Masuk (jika belum login) */}
          {currentUser ? (
            <button
              type="button"
              onClick={() => setLogoutConfirmOpen(true)}
              className="flex flex-col items-center justify-center gap-1 relative transition-all text-slate-500 hover:text-rose-600 active:scale-95 cursor-pointer touch-manipulation"
              title="Keluar dari Akun"
            >
              <div className="relative">
                <div className="p-1.5 rounded-lg transition-all text-slate-500 hover:bg-rose-50 hover:text-rose-600">
                  <LogOut className="w-5 h-5 stroke-[1.8]" />
                </div>
              </div>
              <span className="text-[10px] tracking-tight leading-none truncate max-w-[70px] text-slate-500 hover:text-rose-600 font-medium">
                Logout
              </span>
            </button>
          ) : (
            <Link
              to="/login"
              className={`flex flex-col items-center justify-center gap-1 relative transition-all touch-manipulation active:scale-95 ${
                location.pathname === '/login'
                  ? 'text-slate-950 font-black'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {location.pathname === '/login' && (
                <span className="absolute top-0 w-8 h-1 bg-[#356BF3] rounded-full shadow-xs" />
              )}
              <div className="relative">
                <div
                  className={`p-1.5 rounded-lg transition-all ${
                    location.pathname === '/login'
                      ? 'bg-[#356BF3] text-white scale-105 shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  <LogIn className="w-5 h-5 stroke-[1.8]" />
                </div>
              </div>
              <span
                className={`text-[10px] tracking-tight leading-none truncate max-w-[70px] ${
                  location.pathname === '/login' ? 'text-[#356BF3] font-bold' : 'text-slate-500 font-medium'
                }`}
              >
                Masuk
              </span>
            </Link>
          )}
        </div>
      </nav>

      {/* Modal Konfirmasi Logout Mobile (Mencegah Ketukan Tak Sengaja) */}
      <ConfirmModal
        isOpen={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
        onConfirm={handleExecuteLogout}
        title="Konfirmasi Keluar Akun"
        message="Apakah Anda yakin ingin keluar dari akun Toko Manfaat? Anda dapat masuk kembali kapan saja untuk melanjutkan checkout dan memantau riwayat pesanan."
        confirmText="Ya, Keluar"
        cancelText="Batal"
        confirmVariant="danger"
        type="warning"
      />
    </>
  );
}
