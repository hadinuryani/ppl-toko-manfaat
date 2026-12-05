/**
 * =============================================================================
 * HALAMAN: KERANJANG BELANJA (CartPage.jsx)
 * AKTOR: Pembeli (Customer)
 * TIKET BACKLOG: [PPL-02] Keranjang Belanja (Shopping Cart) & Diskon Grosir
 * =============================================================================
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  ArrowLeft,
  Package,
  AlertCircle,
  LogIn,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { cartService, authService } from '../../service';
import { formatRupiah } from '../../utils/formatters';

export default function CartPage() {
  const {
    cartItems,
    totalItems,
    cartSubtotal,
    totalWeight,
    normalSubtotal,
    wholesaleDiscountTotal,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();

  const [warnings, setWarnings] = useState([]);

  // Validasi Ketersediaan Stok & Harga Grosir ke Backend API (PPL-02)
  useEffect(() => {
    let isMounted = true;
    if (cartItems.length > 0) {
      cartService
        .validateCart(cartItems)
        .then((res) => {
          if (isMounted && res && res.warnings && res.warnings.length > 0) {
            setWarnings(res.warnings);
          } else if (isMounted) {
            setWarnings([]);
          }
        })
        .catch(() => {
          // Abaikan jika backend sedang offline
        });
    } else if (isMounted) {
      setWarnings([]);
    }

    return () => {
      isMounted = false;
    };
  }, [cartItems]);

  if (cartItems.length === 0) {
    return (
      <div className="py-16 text-center space-y-3">
        <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
          <ShoppingCart className="w-6 h-6 stroke-[1.5]" />
        </div>
        <div className="space-y-0.5">
          <h2 className="text-sm font-bold text-slate-900">
            Keranjang Belanja Kosong
          </h2>
          <p className="text-xs text-slate-400">
            Pilih produk ATK yang Anda butuhkan di katalog toko.
          </p>
        </div>
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
          >
            <span>Buka Katalog</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
        <h1 className="text-base font-bold text-slate-900 tracking-tight">
          Keranjang Belanja ({totalItems})
        </h1>
        <button
          type="button"
          onClick={clearCart}
          className="text-xs text-slate-500 hover:text-rose-600 transition-colors inline-flex items-center gap-1 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Hapus Semua</span>
        </button>
      </div>

      {/* Peringatan Ketersediaan Stok dari Server */}
      {warnings.length > 0 && (
        <div className="p-3.5 bg-amber-50/90 border border-amber-200/80 rounded-xl flex items-start gap-2.5 text-xs text-amber-900 shadow-2xs">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-semibold block">Pemberitahuan Ketersediaan Stok:</span>
            <ul className="list-disc list-inside space-y-0.5 text-amber-800 text-[11px]">
              {warnings.map((w, idx) => (
                <li key={idx}>{w}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Grid: Items & Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Kolom Kiri: Items List */}
        <div className="lg:col-span-8 space-y-3">
          <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
            {cartItems.map((item) => {
              const unitSaving = item.price - item.wholesalePrice;

              return (
                <div key={item.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-slate-50 flex items-center justify-center shrink-0 text-slate-400 border border-slate-200/60 overflow-hidden">
                      {item.image ? (
                        <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                      ) : (
                        <Package className="w-5 h-5 stroke-[1.2]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs font-semibold text-slate-900 truncate">
                        {item.name}
                      </h3>
                      <div className="flex items-center gap-2 mt-0.5 text-[11px]">
                        <span className="text-slate-400">{item.weight}g</span>
                        <span className="text-slate-300">&bull;</span>
                        <span className="font-mono text-slate-700">
                          {formatRupiah(item.effectivePrice)}
                        </span>
                        {item.isWholesale && (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                            Grosir
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Qty & Subtotal & Delete */}
                  <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4 shrink-0">
                    <div className="flex flex-col items-end gap-1">
                      <div className="flex items-center border border-slate-200 rounded-lg bg-white overflow-hidden shadow-2xs">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.qty - 1)}
                          className="px-2.5 py-1.5 text-slate-500 hover:bg-slate-50 cursor-pointer transition-colors"
                          title="Kurangi 1"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-3 py-1 font-mono text-xs font-bold text-slate-800 min-w-[30px] text-center">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          disabled={item.stock !== undefined && item.qty >= item.stock}
                          onClick={() => updateQuantity(item.id, item.qty + 1)}
                          className="px-2.5 py-1.5 text-slate-500 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                          title={item.stock !== undefined && item.qty >= item.stock ? `Maksimal stok tercapai (${item.stock} unit)` : 'Tambah 1'}
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      {item.stock !== undefined && item.qty >= item.stock && (
                        <span className="text-[10px] text-amber-600 font-semibold leading-none">
                          Maks. {item.stock} unit
                        </span>
                      )}
                    </div>

                    <span className="font-mono text-xs font-bold text-slate-900 min-w-[85px] text-right">
                      {formatRupiah(item.subtotal)}
                    </span>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer rounded-lg hover:bg-rose-50"
                      title="Hapus barang"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#356BF3] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Tambah Produk Lain</span>
            </Link>
          </div>
        </div>

        {/* Kolom Kanan: Ringkasan Belanja */}
        <div className="lg:col-span-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-2.5">
              Ringkasan Belanja
            </h2>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-600">
                <span>Total Barang</span>
                <span className="font-mono text-slate-900">{totalItems} pcs</span>
              </div>

              <div className="flex items-center justify-between text-slate-600">
                <span>Total Berat</span>
                <span className="font-mono text-slate-900">{(totalWeight / 1000).toFixed(2)} kg</span>
              </div>

              <div className="flex items-center justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono text-slate-900">{formatRupiah(normalSubtotal)}</span>
              </div>

              {wholesaleDiscountTotal > 0 && (
                <div className="flex items-center justify-between text-emerald-700">
                  <span>Diskon Grosir</span>
                  <span className="font-mono font-bold">- {formatRupiah(wholesaleDiscountTotal)}</span>
                </div>
              )}

              <div className="border-t border-slate-100 pt-2.5 flex items-center justify-between">
                <span className="font-bold text-slate-900">Total Harga</span>
                <span className="font-mono text-base font-black text-slate-900">
                  {formatRupiah(cartSubtotal)}
                </span>
              </div>
            </div>

            {authService.isAdmin() ? (
              <div className="space-y-2">
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] leading-relaxed">
                  Akun <strong>Admin</strong> tidak dapat melakukan checkout belanja. Silakan login sebagai <strong>Pembeli</strong>.
                </div>
                <Link
                  to="/admin/dashboard"
                  className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <span>Buka Dashboard Admin</span>
                </Link>
              </div>
            ) : !authService.isAuthenticated() ? (
              <div className="space-y-2">
                <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-900 text-[11px] leading-relaxed">
                  Silakan masuk dengan akun <strong>Pembeli</strong> terlebih dahulu sebelum melanjutkan checkout.
                </div>
                <Link
                  to="/login?redirect=/checkout"
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#356BF3] hover:bg-[#2563EB] text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Masuk untuk Checkout</span>
                </Link>
              </div>
            ) : (
              <Link
                to="/checkout"
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#356BF3] hover:bg-[#2563EB] text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
              >
                <span>Lanjut ke Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
