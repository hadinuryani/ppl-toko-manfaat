/**
 * =============================================================================
 * HALAMAN: DASHBOARD PENJUALAN & OMZET TOKO (DashboardPage.jsx)
 * AKTOR: Pemilik Toko (Admin / Owner Toko Manfaat)
 * TIKET BACKLOG: [PPL-10] Ringkasan Penjualan & Dashboard Omzet Toko
 * TEMA: Modern Royal Navy & Cerulean Theme (Sesuai Mockup Desain)
 * =============================================================================
 */

import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  CreditCard,
  PackageCheck,
  AlertTriangle,
  ChevronRight,
  Truck,
  Boxes,
  Hexagon,
  Zap,
  CheckSquare,
  Trophy,
  Info,
  ArrowUp,
  BookOpen,
  FileSpreadsheet,
  PenTool,
  Edit3,
  Layers,
  RefreshCw,
} from 'lucide-react';
import { formatRupiah } from '../../utils/formatters';
import { dashboardService } from '../../service/dashboardService';

export default function DashboardPage() {
  const [period, setPeriod] = useState('7_days');
  const [refreshTick, setRefreshTick] = useState(0);
  const [loadedKey, setLoadedKey] = useState('');
  const requestKey = `${period}::${refreshTick}`;
  const loading = loadedKey !== requestKey;

  // Metrik Penjualan Toko Manfaat (Nilai murni dari database/API)
  const [metrics, setMetrics] = useState({
    totalRevenue: 0,
    weeklyRevenue: 0,
    revenueGrowth: '0%',
    totalOrders: 0,
    ordersGrowth: '0%',
    averageOrderValue: 0,
    criticalRestockCount: 0,
    weeklyTarget: 0,
    targetPercentage: 0,
    pendingShipmentCount: 0,
  });

  // Data Penjualan Harian dari database
  const [salesChartData, setSalesChartData] = useState([]);

  // Top 5 Produk Terlaris dari database
  const [topProducts, setTopProducts] = useState([]);

  // Pesanan Terbaru dari database
  const [recentOrders, setRecentOrders] = useState([]);

  const loadDashboardData = useCallback(async () => {
    try {
      const res = await dashboardService.getOverview(period);
      if (res) {
        if (res.metrics) {
          setMetrics((prev) => ({ ...prev, ...res.metrics }));
        }
        if (Array.isArray(res.salesChart)) {
          setSalesChartData(res.salesChart);
        }
        if (Array.isArray(res.topProducts)) {
          const iconList = [
            { icon: BookOpen, iconBg: 'bg-amber-100 text-amber-700' },
            { icon: FileSpreadsheet, iconBg: 'bg-blue-100 text-blue-700' },
            { icon: PenTool, iconBg: 'bg-emerald-100 text-emerald-700' },
            { icon: Edit3, iconBg: 'bg-purple-100 text-purple-700' },
            { icon: Layers, iconBg: 'bg-orange-100 text-orange-700' },
          ];
          const mapped = res.topProducts.map((p, idx) => ({
            ...p,
            icon: iconList[idx % iconList.length].icon,
            iconBg: iconList[idx % iconList.length].iconBg,
          }));
          setTopProducts(mapped);
        }
        if (Array.isArray(res.recentOrders)) {
          setRecentOrders(res.recentOrders.slice(0, 3));
        }
      }
    } catch (err) {
      console.warn('Backend dashboard offline, menghitung metrik dari data pesanan lokal:', err.message);
      try {
        const saved = localStorage.getItem('tm_customer_orders');
        if (saved) {
          const list = JSON.parse(saved);
          if (Array.isArray(list) && list.length > 0) {
            const paidList = list.filter((o) => o.status === 'paid' || o.status === 'shipped' || o.status === 'completed');
            const totalRev = paidList.reduce((sum, o) => sum + (Number(o.totalAmount ?? o.total_amount) || 0), 0);
            const totalOrd = paidList.length;
            const avgVal = totalOrd > 0 ? Math.round(totalRev / totalOrd) : 0;
            const pendingShip = list.filter((o) => o.status === 'paid').length;
            setMetrics((prev) => ({
              ...prev,
              totalRevenue: totalRev,
              totalOrders: totalOrd,
              averageOrderValue: avgVal,
              pendingShipmentCount: pendingShip,
            }));
            setRecentOrders(list.slice(0, 3));
          }
        }
      } catch (storageErr) {
        console.warn('Gagal membaca storage:', storageErr);
      }
    } finally {
      setLoadedKey(requestKey);
    }
  }, [period, requestKey]);

  const fetchDashboardData = () => setRefreshTick((t) => t + 1);

  useEffect(() => {
    let active = true;
    const run = async () => {
      if (active) await loadDashboardData();
    };
    run();
    const handleOrdersUpdated = () => setRefreshTick((t) => t + 1);
    window.addEventListener('tm:orders-updated', handleOrdersUpdated);
    return () => {
      active = false;
      window.removeEventListener('tm:orders-updated', handleOrdersUpdated);
    };
  }, [loadDashboardData]);

  const periodRevenue = salesChartData.reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
  const weeklyRevenueValue =
    typeof metrics.weeklyRevenue === 'number' && metrics.weeklyRevenue > 0
      ? metrics.weeklyRevenue
      : period === '7_days'
      ? periodRevenue
      : metrics.weeklyRevenue || 0;

  const targetPercentage = metrics.weeklyTarget > 0
    ? Math.min(100, Math.round((weeklyRevenueValue / metrics.weeklyTarget) * 100))
    : metrics.targetPercentage || 0;

  const maxAmount = salesChartData.length > 0
    ? Math.max(...salesChartData.map((d) => d.amount || 0), 100000)
    : 100000;

  const formatShortRupiah = (val) => {
    if (!val || val <= 0) return '0';
    if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1).replace('.0', '')} jt`;
    if (val >= 1_000) return `${Math.round(val / 1_000)} rb`;
    return String(val);
  };

  return (
    <div className="space-y-6">
      {/* =========================================================================
          1. 4 SUMMARY KPI CARDS (Pastel Tinted + Themed Icon + Bottom Right Wave)
         ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: TOTAL OMZET (Pastel Sky Blue) */}
        <div className="bg-[#F2FAFD] p-5 rounded-2xl border border-[#DBEAFE] shadow-2xs relative overflow-hidden flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#DBEAFE] text-[#2563EB] flex items-center justify-center shrink-0">
                <CreditCard className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Total Omzet
              </span>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-black text-slate-900 tracking-tight font-mono block">
                {formatRupiah(metrics.totalRevenue)}
              </span>
              <div className="flex items-center gap-1.5 mt-1.5">
                <span className="inline-flex items-center text-xs font-bold text-[#10B981] font-mono">
                  <ArrowUp className="w-3.5 h-3.5 mr-0.5" />
                  {metrics.revenueGrowth}
                </span>
                <span className="text-[11px] text-slate-400 font-medium">vs bulan lalu</span>
              </div>
            </div>
          </div>
          {/* Subtle Decorative Wave */}
          <svg
            viewBox="0 0 100 40"
            preserveAspectRatio="none"
            className="absolute bottom-0 right-0 w-24 h-10 pointer-events-none text-[#93C5FD]/35"
          >
            <path d="M0,25 C30,35 60,10 100,20 L100,40 L0,40 Z" fill="currentColor" />
          </svg>
        </div>

        {/* Card 2: PESANAN LUNAS (Pastel Mint Green) */}
        <div className="bg-[#F2FCFB] p-5 rounded-2xl border border-[#DCFCE7] shadow-2xs relative overflow-hidden flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center shrink-0">
                <PackageCheck className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Pesanan Lunas
              </span>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-black text-slate-900 tracking-tight font-mono block">
                {metrics.totalOrders} Transaksi
              </span>
              <div className="flex items-center gap-1.5 mt-1.5">
                <span className="inline-flex items-center text-xs font-bold text-[#10B981] font-mono">
                  <ArrowUp className="w-3.5 h-3.5 mr-0.5" />
                  {metrics.ordersGrowth}
                </span>
                <span className="text-[11px] text-slate-400 font-medium">transaksi selesai</span>
              </div>
            </div>
          </div>
          {/* Subtle Decorative Wave */}
          <svg
            viewBox="0 0 100 40"
            preserveAspectRatio="none"
            className="absolute bottom-0 right-0 w-24 h-10 pointer-events-none text-[#86EFAC]/35"
          >
            <path d="M0,25 C30,15 60,35 100,20 L100,40 L0,40 Z" fill="currentColor" />
          </svg>
        </div>

        {/* Card 3: RATA-RATA BELANJA (Pastel Lavender Purple) */}
        <div className="bg-[#F7F6FC] p-5 rounded-2xl border border-[#F3E8FF] shadow-2xs relative overflow-hidden flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#F3E8FF] text-[#9333EA] flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Rata-Rata Belanja
              </span>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-black text-slate-900 tracking-tight font-mono block">
                {formatRupiah(metrics.averageOrderValue)}
              </span>
              <span className="text-[11px] text-slate-400 font-medium mt-1.5 block">
                per transaksi keranjang
              </span>
            </div>
          </div>
          {/* Subtle Decorative Wave */}
          <svg
            viewBox="0 0 100 40"
            preserveAspectRatio="none"
            className="absolute bottom-0 right-0 w-24 h-10 pointer-events-none text-[#D8B4FE]/35"
          >
            <path d="M0,20 C30,35 60,15 100,25 L100,40 L0,40 Z" fill="currentColor" />
          </svg>
        </div>

        {/* Card 4: RESTOCK KRITIS (Pastel Warm Peach) */}
        <div className="bg-[#FFF6F2] p-5 rounded-2xl border border-[#FED7AA] shadow-2xs relative overflow-hidden flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#FFEDD5] text-[#EA580C] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Restock Kritis
              </span>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-black text-slate-900 tracking-tight font-mono block">
                {metrics.criticalRestockCount} Produk ATK
              </span>
              <Link
                to="/admin/restock"
                className="text-xs font-semibold text-[#EA580C] hover:text-[#C2410C] inline-flex items-center gap-1 mt-1.5 group"
              >
                <span>Periksa Rekomendasi SMA</span>
                <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
          {/* Subtle Decorative Wave */}
          <svg
            viewBox="0 0 100 40"
            preserveAspectRatio="none"
            className="absolute bottom-0 right-0 w-24 h-10 pointer-events-none text-[#FDBA74]/35"
          >
            <path d="M0,30 C30,15 70,35 100,20 L100,40 L0,40 Z" fill="currentColor" />
          </svg>
        </div>
      </div>

      {/* =========================================================================
          2. MAIN GRID: GRAFIK PENJUALAN (8 Kolom) & STATUS OPERASIONAL (4 Kolom)
         ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Kolom Kiri (8 Kolom): Tren Pendapatan Harian */}
        <div className="lg:col-span-8 bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex flex-col justify-between">
          {/* Header Card Grafik */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4 mb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-[#EBF2FF] text-[#356BF3] flex items-center justify-center shrink-0">
                <Hexagon className="w-4 h-4 fill-[#356BF3]/15" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 leading-tight">
                  {period === '7_days' ? 'Tren Pendapatan 7 Hari' : 'Tren Pendapatan 30 Hari'}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {period === '7_days' ? 'Total 7 hari terakhir: ' : 'Total 30 hari terakhir: '}
                  <strong className="text-slate-700 font-mono font-bold">{formatRupiah(periodRevenue)}</strong>
                </p>
              </div>
            </div>

            {/* Segmented Filter Periode: 7 Hari vs 30 Hari & Refresh */}
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={fetchDashboardData}
                disabled={loading}
                className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg border border-slate-200 transition-colors cursor-pointer"
                title="Muat ulang analitik omzet"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
              <div className="flex items-center bg-slate-100/90 p-1 rounded-xl text-xs">
                <button
                  type="button"
                  onClick={() => setPeriod('7_days')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    period === '7_days'
                      ? 'bg-[#356BF3] text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  7 Hari
                </button>
                <button
                  type="button"
                  onClick={() => setPeriod('30_days')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    period === '30_days'
                      ? 'bg-[#356BF3] text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  30 Hari
                </button>
              </div>
            </div>
          </div>

          {/* Canvas Chart Area dengan Y-Axis & Batang Royal Blue */}
          <div className="relative pt-6">
            {/* Garis Horizontal Latar Belakang (Gridlines) */}
            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none pb-7 pl-14">
              <div className="border-b border-dashed border-slate-100 w-full" />
              <div className="border-b border-dashed border-slate-100 w-full" />
              <div className="border-b border-dashed border-slate-100 w-full" />
              <div className="border-b border-slate-200/80 w-full" />
            </div>

            <div className="flex items-end">
              {/* Label Y-Axis Dinamis Terkalibrasi */}
              <div className="w-14 shrink-0 h-48 flex flex-col justify-between text-[11px] font-mono text-slate-400 text-right pr-3.5 pb-7 pointer-events-none select-none">
                <span>{formatShortRupiah(maxAmount)}</span>
                <span>{formatShortRupiah(maxAmount * 0.66)}</span>
                <span>{formatShortRupiah(maxAmount * 0.33)}</span>
                <span>0</span>
              </div>

              {/* Bar Chart Container */}
              {salesChartData.length === 0 ? (
                <div className="flex-1 h-48 flex items-center justify-center text-xs text-slate-400 font-medium">
                  Belum ada data transaksi penjualan pada periode ini.
                </div>
              ) : (
                <div className="flex-1 h-48 flex items-end justify-center gap-3 sm:gap-6 z-10 px-2 max-w-2xl mx-auto">
                  {salesChartData.map((item, idx) => {
                    const heightPercent = maxAmount > 0
                      ? item.amount > 0
                        ? Math.max(12, Math.round((item.amount / maxAmount) * 100))
                        : 4
                      : 4;
                    return (
                      <div
                        key={idx}
                        className="flex flex-col items-center justify-end h-full group flex-1 max-w-[48px]"
                      >
                        {/* Nilai di Atas Bar Sesuai Mockup */}
                        <span className="text-[11px] font-semibold text-slate-700 font-mono mb-1.5 select-none transition-transform group-hover:scale-110">
                          {item.label}
                        </span>

                        {/* Batang Bar - Royal Blue dengan Rounded Tops */}
                        <div
                          className="w-full rounded-t-xl transition-all duration-200 cursor-pointer bg-[#3B82F6] hover:bg-[#2563EB] shadow-2xs"
                          style={{ height: `${heightPercent}%` }}
                          title={`${item.day}: ${formatRupiah(item.amount)} (${item.orders} transaksi)`}
                        />

                        {/* Label Hari */}
                        <span className="text-xs font-medium text-slate-600 mt-2 select-none">
                          {item.day}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Kolom Kanan (4 Kolom): Status Operasional */}
        <div className="lg:col-span-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex flex-col justify-between space-y-5">
          <div>
            {/* Header Status Operasional */}
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Zap className="w-5 h-5 text-[#356BF3] fill-[#356BF3]/15" />
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                Status Operasional
              </h2>
            </div>

            <div className="divide-y divide-slate-100 text-xs">
              {/* Target Penjualan Pekan Ini */}
              <div className="py-4 space-y-2">
                <div className="flex items-center justify-between text-slate-600">
                  <span className="font-semibold text-slate-800">Target Omzet Pekan Ini</span>
                  <span className="font-mono font-bold text-slate-800">{targetPercentage}%</span>
                </div>
                {/* Gradient Progress Bar: Emerald to Cerulean Blue */}
                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500 bg-gradient-to-r from-[#27D5A4] to-[#3B82F6]"
                    style={{ width: `${targetPercentage}%` }}
                  />
                </div>
                <span className="text-[11px] text-slate-400 font-mono block">
                  {formatRupiah(weeklyRevenueValue)} dari target {formatRupiah(metrics.weeklyTarget)}
                </span>
              </div>

              {/* Status Pesanan Perlu Dikirim (Siap Kirim) */}
              <div className="py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center shrink-0">
                    <Truck className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-slate-800 text-xs block">Siap Kirim</span>
                    <span className="text-[11px] text-slate-400 block">Menunggu input nomor resi</span>
                  </div>
                </div>
                <Link to="/admin/orders">
                  <span className="text-xs font-bold font-mono bg-[#DCFCE7] text-[#16A34A] border border-[#BBF7D0] px-3 py-1 rounded-full hover:bg-[#BBF7D0] transition-colors inline-flex items-center gap-1">
                    {metrics.pendingShipmentCount ?? 3} Order &rarr;
                  </span>
                </Link>
              </div>

              {/* Status Stok Kritis (SMA) */}
              <div className="py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#F3E8FF] text-[#9333EA] flex items-center justify-center shrink-0">
                    <Boxes className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-slate-800 text-xs block">Stok Kritis (SMA)</span>
                    <span className="text-[11px] text-slate-400 block">Perlu order ke supplier</span>
                  </div>
                </div>
                <Link to="/admin/restock">
                  <span className="text-xs font-bold font-mono bg-[#F3E8FF] text-[#9333EA] border border-[#DDD6FE] px-3 py-1 rounded-full hover:bg-[#EDE9FE] transition-colors inline-flex items-center gap-1">
                    {metrics.criticalRestockCount ?? 2} SKU &rarr;
                  </span>
                </Link>
              </div>
            </div>
          </div>

          {/* Sandbox Info Box */}
          <div className="bg-[#F0F6FF] border border-[#DCE8FD] rounded-xl p-3 flex items-center gap-2.5 text-xs text-[#2F51CD]">
            <Info className="w-4 h-4 shrink-0 text-[#356BF3]" />
            <span className="leading-snug">
              Sistem terintegrasi sandbox Midtrans & RajaOngkir Toko Manfaat.
            </span>
          </div>
        </div>
      </div>

      {/* =========================================================================
          3. BOTTOM GRID: PESANAN TERBARU (7 Kolom) & 5 PRODUK TERLARIS (5 Kolom)
         ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Kolom Kiri (7 Kolom): Pesanan Masuk Terbaru */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-100 shadow-xs p-5 overflow-hidden flex flex-col justify-between">
          <div>
            <div className="pb-3.5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#EBF2FF] text-[#356BF3] flex items-center justify-center shrink-0">
                  <CheckSquare className="w-4 h-4" />
                </div>
                <h2 className="text-sm font-bold text-slate-900">
                  Pesanan Masuk Terbaru
                </h2>
              </div>
              <Link
                to="/admin/orders"
                className="text-xs font-semibold text-[#356BF3] hover:underline inline-flex items-center gap-1"
              >
                <span>Kelola Pesanan</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {recentOrders.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400 font-medium">
                Belum ada pesanan terbaru dari pelanggan.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentOrders.map((order) => {
                  const orderNo = order.orderNumber || order.order_number || order.id;
                  const custName = order.customer?.name || order.customer_name || 'Pelanggan Toko';
                  const courierName = order.courier?.name || order.courier_name || 'Kurir Reguler';
                  const totalAmt = order.totalAmount ?? order.total_amount ?? 0;
                  const timeStr = (order.createdAt || order.created_at || '').slice(11, 16);

                  return (
                    <div
                      key={order.id}
                      className="py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/60 px-1 rounded-lg transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-xs font-bold text-slate-900">
                            {orderNo}
                          </span>
                          {/* Status Badge */}
                          {(() => {
                            let badgeStyle = 'bg-slate-100 text-slate-700 border-slate-200';
                            let dotStyle = 'bg-slate-400';
                            let statusText = 'Menunggu Pembayaran';

                            if (order.status === 'paid') {
                              badgeStyle = 'bg-amber-50 text-amber-700 border-amber-200';
                              dotStyle = 'bg-amber-500';
                              statusText = 'Perlu Dikirim';
                            } else if (order.status === 'shipped') {
                              badgeStyle = 'bg-blue-50 text-blue-700 border-blue-200';
                              dotStyle = 'bg-blue-500';
                              statusText = 'Dalam Pengiriman';
                            } else if (order.status === 'completed') {
                              badgeStyle = 'bg-emerald-50 text-emerald-700 border-emerald-200';
                              dotStyle = 'bg-emerald-500';
                              statusText = 'Selesai';
                            } else if (order.status === 'cancelled') {
                              badgeStyle = 'bg-rose-50 text-rose-700 border-rose-200';
                              dotStyle = 'bg-rose-500';
                              statusText = 'Dibatalkan';
                            }

                            return (
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badgeStyle}`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${dotStyle}`} />
                                {statusText}
                              </span>
                            );
                          })()}
                        </div>
                        <div className="text-xs text-slate-500 mt-1 truncate">
                          <span className="font-medium text-slate-700">{custName}</span>
                          <span> &bull; {courierName}</span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-xs font-bold text-slate-900 block font-mono">
                          {formatRupiah(totalAmt)}
                        </span>
                        {timeStr && (
                          <span className="text-[10px] text-slate-400 block font-mono mt-0.5">
                            {timeStr} WIB
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Kolom Kanan (5 Kolom): 5 Produk Terlaris */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-100 shadow-xs p-5 overflow-hidden flex flex-col justify-between">
          <div>
            <div className="pb-3.5 border-b border-slate-100 flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#EBF2FF] text-[#356BF3] flex items-center justify-center shrink-0">
                <Trophy className="w-4 h-4" />
              </div>
              <h2 className="text-sm font-bold text-slate-900">
                5 Produk Terlaris
              </h2>
            </div>

            {topProducts.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400 font-medium">
                Belum ada produk yang terjual.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {topProducts.map((product, idx) => {
                  const Icon = product.icon || BookOpen;
                  return (
                    <div key={idx} className="py-2.5 flex items-center gap-3">
                      {/* Rank Circle */}
                      <span className="w-5 h-5 rounded-full bg-[#F0F5FD] text-[#356BF3] flex items-center justify-center text-xs font-bold font-mono shrink-0">
                        {idx + 1}
                      </span>

                      {/* Thumbnail Icon */}
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${product.iconBg}`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>

                      {/* Name & Category */}
                      <div className="flex-1 min-w-0">
                        <span className="text-xs font-semibold text-slate-800 truncate block">
                          {product.name}
                        </span>
                        <span className="text-[10px] text-slate-400 block truncate">
                          {product.category}
                        </span>
                      </div>

                      {/* Quantity & Sales */}
                      <div className="text-right shrink-0">
                        <span className="text-xs font-bold text-slate-900 block font-mono">
                          {product.soldUnits} unit
                        </span>
                        <span className="text-[10px] text-slate-400 block font-mono">
                          {formatRupiah(product.totalSales)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
