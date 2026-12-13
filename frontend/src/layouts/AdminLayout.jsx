import { useState } from 'react';
import { Outlet, useNavigate, useLocation, Navigate } from 'react-router-dom';
import {
  LayoutGrid,
  Package,
  ClipboardList,
  TrendingUp,
  Store,
} from 'lucide-react';
import { AdminSidebar, AdminHeader, AdminBottomNav } from '../components/navigation';
import { ConfirmModal } from '../components/common';
import { authService } from '../service';

/**
 * Konfigurasi Menu Navigasi Admin Toko Manfaat
 * Dikelola di level Layout agar terpusat dan konsisten.
 */
// eslint-disable-next-line react-refresh/only-export-components
export const adminNavigation = [
  {
    label: 'Dashboard Omzet',
    shortLabel: 'Dashboard',
    path: '/admin/dashboard',
    icon: LayoutGrid,
  },
  {
    label: 'Master Produk & Stok',
    shortLabel: 'Produk',
    path: '/admin/products',
    icon: Package,
  },
  {
    label: 'Pesanan & Resi',
    shortLabel: 'Pesanan',
    path: '/admin/orders',
    icon: ClipboardList,
  },
  {
    label: 'Peramalan Restock (SMA)',
    shortLabel: 'Restock',
    path: '/admin/restock',
    icon: TrendingUp,
  },
  {
    label: 'Lihat Etalase Toko',
    shortLabel: 'Etalase',
    path: '/',
    icon: Store,
  },
];

/**
 * Admin Layout
 * Standar e-commerce dengan UX terbaik:
 * - Desktop: 1 Tombol Toggle tunggal di Header untuk Hide/Show Sidebar.
 * - Mobile: Bottom Navigation Bar di bawah layar.
 * - Dinamis: Judul Header otomatis menyesuaikan halaman aktif tanpa redundansi di konten.
 */
export default function AdminLayout({
  children,
  pageTitle,
}) {
  const [sidebarOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('tm_admin_sidebar_open');
      if (saved !== null) return saved === 'true';
      return true;
    }
    return true;
  });

  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Pemetaan Judul Header Otomatis berdasarkan URL (Singkat & Tegas)
  const getPageTitle = (pathname) => {
    if (pathname.includes('/admin/products')) return 'Master Produk';
    if (pathname.includes('/admin/orders')) return 'Pesanan Masuk';
    if (pathname.includes('/admin/restock')) return 'Peramalan Restock (SMA)';
    return 'Dashboard';
  };

  const activeTitle = pageTitle || getPageTitle(location.pathname);

  // Proteksi Akses Instan: Tamu diarahkan ke login dengan ?redirect, sedangkan customer diarahkan ke katalog
  if (!authService.isAuthenticated()) {
    const target = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/login?redirect=${target}`} replace />;
  }
  if (!authService.isAdmin()) {
    return <Navigate to="/" replace />;
  }

  const handleLogout = () => {
    setLogoutConfirmOpen(true);
  };

  const handleExecuteLogout = () => {
    setLogoutConfirmOpen(false);
    authService.logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#334155] font-sans flex">
      {/* Desktop Sidebar */}
      <AdminSidebar
        menuItems={adminNavigation}
        isOpen={sidebarOpen}
        onLogout={handleLogout}
      />

      {/* Main Admin Wrapper */}
      <div className="flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out lg:pl-64">
        {/* Top Header Ringkas dengan 1 Baris Judul & Aksi */}
        <AdminHeader
          title={activeTitle}
          onLogout={handleLogout}
        />

        {/* Content Body dengan konsistensi padding & max-width 7xl */}
        <main className="p-4 sm:p-6 lg:p-7 pb-24 lg:pb-10 flex-1 max-w-7xl w-full mx-auto">
          {children || <Outlet />}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (Khusus layar < lg) */}
      <AdminBottomNav menuItems={adminNavigation} />

      {/* Modal Konfirmasi Logout Sesi Admin */}
      <ConfirmModal
        isOpen={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
        onConfirm={handleExecuteLogout}
        title="Konfirmasi Keluar Sesi Admin"
        message="Apakah Anda yakin ingin keluar dari sesi Dashboard Admin? Setiap perubahan yang belum disimpan akan dibatalkan."
        confirmText="Ya, Keluar Sesi"
        cancelText="Batal"
        confirmVariant="danger"
        type="warning"
      />
    </div>
  );
}
