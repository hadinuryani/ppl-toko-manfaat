import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { ShoppingCart, ArrowRight } from 'lucide-react';
import { Navbar } from '../components/navigation';
import { useCart } from '../context/CartContext';
import { formatRupiah } from '../utils/formatters';

/**
 * Minimalist Customer Layout (No-Footer App Style)
 * Terhubung ke CartContext untuk menampilkan total belanja real-time pada Navbar & Floating Mobile Cart
 */
export default function CustomerLayout({
  children,
  user = null,
}) {
  const { totalItems, cartSubtotal } = useCart();
  const location = useLocation();

  // Floating Mini-Cart hanya aktif di mobile jika keranjang terisi & bukan di halaman checkout/cart
  const showFloatingCart =
    totalItems > 0 &&
    location.pathname !== '/cart' &&
    location.pathname !== '/checkout';

  return (
    <div className={`min-h-screen bg-[#F8FAFC] text-[#334155] flex flex-col font-sans ${showFloatingCart ? 'pb-20 sm:pb-0' : ''}`}>
      {/* Sticky Top Navbar */}
      <Navbar cartCount={totalItems} user={user} />

      {/* Main Content Area (Clean & Edge-to-Edge) */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex-1 w-full">
        {children || <Outlet />}
      </main>

      {/* Floating Mini-Cart Bar di Mobile (Pola Modern Tokopedia/Shopee untuk Kemudahan One-Thumb) */}
      {showFloatingCart && (
        <div className="sm:hidden fixed bottom-4 inset-x-4 z-30 animate-in slide-in-from-bottom-3 duration-200">
          <Link
            to="/cart"
            className="flex items-center justify-between p-3 rounded-2xl bg-slate-900 text-white shadow-xl shadow-slate-900/30 border border-slate-800 active:scale-[0.98] transition-transform"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#356BF3] flex items-center justify-center shrink-0">
                <ShoppingCart className="w-4 h-4 text-white" />
              </div>
              <div>
                <span className="text-[11px] font-medium text-slate-300 block leading-tight">
                  {totalItems} barang di keranjang
                </span>
                <span className="font-mono text-xs font-black text-white">
                  {formatRupiah(cartSubtotal)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 text-xs font-bold text-white bg-[#356BF3] hover:bg-[#2563EB] px-3 py-1.5 rounded-xl shadow-2xs">
              <span>Keranjang</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </Link>
        </div>
      )}
    </div>
  );
}
