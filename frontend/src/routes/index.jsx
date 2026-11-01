import React from 'react';
import { Routes, Route, Navigate, Link } from 'react-router-dom';

// Layouts
import CustomerLayout from '../layouts/CustomerLayout';
import AdminLayout from '../layouts/AdminLayout';

// Auth Pages (PPL-06)
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import { authService } from '../service';

// Halaman Sementara (Placeholder) untuk Customer pada Sprint PPL-06
function CustomerHomePlaceholder() {
  const [user, setUser] = React.useState(() => authService.getCurrentUser());

  React.useEffect(() => {
    const handleAuthChange = () => {
      setUser(authService.getCurrentUser());
    };
    window.addEventListener('tm:auth-changed', handleAuthChange);
    return () => window.removeEventListener('tm:auth-changed', handleAuthChange);
  }, []);

  const handleLogout = () => {
    authService.logout();
    setUser(null);
  };

  return (
    <div className="max-w-md mx-auto my-12 p-8 bg-white rounded-2xl border border-slate-200 text-center space-y-4 shadow-xs">
      {user ? (
        <>
          <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center mx-auto text-xl font-bold">
            ✓
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Autentikasi Pengguna Berhasil!
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Masuk sebagai: <strong>{user.name}</strong> ({user.email}) &bull; Peran: <span className="font-semibold text-emerald-600 uppercase">{user.role}</span>
            </p>
          </div>

          <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-[11px] text-emerald-800 leading-relaxed text-left">
            <span className="font-bold">Status Sesi:</span> JWT Token tersimpan & valid.<br />
            <span className="text-slate-500">Modul transaksi belanja ([PPL-01] s/d [PPL-05]) sedang dalam tahap pengerjaan sprint oleh rekan tim.</span>
          </div>

          <div className="pt-2">
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              Keluar (Logout)
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="w-12 h-12 bg-blue-100 text-[#356BF3] rounded-xl flex items-center justify-center mx-auto text-xl font-bold">
            🏪
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Selamat Datang di Toko Manfaat
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Silakan Masuk atau Daftar Akun untuk menguji alur autentikasi pengguna.
            </p>
          </div>

          <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl text-[11px] text-[#356BF3] leading-relaxed text-left">
            <strong>Sprint PPL Toko Manfaat:</strong><br />
            &bull; Fitur Autentikasi Pengguna <strong>[PPL-06]</strong> aktif & siap diuji.<br />
            &bull; Modul <strong>[PPL-01] Katalog Produk ATK</strong> sedang dalam tahap pengerjaan sprint oleh rekan tim.
          </div>

          <div className="pt-2 flex justify-center gap-2">
            <Link
              to="/login"
              className="px-4 py-2 bg-[#356BF3] hover:bg-[#2563EB] text-white rounded-xl text-xs font-bold transition-colors"
            >
              Masuk Akun
            </Link>
            <Link
              to="/register"
              className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
            >
              Daftar Pembeli
            </Link>
          </div>
        </>
      )}
    </div>
  );
}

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
        Kembali ke Beranda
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
        <Route path="/" element={<CustomerHomePlaceholder />} />
      </Route>

      {/* 3. Rute Pemilik Toko / Admin (Admin Layout) */}
      <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route path="dashboard" element={<AdminDashboardPlaceholder />} />
      </Route>

      {/* 4. Fallback */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

