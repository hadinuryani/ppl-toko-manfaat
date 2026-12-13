/**
 * =============================================================================
 * HALAMAN: CHECKOUT & PEMBAYARAN (CheckoutPage.jsx)
 * AKTOR: Pembeli (Customer)
 * TIKET BACKLOG:
 * - [PPL-03] Checkout & Integrasi API Ongkir Kurir
 * - [PPL-04] Integrasi API Pembayaran Online (Midtrans Sandbox)
 * =============================================================================
 */

import { useState, useEffect, useRef } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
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
  Search,
  ChevronDown,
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
  const [isAuthenticated, setIsAuthenticated] = useState(() => authService.isAuthenticated());
  const [isAdmin, setIsAdmin] = useState(() => authService.isAdmin());

  useEffect(() => {
    const handleAuthChange = () => {
      setIsAuthenticated(authService.isAuthenticated());
      setIsAdmin(authService.isAdmin());
    };
    window.addEventListener('tm:auth-changed', handleAuthChange);
    return () => window.removeEventListener('tm:auth-changed', handleAuthChange);
  }, []);

  // Form Penerima (tanpa alamat dummy bawaan)
  const [customer, setCustomer] = useState(() => ({
    name: loggedInUser?.name || '',
    phone: loggedInUser?.phone || '',
    address: '',
    city: 'Kota Surabaya',
    province: 'Jawa Timur',
    postalCode: '60286',
  }));
  const [customerErrors, setCustomerErrors] = useState({});

  const handleCustomerChange = (field, value) => {
    setCustomer((prev) => ({ ...prev, [field]: value }));
    if (customerErrors[field]) {
      setCustomerErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  // Sinkron dengan master kota tujuan backend (PPL-03)
  const initialCities = [
    { name: 'Kab. Bojonegoro', province: 'Jawa Timur', postalCode: '62191', rateMultiplier: 0.85 },
    { name: 'Kota Surabaya', province: 'Jawa Timur', postalCode: '60286', rateMultiplier: 1.0 },
    { name: 'Kab. Sidoarjo', province: 'Jawa Timur', postalCode: '61254', rateMultiplier: 1.05 },
    { name: 'Kab. Gresik', province: 'Jawa Timur', postalCode: '61111', rateMultiplier: 1.0 },
    { name: 'Kota Malang', province: 'Jawa Timur', postalCode: '65111', rateMultiplier: 1.25 },
    { name: 'Kota Mojokerto', province: 'Jawa Timur', postalCode: '61311', rateMultiplier: 1.1 },
    { name: 'Kota Pasuruan', province: 'Jawa Timur', postalCode: '67111', rateMultiplier: 1.2 },
    { name: 'Kota Semarang', province: 'Jawa Tengah', postalCode: '50131', rateMultiplier: 1.4 },
    { name: 'Kota Yogyakarta', province: 'DI Yogyakarta', postalCode: '55121', rateMultiplier: 1.45 },
    { name: 'Kota Bandung', province: 'Jawa Barat', postalCode: '40111', rateMultiplier: 1.7 },
    { name: 'Kota Jakarta Selatan', province: 'DKI Jakarta', postalCode: '12110', rateMultiplier: 1.8 },
    { name: 'Kota Denpasar', province: 'Bali', postalCode: '80111', rateMultiplier: 1.9 },
  ];

  const [cities, setCities] = useState(initialCities);
  const [citySearch, setCitySearch] = useState('');
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false);
  const cityDropdownRef = useRef(null);
  const [apiCouriers, setApiCouriers] = useState(null);
  const shippingKey = `${customer.city}|${Math.max(1, totalWeight)}`;
  const [loadedShippingKey, setLoadedShippingKey] = useState(null);
  const isLoadingShipping = loadedShippingKey !== shippingKey;

  useEffect(() => {
    const handleOutside = (e) => {
      if (cityDropdownRef.current && !cityDropdownRef.current.contains(e.target)) {
        setCityDropdownOpen(false);
        setCitySearch('');
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const filteredCities = cities.filter((c) => {
    const q = citySearch.trim().toLowerCase();
    if (!q) return true;
    return c.name.toLowerCase().includes(q) || c.province.toLowerCase().includes(q);
  });

  const handleCitySelect = (cityName) => {
    const foundCity = cities.find((c) => c.name === cityName);
    setCityDropdownOpen(false);
    setCitySearch('');
    setCustomer((prev) => ({
      ...prev,
      city: cityName,
      province: foundCity?.province || prev.province,
      postalCode: foundCity?.postalCode || prev.postalCode,
    }));
    setCustomerErrors((prev) => {
      const next = { ...prev };
      delete next.city;
      if (foundCity?.postalCode) delete next.postalCode;
      return next;
    });
  };

  // Berat Pembulatan Kurir (Minimum 1 kg)
  const weightInKg = Math.max(1, Math.ceil(totalWeight / 1000));

  // Ambil daftar kota tujuan dari Backend API (PPL-03)
  useEffect(() => {
    if (!isAuthenticated) return;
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
  }, [isAuthenticated]);

  // Hitung Tarif Ongkir Realtime dari Backend API Kurir (PPL-03) dengan derived loading state
  useEffect(() => {
    if (!isAuthenticated) return;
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
        } else if (isMounted) {
          setApiCouriers(null);
        }
      })
      .catch(() => {
        if (isMounted) setApiCouriers(null);
      })
      .finally(() => {
        if (isMounted) setLoadedShippingKey(shippingKey);
      });

    return () => {
      isMounted = false;
    };
  }, [customer.city, totalWeight, shippingKey, isAuthenticated]);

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
      service: 'EZ (Reguler Standard)',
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
  const [qrImgError, setQrImgError] = useState(false);
  const [pendingSnap, setPendingSnap] = useState(null);

  const checkoutFingerprint = JSON.stringify({
    city: customer.city,
    courier: selectedCourier?.id || '',
    items: cartItems.map((i) => [i.id, Number(i.qty) || 1]),
  });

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
        if (e.key === 'Escape' && !isProcessing) setSnapModalOpen(false);
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = 'unset';
        window.removeEventListener('keydown', handleKeyDown);
      };
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [snapModalOpen, isProcessing]);

  const handleCopyVA = () => {
    navigator.clipboard.writeText(virtualAccounts[selectedBank]);
    setCopiedVA(true);
    setTimeout(() => setCopiedVA(false), 2000);
  };

  const openMidtransSnapPopup = (snapToken, orderId, orderNumber, createdOrderData) => {
    setSnapModalOpen(false);
    window.snap.pay(snapToken, {
      onSuccess: async () => {
        try {
          await orderService.simulatePayment(orderId);
        } catch (syncErr) {
          console.warn('Sinkronisasi status bayar lokal gagal:', syncErr?.message);
        }
        setPendingSnap(null);
        addOrder(createdOrderData);
        setIsProcessing(false);
        toast.success(
          `Pembayaran Midtrans berhasil! Pesanan #${orderNumber} sedang diproses.`,
          'Transaksi Berhasil'
        );
        navigate('/orders');
      },
      onPending: () => {
        setPendingSnap(null);
        addOrder({ ...createdOrderData, status: 'pending', paidAt: null });
        setIsProcessing(false);
        toast.info(
          `Pesanan #${orderNumber} menunggu penyelesaian pembayaran.`,
          'Menunggu Pembayaran'
        );
        navigate('/orders');
      },
      onError: () => {
        setIsProcessing(false);
        toast.error(
          'Pembayaran gagal diproses oleh Midtrans Sandbox. Silakan coba lagi.',
          'Pembayaran Gagal'
        );
      },
      onClose: () => {
        setIsProcessing(false);
        toast.warning('Popup Midtrans ditutup sebelum pembayaran diselesaikan.');
      },
    });
  };

  const handleSimulatePaymentSuccess = async () => {
    if (!authService.isAuthenticated()) {
      toast.error('Silakan masuk dengan akun Pembeli terlebih dahulu sebelum melakukan checkout.');
      setSnapModalOpen(false);
      navigate('/login?redirect=/checkout');
      return;
    }

    if (isAdmin) {
      toast.error('Akun Admin/Pemilik Toko tidak dapat melakukan pembelian barang.');
      return;
    }

    if (!selectedCourier) {
      toast.error('Pilihan kurir pengiriman belum tersedia. Silakan pilih ulang kota tujuan.');
      return;
    }

    setIsProcessing(true);

    // Jika sudah ada Snap Token pending untuk keranjang/kurir yang sama (setelah user menutup popup), buka ulang tanpa membuat order ganda
    if (
      pendingSnap &&
      pendingSnap.fingerprint === checkoutFingerprint &&
      typeof window.snap?.pay === 'function'
    ) {
      openMidtransSnapPopup(
        pendingSnap.snapToken,
        pendingSnap.orderId,
        pendingSnap.orderNumber,
        pendingSnap.createdOrder
      );
      return;
    }

    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const orderDate = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
    const paymentMethodLabel =
      paymentTab === 'qris'
        ? 'Midtrans QRIS (Sandbox)'
        : `Midtrans ${selectedBank} Virtual Account (Sandbox)`;

    const resolvedProvince = currentCity?.province || customer.province || 'Jawa Timur';
    const customerSnapshot = {
      ...customer,
      province: resolvedProvince,
    };

    const apiPayload = {
      customer_name: customerSnapshot.name,
      customer_phone: customerSnapshot.phone,
      customer_address: customerSnapshot.address,
      destination_city: customerSnapshot.city,
      destination_province: resolvedProvince,
      postal_code: customerSnapshot.postalCode,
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
        const createdOrder = {
          id: res.order.id,
          orderNumber: res.order.order_number,
          createdAt: orderDate,
          customer: customerSnapshot,
          courier: {
            name: selectedCourier.courierName,
            service: `${selectedCourier.service} (${selectedCourier.etd})`,
            cost: res.order.shipping_cost ?? shippingCost,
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
          shippingCost: res.order.shipping_cost ?? shippingCost,
          totalAmount: res.order.total_amount ?? totalAmount,
        };

        // 2. Jika backend menerbitkan Snap Token live dari Midtrans Sandbox, simpan cache & buka popup Midtrans Snap resmi (PPL-04)
        const isLiveSnapToken =
          typeof res.snap_token === 'string' &&
          res.snap_token.trim() !== '' &&
          !res.snap_token.startsWith('midtrans-snap-');

        if (isLiveSnapToken && typeof window.snap?.pay === 'function') {
          setPendingSnap({
            fingerprint: checkoutFingerprint,
            snapToken: res.snap_token,
            orderId: res.order.id,
            orderNumber: res.order.order_number,
            createdOrder,
          });
          openMidtransSnapPopup(res.snap_token, res.order.id, res.order.order_number, createdOrder);
          return;
        }

        // Fallback: Simulasikan Verifikasi Pembayaran Sukses dari Midtrans Sandbox lokal
        await orderService.simulatePayment(res.order.id);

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
      if (err?.status === 401) {
        authService.logout();
        setIsProcessing(false);
        setSnapModalOpen(false);
        toast.error(
          'Sesi login dibutuhkan untuk menyelesaikan checkout. Silakan masuk terlebih dahulu.',
          'Login Diperlukan'
        );
        navigate('/login?redirect=/checkout');
        return;
      }
      if (err?.status && err.status >= 400) {
        setIsProcessing(false);
        toast.error(err.message || 'Gagal memproses pesanan. Silakan periksa kembali data Anda.', 'Checkout Gagal');
        return;
      }
      console.warn('API Create Order gagal, menggunakan fallback pesanan lokal:', err.message);
    }

    // Fallback simpan lokal jika backend offline
    const randomOrderNum = Math.floor(1000 + Math.random() * 9000);
    const newOrder = {
      id: `ORD-${Date.now()}`,
      orderNumber: `TM-ORD-${randomOrderNum}`,
      createdAt: orderDate,
      customer: customerSnapshot,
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

  // Wajib login sebelum mengakses halaman Checkout
  if (!isAuthenticated) {
    return <Navigate to="/login?redirect=/checkout" replace />;
  }

  if (isAdmin) {
    return (
      <div className="py-16 text-center space-y-4 max-w-sm mx-auto">
        <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200 shadow-2xs">
          <Package className="w-8 h-8 stroke-[1.5]" />
        </div>
        <div className="space-y-1">
          <h2 className="text-base font-bold text-slate-900">Akses Checkout Dibatasi</h2>
          <p className="text-xs text-slate-500">
            Akun Admin/Pemilik Toko tidak dapat melakukan pembelian barang. Silakan masuk sebagai akun Pembeli.
          </p>
        </div>
        <div className="pt-1">
          <Link
            to="/admin/dashboard"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-xs"
          >
            Kembali ke Dashboard Admin
          </Link>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="py-16 text-center space-y-4 max-w-sm mx-auto">
        <div className="w-16 h-16 rounded-2xl bg-blue-50 text-[#356BF3] flex items-center justify-center mx-auto border border-blue-100 shadow-2xs">
          <Package className="w-8 h-8 stroke-[1.5]" />
        </div>
        <div className="space-y-1">
          <h2 className="text-base font-bold text-slate-900">Keranjang Belanja Kosong</h2>
          <p className="text-xs text-slate-500">
            Anda belum memilih produk ATK apapun untuk diproses ke pembayaran.
          </p>
        </div>
        <div className="pt-1">
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#356BF3] hover:bg-[#2563EB] text-white text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95 touch-manipulation"
          >
            <span>Mulai Belanja di Katalog</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Banner Peringatan jika login sebagai Admin */}
      {isAdmin && (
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
        <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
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
                <label className="text-slate-700 font-semibold block mb-1">
                  Nama Penerima <span className="text-rose-500 font-bold">*</span>
                </label>
                <input
                  type="text"
                  value={customer.name}
                  onChange={(e) => handleCustomerChange('name', e.target.value)}
                  placeholder="Nama lengkap penerima"
                  className={`w-full rounded-lg px-3 py-2 text-slate-900 text-xs transition-all outline-none ${
                    customerErrors.name
                      ? 'border border-rose-500 bg-rose-50/30 text-rose-900 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20'
                      : 'border border-slate-300 bg-white hover:border-slate-400 focus:border-[#356BF3] focus:ring-2 focus:ring-[#356BF3]/15'
                  }`}
                />
                {customerErrors.name && (
                  <p className="mt-1 text-[11px] text-rose-600 font-medium flex items-center gap-1 animate-in fade-in">
                    <span>&bull;</span>
                    <span>{customerErrors.name}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">
                  No. Telepon / WhatsApp <span className="text-rose-500 font-bold">*</span>
                </label>
                <input
                  type="text"
                  value={customer.phone}
                  onChange={(e) => handleCustomerChange('phone', e.target.value)}
                  placeholder="081234567890"
                  className={`w-full rounded-lg px-3 py-2 text-slate-900 text-xs transition-all outline-none font-mono ${
                    customerErrors.phone
                      ? 'border border-rose-500 bg-rose-50/30 text-rose-900 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20'
                      : 'border border-slate-300 bg-white hover:border-slate-400 focus:border-[#356BF3] focus:ring-2 focus:ring-[#356BF3]/15'
                  }`}
                />
                {customerErrors.phone && (
                  <p className="mt-1 text-[11px] text-rose-600 font-medium flex items-center gap-1 animate-in fade-in">
                    <span>&bull;</span>
                    <span>{customerErrors.phone}</span>
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="text-slate-700 font-semibold block mb-1">
                  Alamat Lengkap <span className="text-rose-500 font-bold">*</span>
                </label>
                <textarea
                  rows={2}
                  value={customer.address}
                  onChange={(e) => handleCustomerChange('address', e.target.value)}
                  placeholder="Nama jalan, nomor rumah, RT/RW, kelurahan, kecamatan"
                  className={`w-full rounded-lg px-3 py-2 text-slate-900 text-xs transition-all outline-none resize-none ${
                    customerErrors.address
                      ? 'border border-rose-500 bg-rose-50/30 text-rose-900 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20'
                      : 'border border-slate-300 bg-white hover:border-slate-400 focus:border-[#356BF3] focus:ring-2 focus:ring-[#356BF3]/15'
                  }`}
                />
                {customerErrors.address && (
                  <p className="mt-1 text-[11px] text-rose-600 font-medium flex items-center gap-1 animate-in fade-in">
                    <span>&bull;</span>
                    <span>{customerErrors.address}</span>
                  </p>
                )}
              </div>

              <div ref={cityDropdownRef} className="relative">
                <label className="text-slate-700 font-semibold block mb-1">
                  Kota Tujuan <span className="text-rose-500 font-bold">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    role="combobox"
                    aria-expanded={cityDropdownOpen}
                    aria-label="Kota Tujuan"
                    value={
                      cityDropdownOpen
                        ? citySearch
                        : currentCity
                        ? `${currentCity.name} (${currentCity.province})`
                        : customer.city
                    }
                    onFocus={() => {
                      setCityDropdownOpen(true);
                      setCitySearch('');
                    }}
                    onChange={(e) => {
                      setCityDropdownOpen(true);
                      setCitySearch(e.target.value);
                    }}
                    placeholder="Ketik nama kota atau provinsi..."
                    className="w-full bg-white border border-slate-300 hover:border-slate-400 focus:border-[#356BF3] focus:ring-2 focus:ring-[#356BF3]/15 rounded-lg pl-8 pr-8 py-2 text-slate-900 outline-none transition-colors text-xs"
                  />
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => {
                      setCityDropdownOpen((o) => !o);
                      setCitySearch('');
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer"
                    aria-label="Toggle daftar kota"
                  >
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${cityDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>
                </div>

                {cityDropdownOpen && (
                  <ul
                    role="listbox"
                    className="absolute z-30 mt-1 w-full max-h-52 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-lg py-1 text-xs"
                  >
                    {filteredCities.length === 0 ? (
                      <li className="px-3 py-2 text-slate-400 italic">
                        Kota tidak ditemukan dalam jangkauan kurir.
                      </li>
                    ) : (
                      filteredCities.map((c) => {
                        const selected = c.name === customer.city;
                        return (
                          <li key={c.name}>
                            <button
                              type="button"
                              onClick={() => handleCitySelect(c.name)}
                              className={`w-full text-left px-3 py-2 flex items-center justify-between hover:bg-blue-50/70 transition-colors cursor-pointer ${
                                selected ? 'bg-blue-50 font-semibold text-[#356BF3]' : 'text-slate-800'
                              }`}
                            >
                              <span>
                                {c.name}{' '}
                                <span className="text-slate-400 font-normal">({c.province})</span>
                              </span>
                              {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                            </button>
                          </li>
                        );
                      })
                    )}
                  </ul>
                )}
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">
                  Kode Pos <span className="text-rose-500 font-bold">*</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={5}
                  value={customer.postalCode}
                  onChange={(e) => handleCustomerChange('postalCode', e.target.value)}
                  placeholder="Contoh: 60286"
                  className={`w-full rounded-lg px-3 py-2 text-slate-900 text-xs transition-all outline-none font-mono ${
                    customerErrors.postalCode
                      ? 'border border-rose-500 bg-rose-50/30 text-rose-900 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20'
                      : 'border border-slate-300 bg-white hover:border-slate-400 focus:border-[#356BF3] focus:ring-2 focus:ring-[#356BF3]/15'
                  }`}
                />
                {customerErrors.postalCode && (
                  <p className="mt-1 text-[11px] text-rose-600 font-medium flex items-center gap-1 animate-in fade-in">
                    <span>&bull;</span>
                    <span>{customerErrors.postalCode}</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* 2. Pilihan Kurir */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Pilihan Kurir
                </h2>
                {isLoadingShipping && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#356BF3] font-medium">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    <span>Menghitung ongkir...</span>
                  </span>
                )}
              </div>
              <span className="text-[11px] text-slate-400 font-mono">
                Berat: {weightInKg} kg
              </span>
            </div>

            {isLoadingShipping ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 animate-pulse flex items-center justify-between"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="h-3 bg-slate-200 rounded w-1/2" />
                      <div className="h-2.5 bg-slate-200 rounded w-2/3" />
                    </div>
                    <div className="h-3.5 bg-slate-200 rounded w-16 ml-3" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {courierList.map((courier) => {
                  const cost = courier.cost;
                  const isSelected = selectedCourier?.id === courier.id;

                  return (
                    <div
                      key={courier.id}
                      onClick={() => setSelectedCourierId(courier.id)}
                      className={`p-3 rounded-xl border-2 transition-all cursor-pointer flex items-center justify-between touch-manipulation active:scale-[0.99] ${
                        isSelected
                          ? 'border-[#356BF3] bg-blue-50/60 shadow-2xs'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {/* Radio Circle Indicator */}
                        <div
                          className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                            isSelected
                              ? 'bg-[#356BF3] text-white'
                              : 'border border-slate-300 bg-white'
                          }`}
                        >
                          {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                        </div>

                        <div className="min-w-0">
                          <span className="font-semibold text-xs text-slate-900 block truncate">
                            {courier.courierName}
                          </span>
                          <span className="text-[11px] text-slate-400 block truncate">
                            {courier.service} &bull; {courier.etd}
                          </span>
                        </div>
                      </div>

                      <span className="font-mono text-xs font-bold text-slate-900 shrink-0 ml-2">
                        {formatRupiah(cost)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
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
                <span>Ongkir ({selectedCourier?.courierName || 'Kurir'})</span>
                <span className="font-mono text-slate-900">
                  {isLoadingShipping ? 'Menghitung...' : formatRupiah(shippingCost)}
                </span>
              </div>

              <div className="border-t border-slate-100 pt-2.5 flex items-center justify-between">
                <span className="font-bold text-slate-900">Total Tagihan</span>
                <span className="font-mono text-base font-black text-slate-900">
                  {isLoadingShipping ? 'Menghitung...' : formatRupiah(totalAmount)}
                </span>
              </div>
            </div>

            {isAdmin ? (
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
                disabled={isLoadingShipping || !selectedCourier}
                onClick={() => {
                  const errors = {};
                  if (!customer.name.trim()) errors.name = 'Nama penerima wajib diisi.';
                  if (!customer.phone.trim()) {
                    errors.phone = 'Nomor WhatsApp / telepon wajib diisi.';
                  } else if (!/^[0-9+\-\s]{8,16}$/.test(customer.phone.trim())) {
                    errors.phone = 'Format nomor telepon minimal 8 digit.';
                  }
                  if (!customer.address.trim()) errors.address = 'Alamat jalan & nomor rumah wajib diisi.';
                  if (!customer.postalCode.trim()) {
                    errors.postalCode = 'Kode pos wajib diisi.';
                  } else if (!/^\d{5}$/.test(customer.postalCode.trim())) {
                    errors.postalCode = 'Kode pos harus terdiri dari 5 digit angka.';
                  }

                  if (Object.keys(errors).length > 0) {
                    setCustomerErrors(errors);
                    toast.error('Mohon lengkapi data penerima yang ditandai merah.', 'Alamat Belum Lengkap');
                    return;
                  }

                  setCustomerErrors({});
                  setSnapModalOpen(true);
                }}
                className="w-full flex items-center justify-center gap-2 py-3 sm:py-2.5 px-4 rounded-xl sm:rounded-lg bg-[#356BF3] hover:bg-[#2563EB] active:scale-[0.99] text-white text-sm sm:text-xs font-bold transition-all cursor-pointer shadow-xs min-h-[44px] sm:min-h-0 touch-manipulation disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isLoadingShipping ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Menghitung Ongkir...</span>
                  </>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4" />
                    <span>Pilih Pembayaran</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Modal Pembayaran Midtrans Snap */}
      {snapModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto cursor-pointer"
          onClick={() => !isProcessing && setSnapModalOpen(false)}
        >
          {/* Backdrop */}
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity pointer-events-none" />

          <div
            className="relative bg-white rounded-t-2xl sm:rounded-xl shadow-2xl border border-slate-200 w-full max-w-sm max-h-[92vh] sm:max-h-[88vh] overflow-hidden flex flex-col z-10 animate-in slide-in-from-bottom-4 sm:slide-in-from-bottom-2 duration-200 cursor-default"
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
                disabled={isProcessing}
                onClick={() => !isProcessing && setSnapModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-200/50 cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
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
                  <div className="w-36 h-36 bg-slate-50 border border-slate-200 rounded-xl mx-auto flex items-center justify-center p-2 overflow-hidden">
                    {!qrImgError ? (
                      <img
                        src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=00020101021226680016ID.CO.TOKOMANFAAT.WWW0118936009980000000001021500000000000000005204541153033605802ID5912TOKO%20MANFAAT6010BOJONEGORO6304D1A4"
                        alt="QRIS Toko Manfaat"
                        onError={() => setQrImgError(true)}
                        className="w-32 h-32 object-contain"
                      />
                    ) : (
                      <QrCode className="w-28 h-28 text-slate-800 stroke-[1.2]" />
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Scan dengan GoPay, OVO, atau mobile banking, atau lanjutkan ke popup Midtrans Sandbox.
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
                className="w-full flex items-center justify-center gap-1.5 py-3 sm:py-2.5 px-4 rounded-xl sm:rounded-lg bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white text-sm sm:text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 min-h-[44px] sm:min-h-0 touch-manipulation"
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
