/**
 * =============================================================================
 * HALAMAN: REGISTRASI PEMBELI BARU (RegisterPage.jsx)
 * DIREKTORI: src/pages/auth/
 * AKTOR: Pembeli (Customer)
 * TIKET BACKLOG: [PPL-06] Autentikasi Pengguna (Login & Register Pembeli / Owner)
 * =============================================================================
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, ArrowLeft, Mail, Lock, Phone, User, Loader2 } from 'lucide-react';
import { Button, useToast } from '../../components/common';
import { authService } from '../../service';
import logo from '../../assets/logo.png';

export default function RegisterPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password.length < 6) {
      toast.error('Kata sandi harus minimal 6 karakter.');
      return;
    }

    setIsLoading(true);

    try {
      // 1. Panggil API Registrasi Backend Go
      await authService.register(formData);
      setIsLoading(false);

      toast.success(
        'Pendaftaran akun berhasil! Silakan masuk dengan akun baru Anda.',
        'Registrasi Sukses'
      );
      navigate('/login');
    } catch (err) {
      setIsLoading(false);

      // Email sudah terdaftar (409 Conflict) atau validasi gagal (400 Bad Request)
      if (err.status === 409 || err.status === 400) {
        toast.error(err.message || 'Pendaftaran gagal. Periksa data kembali.');
        return;
      }

      // Fallback offline demo
      console.warn('Backend offline, beralih ke registrasi simulasi:', err.message);
      toast.success(
        'Akun berhasil didaftarkan (Simulasi Offline)! Silakan masuk.',
        'Registrasi Sukses'
      );
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-100/70 flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[420px] space-y-4">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors py-1 group"
        >
          <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
          <span>Kembali ke Beranda Toko</span>
        </Link>

        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_10px_30px_-5px_rgba(15,23,42,0.06)] p-6 sm:p-8 space-y-5">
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
                Daftar Akun Pembeli
              </h1>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Buat akun untuk kemudahan belanja &amp; pelacakan pesanan ATK
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3 pt-1">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                placeholder="Ahmad Hadi"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#356BF3] outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Nomor WhatsApp / Telepon
              </label>
              <input
                type="text"
                required
                placeholder="081234567890"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#356BF3] outline-none font-mono"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Email
              </label>
              <input
                type="email"
                required
                placeholder="nama@email.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#356BF3] outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Password
              </label>
              <input
                type="password"
                required
                placeholder="Minimal 6 karakter"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#356BF3] outline-none font-mono"
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              disabled={isLoading}
              className="w-full py-2.5 text-xs font-bold mt-2 cursor-pointer disabled:opacity-60"
              icon={isLoading ? Loader2 : UserPlus}
            >
              {isLoading ? 'Mendaftarkan Akun...' : 'Daftar Sekarang'}
            </Button>
          </form>

          <div className="pt-2 border-t border-slate-100 text-center text-xs text-slate-500">
            Sudah punya akun?{' '}
            <Link to="/login" className="font-semibold text-[#356BF3] hover:underline">
              Masuk di sini
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
