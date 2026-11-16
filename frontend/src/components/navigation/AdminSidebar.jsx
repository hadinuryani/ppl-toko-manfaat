import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import logo from '../../assets/logo-white.png';
import { authService } from '../../service';
import { ConfirmModal } from '../common';

/**
 * Desktop Admin Sidebar Component - Dark Royal Navy Theme
 * - Sesuai Mockup Desain: Latar Gelap Navy (#1F345F), Teks Biru Muted (#A6BFDE),
 * - Menu Aktif: Pill Biru Elektrik (#356BF3) dengan teks & ikon putih solid.
 * - Hiasan gelombang kurva halus di bagian bawah sidebar.
 */
export default function AdminSidebar({
  menuItems = [],
  isOpen = true,
  onLogout,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const isActive = (path) => location.pathname === path;

  const handleExecuteLogout = () => {
    setLogoutConfirmOpen(false);
    authService.logout();
    navigate('/login');
  };

  return (
    <aside
      className={`hidden lg:flex fixed top-0 bottom-0 left-0 z-40 bg-[#1F345F] border-r border-[#172545] flex-col justify-between transition-all duration-300 ease-in-out select-none ${
        isOpen ? 'w-64' : 'w-16'
      }`}
    >
      {/* Brand Header: Logo Toko Manfaat */}
      <div className="relative z-10">
        <div
          className={`flex items-center justify-center transition-all duration-300 ${
            isOpen ? 'pt-6 pb-3 px-6' : 'py-4 px-2'
          }`}
        >
          <Link
            to="/admin/dashboard"
            className="flex items-center justify-center group"
            title="Dashboard Admin Toko Manfaat"
          >
            <img
              src={logo}
              alt="Logo Toko Manfaat"
              className={`object-contain transition-all duration-300 group-hover:scale-105 ${
                isOpen ? 'h-20 w-auto' : 'h-8 w-8'
              }`}
            />
          </Link>
        </div>

        {/* Navigation Menu */}
        <div className={`py-3 space-y-4 overflow-y-auto ${isOpen ? 'px-3.5' : 'px-2'}`}>
          <div>
            {isOpen && (
              <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#7E96B9] block mb-2">
                Menu Pengelolaan
              </span>
            )}
            <nav className="space-y-1.5">
              {menuItems.map((item) => {
                const active = isActive(item.path);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    title={!isOpen ? item.label : undefined}
                    className={`group flex items-center rounded-xl text-xs font-semibold transition-all ${
                      isOpen ? 'px-3.5 py-2.5 justify-between' : 'p-2.5 justify-center'
                    } ${
                      active
                        ? 'bg-[#356BF3] text-white font-semibold shadow-md shadow-blue-900/40'
                        : 'text-[#A6BFDE] hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <div className={`flex items-center gap-3 min-w-0 ${!isOpen ? 'justify-center' : ''}`}>
                      {Icon && (
                        <Icon
                          className={`w-4 h-4 shrink-0 transition-colors ${
                            active
                              ? 'text-white stroke-[2.2]'
                              : 'text-[#8AA6CE] group-hover:text-white stroke-[1.8]'
                          }`}
                        />
                      )}
                      {isOpen && <span className="truncate">{item.label}</span>}
                    </div>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      </div>

      {/* Bottom Area: Decorative Dark Wave SVG & Dedicated Logout Button */}
      <div className="relative pt-6">
        {/* Decorative Wave Curves */}
        <div className="absolute bottom-12 left-0 right-0 h-28 overflow-hidden pointer-events-none z-0">
          <svg viewBox="0 0 256 120" preserveAspectRatio="none" className="w-full h-full">
            <path
              d="M0,50 C60,85 110,25 170,65 C220,95 245,45 256,55 L256,120 L0,120 Z"
              fill="#16274B"
              opacity="0.85"
            />
            <path
              d="M0,75 C70,40 130,90 190,60 C230,40 245,70 256,75 L256,120 L0,120 Z"
              fill="#273F6E"
              opacity="0.65"
            />
          </svg>
        </div>

        {/* Bottom Sidebar: Logout Button */}
        <div
          className={`relative z-10 p-3 border-t border-white/10 flex flex-col gap-1 ${
            isOpen ? '' : 'items-center'
          }`}
        >
          <button
            type="button"
            onClick={() => setLogoutConfirmOpen(true)}
            title="Keluar Sesi Admin"
            className={`flex items-center rounded-xl text-xs font-semibold text-[#A6BFDE] hover:text-white hover:bg-white/10 border border-transparent transition-colors cursor-pointer group ${
              isOpen ? 'w-full gap-3 px-3.5 py-2.5' : 'p-2.5 justify-center'
            }`}
          >
            <LogOut className="w-4 h-4 text-[#8AA6CE] group-hover:text-white transition-colors shrink-0" />
            {isOpen && <span>Keluar Sesi</span>}
          </button>
        </div>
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
    </aside>
  );
}
