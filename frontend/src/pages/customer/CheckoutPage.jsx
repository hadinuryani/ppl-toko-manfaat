/**
 * =============================================================================
 * HALAMAN: CHECKOUT & PEMBAYARAN (CheckoutPage.jsx)
 * AKTOR: Pembeli (Customer)
 * TIKET BACKLOG:
 * - [PPL-03] Checkout & Integrasi API Ongkir Kurir
 * - [PPL-04] Integrasi API Pembayaran Online (Midtrans Sandbox)
 * =============================================================================
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CreditCard,
  QrCode,
  Building2,
  CheckCircle2,
  ArrowLeft,
  Copy,
  Check,
  Package,
  Loader2,
  X,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { formatRupiah } from '../../utils/formatters';
import { useToast } from '../../components/common';
import { shippingService, authService, orderService } from '../../service';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const {
    cartItems,
    cartSubtotal,
    totalWeight,
    addOrder,
  } = useCart();

  const loggedInUser = authService.getCurrentUser();

  // Form Penerima
  const [customer, setCustomer] = useState(() => ({
    name: loggedInUser?.name || 'Budi Santoso',
    phone: loggedInUser?.phone || '081234567890',
    address: 'Jl. Dharmawangsa No. 29, RT 02 / RW 05, Gubeng',
    city: 'Kota Surabaya',
    province: 'Jawa Timur',
    postalCode: '60286',
  }));

  const initialCities = [
    { name: 'Kota Surabaya', province: 'Jawa Timur', rateMultiplier: 1.0 },
    { name: 'Kab. Sidoarjo', province: 'Jawa Timur', rateMultiplier: 0.9 },
    { name: 'Kab. Gresik', province: 'Jawa Timur', rateMultiplier: 1.15 },
    { name: 'Kota Malang', province: 'Jawa Timur', rateMultiplier: 1.3 },
    { name: 'Kota Mojokerto', province: 'Jawa Timur', rateMultiplier: 1.15 },
    { name: 'Kota Pasuruan', province: 'Jawa Timur', rateMultiplier: 1.2 },
    { name: 'Kota Semarang', province: 'Jawa Tengah', rateMultiplier: 1.5 },
    { name: 'Kota Yogyakarta', province: 'DI Yogyakarta', rateMultiplier: 1.5 },
    { name: 'Kota Bandung', province: 'Jawa Barat', rateMultiplier: 1.7 },
    { name: 'Kota Jakarta Selatan', province: 'DKI Jakarta', rateMultiplier: 1.8 },
  ];

  const [cities, setCities] = useState(initialCities);
  const [apiCouriers, setApiCouriers] = useState(null);

  // Berat Pembulatan Kurir (Minimum 1 kg)
  const weightInKg = Math.max(1, Math.ceil(totalWeight / 1000));

  // Ambil daftar kota tujuan dari Backend API (PPL-03)
  useEffect(() => {
    let isMounted = true;
    shippingService
      .getCities()
      .then((data) => {
        if (isMounted && data && Array.isArray(data) && data.length > 0) {
          setCities(
            data.map((c) => ({
              name: c.city_name,
              province: c.province,
              postalCode: c.postal_code,
              rateMultiplier: c.rate_multiplier,
            }))
          );
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  // Hitung Tarif Ongkir Realtime dari Backend API Kurir (PPL-03)
  useEffect(() => {
    let isMounted = true;
    shippingService
      .calculateCost({
        destination_city: customer.city,
        weight: Math.max(1, totalWeight),
      })
      .then((res) => {
        if (isMounted && res && res.services && res.services.length > 0) {
          setApiCouriers(
            res.services.map((s) => ({
              id: s.id,
              courierName: s.courier_name,
              service: s.service,
              etd: s.etd,
              cost: s.cost,
            }))
          );
        }
      })
      .catch(() => {
        if (isMounted) setApiCouriers(null);
      });
    return () => {
      isMounted = false;
    };
  }, [customer.city, totalWeight]);

  // Layanan Kurir Default (Simulasi/Fallback)
  const defaultCourierOptions = [
    {
      id: 'jne-reg',
      courierName: 'JNE Express',
      service: 'REG (Reguler)',
      etd: '1-2 Hari',
      baseRate: 11000,
    },
    {
      id: 'jne-yes',
      courierName: 'JNE Express',
      service: 'YES (Yakin Esok Sampai)',
      etd: '1 Hari',
      baseRate: 19000,
    },
    {
      id: 'jnt-ez',
      courierName: 'J&T Express',
      service: 'EZ',
      etd: '1-2 Hari',
      baseRate: 12000,
    },
    {
      id: 'jnt-eco',
      courierName: 'J&T Express',
      service: 'ECO (Ekonomis)',
      etd: '2-3 Hari',
      baseRate: 9500,
    },
  ];

  const currentCity = cities.find((c) => c.name === customer.city) || cities[0];

  const courierList =
    apiCouriers ||
    defaultCourierOptions.map((c) => ({
      id: c.id,
      courierName: c.courierName,
      service: c.service,
      etd: c.etd,
      cost: Math.round(c.baseRate * weightInKg * (currentCity?.rateMultiplier || 1.0)),
    }));

  const [selectedCourierId, setSelectedCourierId] = useState('jne-reg');
  const selectedCourier =
    courierList.find((c) => c.id === selectedCourierId) || courierList[0];

  const shippingCost = selectedCourier ? selectedCourier.cost : 11000;
  const totalAmount = cartSubtotal + shippingCost;

  // Modal Midtrans Snap
  const [snapModalOpen, setSnapModalOpen] = useState(false);
  const [paymentTab, setPaymentTab] = useState('qris');
  const [selectedBank, setSelectedBank] = useState('BCA');
  const [isProcessing, setIsProcessing] = useState(false);
  const [copiedVA, setCopiedVA] = useState(false);

  const virtualAccounts = {
    BCA: '8801234899123456',
    Mandiri: '8910234899123456',
    BNI: '9880234899123456',
    BRI: '1280234899123456',
  };

  // Escape key & Scroll lock untuk Midtrans Snap Modal
  useEffect(() => {
    if (snapModalOpen) {
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e) => {
        if (e.key === 'Escape') setSnapModalOpen(false);
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = 'unset';
        window.removeEventListener('keydown', handleKeyDown);
      };
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [snapModalOpen]);

  const handleCopyVA = () => {
    navigator.clipboard.writeText(virtualAccounts[selectedBank]);
    setCopiedVA(true);
    setTimeout(() => setCopiedVA(false), 2000);
  };

  const handleSimulatePaymentSuccess = async () => {
    if (authService.isAdmin()) {
      toast.error('Akun Admin/Pemilik Toko tidak dapat melakukan pembelian barang.');
      return;
    }

    setIsProcessing(true);

    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const orderDate = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
    const paymentMethodLabel =
      paymentTab === 'qris'
        ? 'Midtrans QRIS (Sandbox)'
        : `Midtrans ${selectedBank} Virtual Account (Sandbox)`;

    const apiPayload = {
      customer_name: customer.name,
      customer_phone: customer.phone,
      customer_address: customer.address,
      destination_city: customer.city,
      destination_province: currentCity?.province || 'Jawa Timur',
      postal_code: customer.postalCode,
      courier_name: selectedCourier.courierName,
      courier_service: `${selectedCourier.service} (${selectedCourier.etd})`,
      shipping_cost: shippingCost,
      payment_method: paymentMethodLabel,
      items: cartItems.map((item) => ({
        product_id: item.id,
        qty: Number(item.qty) || 1,
      })),
    };

    try {
      // 1. Buat Pesanan di Database MySQL via API Go (PPL-04)
      const res = await orderService.createOrder(apiPayload);

      if (res && res.order) {
        // 2. Simulasikan Verifikasi Pembayaran Sukses dari Midtrans Sandbox
        await orderService.simulatePayment(res.order.id);

        const createdOrder = {
          id: res.order.id,
          orderNumber: res.order.order_number,
          createdAt: orderDate,
          customer: { ...customer },
          courier: {
            name: selectedCourier.courierName,
            service: `${selectedCourier.service} (${selectedCourier.etd})`,
            cost: shippingCost,
          },
          trackingNumber: '',
          status: 'paid',
          paymentMethod: paymentMethodLabel,
          paidAt: orderDate,
          shippedAt: null,
          totalWeight,
          items: cartItems.map((item) => ({
            id: item.id,
            name: item.name,
            image: item.image,
            qty: item.qty,
            price: item.effectivePrice,
            isWholesale: item.isWholesale,
            subtotal: item.subtotal,
          })),
          itemsSubtotal: cartSubtotal,
          shippingCost,
          totalAmount,
        };

        addOrder(createdOrder);
        setIsProcessing(false);
        setSnapModalOpen(false);
        toast.success(
          `Pembayaran ${paymentMethodLabel} berhasil! Pesanan #${res.order.order_number} sedang diproses.`,
          'Transaksi Berhasil'
        );
        navigate('/orders');
        return;
      }
    } catch (err) {
      console.warn('API Create Order gagal, menggunakan fallback pesanan lokal:', err.message);
    }

    // Fallback simpan lokal jika backend offline
    const randomOrderNum = Math.floor(1000 + Math.random() * 9000);
    const newOrder = {
      id: `ORD-${Date.now()}`,
      orderNumber: `TM-ORD-${randomOrderNum}`,
      createdAt: orderDate,
      customer: { ...customer },
      courier: {
        name: selectedCourier.courierName,
        service: `${selectedCourier.service} (${selectedCourier.etd})`,
        cost: shippingCost,
      },
      trackingNumber: '',
      status: 'paid',
      paymentMethod: paymentMethodLabel,
      paidAt: orderDate,
      shippedAt: null,
      totalWeight,
      items: cartItems.map((item) => ({
        id: item.id,
        name: item.name,
        image: item.image,
        qty: item.qty,
        price: item.effectivePrice,
        isWholesale: item.isWholesale,
        subtotal: item.subtotal,
      })),
      itemsSubtotal: cartSubtotal,
      shippingCost,
      totalAmount,
    };

    addOrder(newOrder);
    setIsProcessing(false);
    setSnapModalOpen(false);
    toast.success('Pembayaran simulasi berhasil diverifikasi.', 'Transaksi Sukses');
    navigate('/orders');
  };

  if (cartItems.length === 0) {
    return (
      <div className="py-16 text-center space-y-3">
        <Package className="w-8 h-8 text-slate-300 mx-auto" />
        <h2 className="text-sm font-bold text-slate-900">Keranjang Kosong</h2>
        <div>
          <Link to="/" className="text-xs font-semibold text-[#356BF3] hover:underline">
            Kembali ke Katalog
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Banner Peringatan jika login sebagai Admin */}
      {authService.isAdmin() && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <span className="font-bold block">Perhatian: Akun Admin Tidak Dapat Belanja</span>
            <span className="text-amber-800">
              Anda sedang login sebagai Admin / Pemilik Toko. Akun ini tidak dapat membuat pesanan pembelian.
            </span>
          </div>
          <Link
            to="/admin/dashboard"
            className="px-3 py-1.5 bg-amber-900 hover:bg-amber-800 text-white font-bold rounded-lg text-xs shrink-0"
          >
            Buka Dashboard Admin
          </Link>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
        <h1 className="text-base font-bold text-slate-900 tracking-tight">
          Checkout Pesanan
        </h1>
        <Link
          to="/cart"
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Keranjang</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Kolom Kiri: Alamat & Kurir */}
        <div className="lg:col-span-7 space-y-4">
          {/* 1. Alamat Pengiriman */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-2">
              Alamat Pengiriman
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-slate-600 block mb-1">Nama Penerima</label>
                <input
                  type="text"
                  value={customer.name}
                  onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-[#356BF3] outline-none"
                />
              </div>

              <div>
                <label className="text-slate-600 block mb-1">No. Telepon / WhatsApp</label>
                <input
                  type="text"
                  value={customer.phone}
                  onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-[#356BF3] outline-none font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-slate-600 block mb-1">Alamat Lengkap</label>
                <textarea
                  rows={2}
                  value={customer.address}
                  onChange={(e) => setCustomer({ ...customer, address: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-[#356BF3] outline-none resize-none"
                />
              </div>

              <div>
                <label className="text-slate-600 block mb-1">Kota Tujuan</label>
                <select
                  value={customer.city}
                  onChange={(e) => setCustomer({ ...customer, city: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-[#356BF3] outline-none cursor-pointer"
                >
                  {cities.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} ({c.province})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-slate-600 block mb-1">Kode Pos</label>
                <input
                  type="text"
                  value={customer.postalCode}
                  onChange={(e) => setCustomer({ ...customer, postalCode: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-[#356BF3] outline-none font-mono"
                />
              </div>
            </div>
          </div>

          {/* 2. Pilihan Kurir */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Pilihan Kurir
              </h2>
              <span className="text-[11px] text-slate-400 font-mono">
                Berat: {weightInKg} kg
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {courierList.map((courier) => {
                const cost = courier.cost;
                const isSelected = selectedCourierId === courier.id;

                return (
                  <div
                    key={courier.id}
                    onClick={() => setSelectedCourierId(courier.id)}
                    className={`p-3 rounded-lg border transition-colors cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'border-[#356BF3] bg-blue-50/50'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div>
                      <span className="font-semibold text-xs text-slate-900 block">
                        {courier.courierName}
                      </span>
                      <span className="text-[11px] text-slate-400 block">
                        {courier.service} &bull; {courier.etd}
                      </span>
                    </div>

                    <span className="font-mono text-xs font-bold text-slate-900">
                      {formatRupiah(cost)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Rincian Pembayaran */}
        <div className="lg:col-span-5">
          <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-2.5">
              Rincian Pembayaran
            </h2>

            {/* List Barang */}
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1 divide-y divide-slate-100 text-xs">
              {cartItems.map((item) => (
                <div key={item.id} className="pt-2 first:pt-0 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-slate-800 truncate block">
                      {item.name}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {item.qty} pcs &times; {formatRupiah(item.effectivePrice)}
                    </span>
                  </div>
                  <span className="font-mono font-medium text-slate-900 shrink-0">
                    {formatRupiah(item.subtotal)}
                  </span>
                </div>
              ))}
            </div>

            {/* Subtotal & Ongkir */}
            <div className="border-t border-slate-200 pt-3 space-y-2 text-xs text-slate-600">
              <div className="flex items-center justify-between">
                <span>Subtotal Produk</span>
                <span className="font-mono text-slate-900">{formatRupiah(cartSubtotal)}</span>
              </div>

              <div className="flex items-center justify-between">
                <span>Ongkir ({selectedCourier.courierName})</span>
                <span className="font-mono text-slate-900">{formatRupiah(shippingCost)}</span>
              </div>

              <div className="border-t border-slate-100 pt-2.5 flex items-center justify-between">
                <span className="font-bold text-slate-900">Total Tagihan</span>
                <span className="font-mono text-base font-black text-slate-900">
                  {formatRupiah(totalAmount)}
                </span>
              </div>
            </div>

            {authService.isAdmin() ? (
              <div className="space-y-2">
                <button
                  type="button"
                  disabled
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-slate-300 text-slate-500 text-xs font-bold cursor-not-allowed"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Admin Tidak Dapat Checkout</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (!customer.name.trim() || !customer.phone.trim() || !customer.address.trim()) {
                    toast.warning('Silakan lengkapi Nama, No. Telepon, dan Alamat pengiriman terlebih dahulu.');
                    return;
                  }
                  setSnapModalOpen(true);
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#356BF3] hover:bg-[#2563EB] active:scale-[0.99] text-white text-xs font-bold transition-all cursor-pointer shadow-xs"
              >
                <CreditCard className="w-4 h-4" />
                <span>Pilih Pembayaran</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Modal Pembayaran Midtrans Snap */}
      {snapModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
          onClick={() => setSnapModalOpen(false)}
        >
          {/* Backdrop */}
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity" />

          <div
            className="relative bg-white rounded-t-2xl sm:rounded-xl shadow-2xl border border-slate-200 w-full max-w-sm max-h-[92vh] sm:max-h-[88vh] overflow-hidden flex flex-col z-10 animate-in slide-in-from-bottom-4 sm:slide-in-from-bottom-2 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile Pull Indicator */}
            <div className="sm:hidden w-10 h-1 bg-slate-200 rounded-full mx-auto mt-2.5 mb-1 shrink-0" />

            {/* Header Modal */}
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70 shrink-0">
              <div>
                <h3 className="text-xs font-bold text-slate-900">Metode Pembayaran (Midtrans Sandbox)</h3>
                <span className="text-[10px] text-slate-400">Total Tagihan: {formatRupiah(totalAmount)}</span>
              </div>
              <button
                type="button"
                onClick={() => setSnapModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-200/50 cursor-pointer transition-colors"
                title="Tutup (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-4 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => setPaymentTab('qris')}
                  className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    paymentTab === 'qris'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>QRIS</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentTab('va')}
                  className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    paymentTab === 'va'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Virtual Account</span>
                </button>
              </div>

              {/* QRIS Tab */}
              {paymentTab === 'qris' && (
                <div className="text-center space-y-2 py-1">
                  <div className="w-36 h-36 bg-slate-50 border border-slate-200 rounded-xl mx-auto flex items-center justify-center p-2">
                    <QrCode className="w-28 h-28 text-slate-800 stroke-[1.2]" />
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Scan dengan GoPay, OVO, atau mobile banking.
                  </p>
                </div>
              )}

              {/* VA Tab */}
              {paymentTab === 'va' && (
                <div className="space-y-3 py-1">
                  <div className="grid grid-cols-4 gap-1">
                    {['BCA', 'Mandiri', 'BNI', 'BRI'].map((bank) => (
                      <button
                        key={bank}
                        type="button"
                        onClick={() => setSelectedBank(bank)}
                        className={`py-1 rounded text-xs font-semibold border transition-colors cursor-pointer ${
                          selectedBank === bank
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {bank}
                      </button>
                    ))}
                  </div>

                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1">
                    <span className="text-[10px] text-slate-400 font-semibold block">
                      Nomor VA {selectedBank}
                    </span>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sm font-bold text-slate-900">
                        {virtualAccounts[selectedBank]}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyVA}
                        className="text-slate-500 hover:text-slate-900 p-1 cursor-pointer"
                        title="Salin"
                      >
                        {copiedVA ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Action Button */}
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleSimulatePaymentSuccess}
                className="w-full flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Memproses...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Bayar Sekarang</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
