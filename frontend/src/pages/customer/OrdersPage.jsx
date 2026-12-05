/**
 * =============================================================================
 * HALAMAN: STATUS & RIWAYAT PESANAN PEMBELI (OrdersPage.jsx)
 * AKTOR: Pembeli (Customer)
 * TIKET BACKLOG: [PPL-05] Riwayat & Status Pesanan Pembeli
 * =============================================================================
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  Truck,
  Copy,
  Check,
  Package,
  ShoppingBag,
  CheckCircle2,
  User,
  LogIn,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useToast, ConfirmModal } from '../../components/common';
import { orderService, authService } from '../../service';
import { formatRupiah, getImageUrl } from '../../utils/formatters';

export default function OrdersPage() {
  const toast = useToast();
  const { orders, updateOrderStatus } = useCart();
  const [activeTab, setActiveTab] = useState('all');
  const [copiedResi, setCopiedResi] = useState(null);
  const [apiOrders, setApiOrders] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(() => authService.isAuthenticated());
  const [confirmReceiveOrder, setConfirmReceiveOrder] = useState(null);
  const [isConfirmingReceive, setIsConfirmingReceive] = useState(false);

  // Ambil riwayat pesanan riil dari Backend API (PPL-05) hanya ketika pengguna sudah login
  useEffect(() => {
    let isMounted = true;

    const loadCustomerOrders = () => {
      const authed = authService.isAuthenticated();
      if (isMounted) setIsAuthenticated(authed);

      if (!authed) {
        if (isMounted) setApiOrders([]);
        return;
      }

      orderService
        .getCustomerOrders({ status: activeTab })
        .then((data) => {
          if (isMounted && Array.isArray(data)) {
            // Format respons API agar selaras dengan skema card UI
            const formatted = data.map((o) => ({
              id: o.id,
              orderNumber: o.order_number,
              createdAt: o.created_at ? o.created_at.replace('T', ' ').substring(0, 16) : '',
              customer: {
                name: o.customer_name,
                phone: o.customer_phone,
                address: o.customer_address,
                city: o.destination_city,
                province: o.destination_province,
                postalCode: o.postal_code,
              },
              courier: {
                name: o.courier_name,
                service: o.courier_service,
                cost: o.shipping_cost,
              },
              trackingNumber: o.tracking_number,
              status: o.status,
              paymentMethod: o.payment_method,
              paidAt: o.paid_at,
              shippedAt: o.shipped_at,
              totalWeight: o.total_weight,
              items: (o.items || []).map((it) => ({
                id: it.product_id,
                name: it.name || it.product_name,
                image: it.image,
                qty: it.qty,
                price: it.price,
                isWholesale: it.is_wholesale,
                subtotal: it.subtotal,
              })),
              itemsSubtotal: o.items_subtotal,
              shippingCost: o.shipping_cost,
              totalAmount: o.total_amount,
            }));
            setApiOrders(formatted);
          }
        })
        .catch((err) => {
          if (isMounted) {
            if (err?.status === 401) {
              setApiOrders([]);
            } else {
              setApiOrders(null);
            }
          }
        });
    };

    loadCustomerOrders();

    window.addEventListener('tm:auth-changed', loadCustomerOrders);
    window.addEventListener('tm:orders-updated', loadCustomerOrders);
    window.addEventListener('storage', loadCustomerOrders);

    return () => {
      isMounted = false;
      window.removeEventListener('tm:auth-changed', loadCustomerOrders);
      window.removeEventListener('tm:orders-updated', loadCustomerOrders);
      window.removeEventListener('storage', loadCustomerOrders);
    };
  }, [activeTab]);

  const displayOrders = !isAuthenticated ? [] : apiOrders !== null ? apiOrders : orders;

  const filteredOrders = displayOrders.filter((order) => {
    if (activeTab === 'all') return true;
    return order.status === activeTab;
  });

  const handleConfirmReceived = async (orderId) => {
    updateOrderStatus(orderId, 'completed');
    if (apiOrders) {
      setApiOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'completed' } : o))
      );
    }
    toast.success('Pesanan telah dikonfirmasi selesai. Terima kasih!', 'Pesanan Diterima');
    try {
      await orderService.confirmOrderReceived(orderId);
      window.dispatchEvent(new Event('tm:orders-updated'));
    } catch (err) {
      // Local state is already updated
    }
  };

  const handleExecuteConfirmReceived = async () => {
    if (!confirmReceiveOrder) return;
    setIsConfirmingReceive(true);
    await handleConfirmReceived(confirmReceiveOrder.id);
    setIsConfirmingReceive(false);
    setConfirmReceiveOrder(null);
  };

  const handleCopyResi = (resi) => {
    navigator.clipboard.writeText(resi);
    setCopiedResi(resi);
    setTimeout(() => setCopiedResi(null), 2000);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'paid':
        return (
          <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
            Perlu Dikirim
          </span>
        );
      case 'shipped':
        return (
          <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
            Dalam Pengiriman
          </span>
        );
      case 'completed':
        return (
          <span className="text-[11px] font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-2.5 py-0.5 rounded-full">
            Selesai
          </span>
        );
      case 'pending':
        return (
          <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
            Menunggu Pembayaran
          </span>
        );
      default:
        return (
          <span className="text-[11px] font-medium text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
        <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
          Pesanan Saya
        </h1>
        <Link
          to="/"
          className="text-xs font-semibold text-[#356BF3] hover:underline flex items-center gap-1"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>Belanja Lagi</span>
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {[
          { key: 'all', label: 'Semua' },
          { key: 'paid', label: 'Perlu Dikirim' },
          { key: 'shipped', label: 'Dalam Pengiriman' },
          { key: 'completed', label: 'Selesai' },
          { key: 'pending', label: 'Menunggu Bayar' },
        ].map((tab) => {
          const count =
            tab.key === 'all'
              ? displayOrders.length
              : displayOrders.filter((o) => o.status === tab.key).length;
          const active = activeTab === tab.key;

          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-3.5 sm:px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer min-h-[36px] sm:min-h-0 touch-manipulation active:scale-95 ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <span>{tab.label}</span>
              <span className="ml-1.5 text-[10px] font-mono text-slate-400">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Daftar Pesanan */}
      {!isAuthenticated ? (
        <div className="p-12 bg-white rounded-xl border border-slate-200 text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#356BF3] flex items-center justify-center mx-auto">
            <User className="w-6 h-6 stroke-[1.5]" />
          </div>
          <div className="space-y-0.5">
            <h3 className="text-sm font-bold text-slate-800">Masuk untuk Melihat Riwayat Pesanan</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Silakan masuk dengan akun pembeli Anda untuk melacak status paket dan histori transaksi belanja ATK.
            </p>
          </div>
          <div>
            <Link
              to="/login?redirect=/orders"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#356BF3] hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors shadow-xs"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Masuk Sekarang</span>
            </Link>
          </div>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="p-12 bg-white rounded-xl border border-slate-200 text-center space-y-2">
          <Clock className="w-8 h-8 text-slate-300 mx-auto" />
          <h3 className="text-xs font-bold text-slate-800">Belum ada pesanan</h3>
          <p className="text-xs text-slate-400">
            Tidak ada riwayat transaksi pada status ini.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => (
            <div
              key={order.id}
              className="bg-white rounded-xl border border-slate-200 overflow-hidden"
            >
              {/* Card Header */}
              <div className="p-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50/60 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-slate-900">
                    #{order.orderNumber}
                  </span>
                  <span className="text-slate-300">&bull;</span>
                  <span className="text-slate-500 font-mono">
                    {order.createdAt ? `${order.createdAt} WIB` : '-'}
                  </span>
                </div>
                {getStatusBadge(order.status)}
              </div>

              {/* Visual Delivery Stepper Tracker (Psikologi Kepastian & Post-Purchase Reassurance) */}
              <div className="px-5 py-3.5 bg-slate-50/70 border-b border-slate-100">
                <div className="relative flex items-center justify-between max-w-md mx-auto">
                  {/* Progress Line Background */}
                  <div className="absolute top-3 left-4 right-4 h-0.5 bg-slate-200 -z-0" />
                  <div
                    className="absolute top-3 left-4 h-0.5 bg-emerald-500 transition-all duration-300 -z-0"
                    style={{
                      width:
                        order.status === 'completed'
                          ? 'calc(100% - 2rem)'
                          : order.status === 'shipped'
                          ? '66%'
                          : order.status === 'paid'
                          ? '33%'
                          : '0%',
                    }}
                  />

                  {/* Step 1: Terbayar */}
                  <div className="relative z-10 flex flex-col items-center">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-all ${
                        order.status === 'pending'
                          ? 'bg-amber-100 text-amber-700 border-2 border-amber-400 animate-pulse'
                          : 'bg-emerald-600 text-white shadow-2xs'
                      }`}
                    >
                      {order.status === 'pending' ? '1' : <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>
                    <span
                      className={`text-[10px] font-semibold mt-1 ${
                        order.status === 'pending' ? 'text-amber-700' : 'text-slate-800'
                      }`}
                    >
                      Terbayar
                    </span>
                  </div>

                  {/* Step 2: Dikemas */}
                  <div className="relative z-10 flex flex-col items-center">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-all ${
                        order.status === 'shipped' || order.status === 'completed'
                          ? 'bg-emerald-600 text-white shadow-2xs'
                          : order.status === 'paid'
                          ? 'bg-[#356BF3] text-white ring-4 ring-blue-100 shadow-2xs animate-pulse'
                          : 'bg-white border-2 border-slate-300 text-slate-400'
                      }`}
                    >
                      {order.status === 'shipped' || order.status === 'completed' ? (
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      ) : (
                        '2'
                      )}
                    </div>
                    <span
                      className={`text-[10px] font-semibold mt-1 ${
                        order.status === 'paid'
                          ? 'text-[#356BF3] font-bold'
                          : order.status === 'shipped' || order.status === 'completed'
                          ? 'text-slate-800'
                          : 'text-slate-400'
                      }`}
                    >
                      Dikemas
                    </span>
                  </div>

                  {/* Step 3: Dikirim */}
                  <div className="relative z-10 flex flex-col items-center">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-all ${
                        order.status === 'completed'
                          ? 'bg-emerald-600 text-white shadow-2xs'
                          : order.status === 'shipped'
                          ? 'bg-[#356BF3] text-white ring-4 ring-blue-100 shadow-2xs animate-pulse'
                          : 'bg-white border-2 border-slate-300 text-slate-400'
                      }`}
                    >
                      {order.status === 'completed' ? (
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      ) : (
                        '3'
                      )}
                    </div>
                    <span
                      className={`text-[10px] font-semibold mt-1 ${
                        order.status === 'shipped'
                          ? 'text-[#356BF3] font-bold'
                          : order.status === 'completed'
                          ? 'text-slate-800'
                          : 'text-slate-400'
                      }`}
                    >
                      Dikirim
                    </span>
                  </div>

                  {/* Step 4: Selesai */}
                  <div className="relative z-10 flex flex-col items-center">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-all ${
                        order.status === 'completed'
                          ? 'bg-emerald-600 text-white shadow-2xs'
                          : 'bg-white border-2 border-slate-300 text-slate-400'
                      }`}
                    >
                      {order.status === 'completed' ? (
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      ) : (
                        '4'
                      )}
                    </div>
                    <span
                      className={`text-[10px] font-semibold mt-1 ${
                        order.status === 'completed' ? 'text-emerald-700 font-bold' : 'text-slate-400'
                      }`}
                    >
                      Selesai
                    </span>
                  </div>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 space-y-3">
                {/* List Items */}
                <div className="divide-y divide-slate-100 text-xs">
                  {(order.items || []).map((item, idx) => (
                    <div
                      key={idx}
                      className="py-2 first:pt-0 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {item.image ? (
                          <div className="w-5 h-5 rounded overflow-hidden shrink-0 border border-slate-200">
                            <img src={getImageUrl(item.image)} alt={item.name} className="w-full h-full object-cover" />
                          </div>
                        ) : (
                          <Package className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        <span className="text-slate-800 truncate">
                          {item.name}
                        </span>
                        <span className="text-slate-400 font-mono text-[11px] shrink-0">
                          &times; {item.qty}
                        </span>
                      </div>
                      <span className="font-mono text-slate-900 shrink-0">
                        {formatRupiah(item.subtotal)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Kurir & Resi Bar */}
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-slate-600">
                    <Truck className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      {order.courier?.name || order.courier_name || 'Kurir Standar'} ({order.courier?.service || order.courier_service || 'Reguler'})
                    </span>
                  </div>

                  {order.trackingNumber ? (
                    <div className="flex items-center gap-1.5 font-mono text-slate-800">
                      <span className="text-[11px] text-slate-400">Resi:</span>
                      <span className="font-bold">{order.trackingNumber}</span>
                      <button
                        type="button"
                        onClick={() => handleCopyResi(order.trackingNumber)}
                        className="text-slate-400 hover:text-slate-800 p-1.5 sm:p-0.5 cursor-pointer touch-manipulation"
                        title="Salin Resi"
                      >
                        {copiedResi === order.trackingNumber ? (
                          <Check className="w-3.5 h-3.5 sm:w-3 sm:h-3 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                        )}
                      </button>
                    </div>
                  ) : (
                    <span className="text-[11px] text-slate-400 font-mono italic">
                      Resi belum diinput oleh toko
                    </span>
                  )}
                </div>

                {/* Footer: Total & Customer Closure Action */}
                <div className="border-t border-slate-100 pt-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs">
                  <span className="text-slate-500">
                    Ongkir: {formatRupiah(order.shippingCost)}
                  </span>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="text-slate-500 mr-2">Total Belanja:</span>
                      <span className="font-mono font-bold text-slate-900 text-sm">
                        {formatRupiah(order.totalAmount)}
                      </span>
                    </div>

                    {order.status === 'shipped' && (
                      <button
                        type="button"
                        onClick={() => setConfirmReceiveOrder(order)}
                        className="px-3.5 sm:px-3 py-2 sm:py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-bold transition-all shadow-xs cursor-pointer inline-flex items-center gap-1.5 min-h-[36px] sm:min-h-0 touch-manipulation"
                        title="Konfirmasi bahwa barang pesanan telah Anda terima"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Selesai / Terima</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Konfirmasi Penerimaan Paket */}
      <ConfirmModal
        isOpen={Boolean(confirmReceiveOrder)}
        onClose={() => setConfirmReceiveOrder(null)}
        onConfirm={handleExecuteConfirmReceived}
        isLoading={isConfirmingReceive}
        title="Konfirmasi Pesanan Diterima"
        message={`Apakah Anda yakin paket pesanan #${confirmReceiveOrder?.orderNumber} sudah sampai di alamat tujuan dan seluruh barang ATK telah diperiksa dalam kondisi baik? Setelah dikonfirmasi, transaksi ini akan berstatus selesai.`}
        confirmText="Ya, Pesanan Diterima"
        cancelText="Belum / Batal"
        confirmVariant="primary"
        type="success"
      />
    </div>
  );
}
