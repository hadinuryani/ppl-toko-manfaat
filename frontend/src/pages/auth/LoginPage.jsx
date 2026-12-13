/**
 * =============================================================================
 * HALAMAN: LOGIN PENGGUNA TERPADU (LoginPage.jsx)
 * DIREKTORI: src/pages/auth/
 * AKTOR: Pembeli (Customer) & Pemilik Toko (Admin / Owner)
 * TIKET BACKLOG: [PPL-06] Autentikasi Pengguna (Login & Register Pembeli / Owner)
 * DESKRIPSI: Form login terpadu. Sistem otomatis mengenali peran (role) dari akun.
 * =============================================================================
 */

import { useState } from 'react';
import { Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import {
  LogIn,
  ArrowLeft,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
} from 'lucide-react';
import { useToast } from '../../components/common';
import { authService } from '../../service';
import logo from '../../assets/logo.png';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const rawRedirect = new URLSearchParams(location.search).get('redirect') || '';
  const isSafeInternalPath = rawRedirect.startsWith('/') && !rawRedirect.startsWith('//');
  const safeRedirect = isSafeInternalPath && !rawRedirect.startsWith('/admin') ? rawRedirect : '';
  const adminRedirect = isSafeInternalPath && rawRedirect.startsWith('/admin') ? rawRedirect : '';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});

  if (authService.isAuthenticated() && !isLoading) {
    return (
      <Navigate
        to={authService.isAdmin() ? (adminRedirect || '/admin/dashboard') : (safeRedirect || '/')}
        replace
      />
    );
  }

  const validate = () => {
    const errs = {};
    if (!email.trim()) {
      errs.email = 'Alamat email wajib diisi.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = 'Format email tidak valid (contoh: nama@email.com).';
    }

    if (!password) {
      errs.password = 'Kata sandi wajib diisi.';
    }
    return errs;
  };

  const handleFieldChange = (field, value) => {
    if (field === 'email') setEmail(value);
    if (field === 'password') setPassword(value);
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      toast.error('Silakan lengkapi formulir login sesuai petunjuk.', 'Validasi Gagal');
      return;
    }

    setIsLoading(true);

    try {
      // 1. Panggil API Real Backend Go
      const res = await authService.login({ email: email.trim(), password });
      setIsLoading(false);

      const user = res?.data?.user;
      const userRole = user?.role || 'customer';

      // 2. Sistem otomatis mengenali role dan mengarahkan ke halaman yang sesuai
      if (userRole === 'admin') {
        toast.success(`Selamat datang kembali, ${user?.name || 'Pemilik Toko'}!`, 'Login Berhasil');
        navigate(adminRedirect || '/admin/dashboard');
      } else {
        toast.success(`Selamat datang kembali, ${user?.name || 'Pelanggan'}!`, 'Login Berhasil');
        navigate(safeRedirect || '/');
      }
    } catch (err) {
      setIsLoading(false);

      // Tangani respon error dari backend (kredensial salah / bad request)
      if (err.status === 401 || err.status === 400) {
        setErrors({
          email: 'Kredensial tidak cocok',
          password: 'Periksa kembali kata sandi Anda',
        });
        toast.error(err.message || 'Kombinasi email atau kata sandi salah. Silakan periksa kembali.', 'Gagal Masuk');
        return;
      }

      toast.error(
        err.message || 'Gagal terhubung ke server backend. Pastikan server API sudah berjalan.',
        'Koneksi Gagal'
      );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-100/70 flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[420px] space-y-4">
        {/* Tombol Navigasi Kembali ke Beranda */}
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors py-1 group"
        >
          <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
          <span>Kembali ke Beranda Toko</span>
        </Link>

        {/* Card Login Terpadu */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_10px_30px_-5px_rgba(15,23,42,0.06)] p-6 sm:p-8 space-y-5">
          {/* Brand Header */}
          <div className="text-center space-y-2">
            <Link to="/" className="inline-block group" title="Toko Manfaat">
              <img
                src={logo}
                alt="Logo Toko Manfaat"
                className="h-14 sm:h-16 w-auto mx-auto object-contain transition-transform group-hover:scale-105"
              />
            </Link>
            <div>
              <h1 className="text-lg font-bold text-slate-900 tracking-tight">
                Masuk ke Akun Anda
              </h1>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Silakan masukkan email dan kata sandi Anda untuk melanjutkan
              </p>
            </div>
          </div>

          {/* Form Login Terpadu */}
          <form onSubmit={handleLogin} noValidate className="space-y-4">
            {/* Input Email */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                Alamat Email <span className="text-rose-500 font-bold ml-0.5">*</span>
              </label>
              <div className="relative">
                <input
                  type="email"
                  placeholder="nama@email.com"
                  value={email}
                  onChange={(e) => handleFieldChange('email', e.target.value)}
                  className={`w-full rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 outline-none transition-all ${
                    errors.email
                      ? 'border-2 border-rose-500 bg-rose-50/30 text-rose-900 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 placeholder:text-rose-300'
                      : 'bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#356BF3] focus:ring-2 focus:ring-[#356BF3]/10'
                  }`}
                />
                <Mail className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
                  errors.email ? 'text-rose-500' : 'text-slate-400'
                }`} />
              </div>
              {errors.email && (
                <p className="text-[11px] font-semibold text-rose-600 flex items-center gap-1 mt-1 animate-fadeIn">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0"></span>
                  {errors.email}
                </p>
              )}
            </div>

            {/* Input Password */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                  Kata Sandi <span className="text-rose-500 font-bold ml-0.5">*</span>
                </label>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => handleFieldChange('password', e.target.value)}
                  className={`w-full rounded-xl pl-9 pr-10 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 outline-none transition-all font-mono ${
                    errors.password
                      ? 'border-2 border-rose-500 bg-rose-50/30 text-rose-900 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 placeholder:text-rose-300'
                      : 'bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#356BF3] focus:ring-2 focus:ring-[#356BF3]/10'
                  }`}
                />
                <Lock className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
                  errors.password ? 'text-rose-500' : 'text-slate-400'
                }`} />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer"
                  title={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-[11px] font-semibold text-rose-600 flex items-center gap-1 mt-1 animate-fadeIn">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0"></span>
                  {errors.password}
                </p>
              )}
            </div>

            {/* Ingat Saya Checkbox */}
            <div className="flex items-center">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-3.5 h-3.5 rounded text-[#356BF3] border-slate-300 focus:ring-[#356BF3]"
                />
                <span className="text-xs text-slate-600">Ingat sesi saya di perangkat ini</span>
              </label>
            </div>

            {/* Tombol Masuk */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs active:scale-[0.99] text-white bg-[#356BF3] hover:bg-[#2563EB]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memverifikasi akun...</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Masuk Sekarang</span>
                </>
              )}
            </button>
          </form>

          {/* Footer Register Info */}
          <div className="pt-2 border-t border-slate-100 text-center text-xs text-slate-500">
            <div>
              Belum memiliki akun?{' '}
              <Link
                to={safeRedirect ? `/register?redirect=${encodeURIComponent(safeRedirect)}` : '/register'}
                className="font-bold text-[#356BF3] hover:underline"
              >
                Daftar Sekarang
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
