import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from '../components/navigation';

/**
 * Customer Layout untuk Pembeli
 * Menampilkan Sticky Navbar dengan status sesi login & autentikasi (PPL-06)
 */
export default function CustomerLayout({ children }) {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#334155] flex flex-col font-sans">
      <Navbar cartCount={0} />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex-1 w-full">
        {children || <Outlet />}
      </main>
    </div>
  );
}

