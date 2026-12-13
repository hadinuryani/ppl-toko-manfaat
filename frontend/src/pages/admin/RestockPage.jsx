/**
 * =============================================================================
 * HALAMAN: REKOMENDASI RESTOCK KOMPUTASIONAL SMA (RestockPage.jsx)
 * AKTOR: Pemilik Toko (Admin / Owner Toko Manfaat)
 * TIKET BACKLOG: [PPL-09] Algoritma Estimasi Restock ATK (Simple Moving Average 3 Periode)
 * =============================================================================
 */

import { useState, useEffect } from 'react';
import {
  Calculator,
  RefreshCw,
  Save,
  PackagePlus,
  Sparkles,
} from 'lucide-react';
import {
  Button,
  Table,
  Modal,
  useToast,
} from '../../components/common';
import { calculateSMA } from '../../utils/formatters';
import { restockService } from '../../service/restockService';
import { productService } from '../../service/productService';

export default function RestockPage() {
  const toast = useToast();
  const [refreshTick, setRefreshTick] = useState(0);
  const [loadedTick, setLoadedTick] = useState(-1);
  const loading = loadedTick !== refreshTick;
  const [restockList, setRestockList] = useState([]);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'critical'

  // Fetch data rekomendasi restock dari backend API (PPL-09)
  const fetchRestockData = () => setRefreshTick((t) => t + 1);

  useEffect(() => {
    let isMounted = true;
    restockService
      .getRecommendations()
      .then((data) => {
        if (isMounted && Array.isArray(data)) {
          const mapped = data.map((item) => ({
            id: item.productId || item.id,
            name: item.name,
            sku: item.sku,
            category: item.category,
            stock: item.stock,
            minStockAlert: item.minStockAlert,
            salesHistory: {
              weekMinus2: item.weekMinus2 ?? 0,
              weekMinus1: item.weekMinus1 ?? 0,
              weekCurrent: item.weekCurrent ?? 0,
            },
            sma: item.sma,
            roundedSMA: item.roundedSMA,
            totalSales3Weeks: item.totalSales3Weeks,
            deficit: item.deficit,
            recommendedOrder: item.recommendedOrder,
            isCritical: item.isCritical,
          }));
          setRestockList(mapped);
        }
      })
      .catch((err) => {
        console.warn('Gagal memuat rekomendasi restock dari backend:', err.message);
      })
      .finally(() => {
        if (isMounted) setLoadedTick(refreshTick);
      });
    return () => {
      isMounted = false;
    };
  }, [refreshTick]);

  // Modal Simulasi Rumus SMA Interaktif
  const [calcModalOpen, setCalcModalOpen] = useState(false);
  const [simProduct, setSimProduct] = useState(null);
  const [simD2, setSimD2] = useState(0);
  const [simD1, setSimD1] = useState(0);
  const [simD0, setSimD0] = useState(0);
  const [simCurrentStock, setSimCurrentStock] = useState(0);
  const [simErrors, setSimErrors] = useState({});
  const [savingSim, setSavingSim] = useState(false);

  const handleOpenSimulator = (product) => {
    if (!product) return;
    setSimProduct(product);
    setSimD2(product.salesHistory?.weekMinus2 ?? 0);
    setSimD1(product.salesHistory?.weekMinus1 ?? 0);
    setSimD0(product.salesHistory?.weekCurrent ?? 0);
    setSimCurrentStock(product.stock ?? 0);
    setSimErrors({});
    setCalcModalOpen(true);
  };

  const handleSaveSimulation = async () => {
    if (!simProduct) return;

    const errors = {};
    const d2Num = Number(simD2);
    const d1Num = Number(simD1);
    const d0Num = Number(simD0);
    const stockNum = Number(simCurrentStock);

    if (simD2 === '' || isNaN(d2Num) || d2Num < 0 || !Number.isInteger(d2Num)) errors.simD2 = true;
    if (simD1 === '' || isNaN(d1Num) || d1Num < 0 || !Number.isInteger(d1Num)) errors.simD1 = true;
    if (simD0 === '' || isNaN(d0Num) || d0Num < 0 || !Number.isInteger(d0Num)) errors.simD0 = true;
    if (simCurrentStock === '' || isNaN(stockNum) || stockNum < 0 || !Number.isInteger(stockNum)) errors.simCurrentStock = true;

    if (Object.keys(errors).length > 0) {
      setSimErrors(errors);
      toast.error('Nilai penjualan dan stok harus berupa bilangan bulat minimal 0.', 'Input Belum Valid');
      return;
    }

    setSimErrors({});
    setSavingSim(true);
    try {
      await restockService.updateSalesHistory(simProduct.id, {
        weekMinus2: d2Num,
        weekMinus1: d1Num,
        weekCurrent: d0Num,
      });
      if (stockNum !== Number(simProduct.stock)) {
        await productService.updateStock(simProduct.id, stockNum);
        window.dispatchEvent(new Event('tm:products-updated'));
      }
      await fetchRestockData();
      toast.success(
        `Histori penjualan dan rekomendasi restock untuk "${simProduct.name}" berhasil diterapkan ke sistem!`,
        'Simulasi Diterapkan'
      );
      setCalcModalOpen(false);
    } catch (err) {
      console.warn('Gagal simpan histori via API, memperbarui state lokal:', err.message);
      setRestockList((prev) =>
        prev.map((item) => {
          if (item.id === simProduct.id) {
            const h = {
              weekMinus2: d2Num,
              weekMinus1: d1Num,
              weekCurrent: d0Num,
            };
            const { sma, roundedSMA, totalSales3Weeks } = calculateSMA(h);
            const deficit = roundedSMA - stockNum;
            return {
              ...item,
              stock: stockNum,
              salesHistory: h,
              sma,
              roundedSMA,
              totalSales3Weeks,
              deficit,
              recommendedOrder: Math.max(0, deficit),
              isCritical: stockNum < roundedSMA,
            };
          }
          return item;
        })
      );
      toast.success(
        `Histori penjualan "${simProduct.name}" berhasil diperbarui secara lokal.`,
        'Simulasi Diterapkan'
      );
      setCalcModalOpen(false);
    } finally {
      setSavingSim(false);
    }
  };

  // Modal Terima Stok Masuk Cepat (Direct Restock)
  const [restockModalOpen, setRestockModalOpen] = useState(false);
  const [selectedRestockProduct, setSelectedRestockProduct] = useState(null);
  const [incomingStockQty, setIncomingStockQty] = useState('');
  const [restockError, setRestockError] = useState('');
  const [savingRestock, setSavingRestock] = useState(false);

  const handleOpenRestockModal = (product) => {
    if (!product) return;
    setSelectedRestockProduct(product);
    const defaultQty = product.recommendedOrder > 0 ? product.recommendedOrder : 10;
    setIncomingStockQty(String(defaultQty));
    setRestockError('');
    setRestockModalOpen(true);
  };

  const handleSaveRestock = async (e) => {
    if (e) e.preventDefault();
    if (!selectedRestockProduct) return;

    const qtyNum = Number(incomingStockQty);
    if (!incomingStockQty || isNaN(qtyNum) || qtyNum <= 0 || !Number.isInteger(qtyNum)) {
      setRestockError('Jumlah stok masuk harus berupa bilangan bulat lebih dari 0.');
      toast.error('Jumlah stok masuk harus bilangan bulat lebih dari 0 unit.', 'Input Belum Valid');
      return;
    }

    setRestockError('');
    setSavingRestock(true);

    const currentStock = Number(selectedRestockProduct.stock) || 0;
    const newTotalStock = currentStock + qtyNum;

    try {
      await productService.updateStock(selectedRestockProduct.id, newTotalStock);
      toast.success(
        `Stok "${selectedRestockProduct.name}" berhasil ditambah +${qtyNum} unit! Total stok sekarang: ${newTotalStock} unit.`,
        'Stok Berhasil Ditambah'
      );
    } catch (err) {
      console.warn('Gagal update stok via API, menggunakan fallback lokal:', err.message);
      toast.success(
        `Stok "${selectedRestockProduct.name}" diperbarui secara lokal (+${qtyNum} unit). Total: ${newTotalStock} unit.`,
        'Stok Diperbarui'
      );
    } finally {
      setSavingRestock(false);
    }

    // Update restockList state lokal & hitung ulang defisit
    setRestockList((prev) =>
      prev.map((item) => {
        if (item.id === selectedRestockProduct.id) {
          const deficit = item.roundedSMA - newTotalStock;
          return {
            ...item,
            stock: newTotalStock,
            deficit,
            recommendedOrder: Math.max(0, deficit),
            isCritical: newTotalStock < item.roundedSMA,
          };
        }
        return item;
      })
    );

    // Kirim event global agar ProductsPage & CatalogPage ikut ter-update
    window.dispatchEvent(new Event('tm:products-updated'));
    setRestockModalOpen(false);
    setSelectedRestockProduct(null);
  };

  // Kalkulasi Simulasi Live
  const simTotalSales = Number(simD2) + Number(simD1) + Number(simD0);
  const simSMA = simTotalSales / 3;
  const simRoundedSMA = Math.ceil(simSMA);
  const simDeficit = simRoundedSMA - Number(simCurrentStock);
  const simRecommendedRestock = Math.max(0, simDeficit);

  const criticalCount = restockList.filter((p) => p.isCritical).length;

  const filteredData =
    activeTab === 'critical'
      ? restockList.filter((p) => p.isCritical)
      : restockList;

  // Kolom Konfigurasi Table Bersih & Ringkas
  const tableColumns = [
    {
      header: 'Produk ATK & SKU',
      render: (row) => (
        <div className="max-w-full md:max-w-sm">
          <span className="font-semibold text-slate-900 block text-xs leading-snug">
            {row.name}
          </span>
          <span className="font-mono text-[10px] text-slate-400 block mt-0.5">
            {row.sku} &bull; {row.category}
          </span>
        </div>
      ),
    },
    {
      header: 'Histori 3 Pekan (Dt-2 / Dt-1 / Dt)',
      align: 'center',
      mobileFull: true,
      render: (row) => (
        <span className="font-mono text-xs text-slate-700">
          <span className="text-slate-400">{row.salesHistory.weekMinus2}</span>
          <span className="text-slate-300 mx-1">/</span>
          <span className="text-slate-500">{row.salesHistory.weekMinus1}</span>
          <span className="text-slate-300 mx-1">/</span>
          <span className="font-bold text-slate-900">{row.salesHistory.weekCurrent}</span>
        </span>
      ),
    },
    {
      header: 'Prediksi SMA',
      align: 'center',
      render: (row) => (
        <span className="font-mono text-xs font-bold text-slate-800 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
          {row.roundedSMA} unit
        </span>
      ),
    },
    {
      header: 'Sisa Stok',
      align: 'center',
      render: (row) => (
        <span
          className={`font-mono text-xs font-bold ${
            row.isCritical ? 'text-slate-950 font-black' : 'text-slate-600'
          }`}
        >
          {row.stock} unit
        </span>
      ),
    },
    {
      header: 'Kebutuhan Restock',
      align: 'center',
      render: (row) => (
        <div>
          {row.recommendedOrder > 0 ? (
            <span className="inline-flex items-center gap-1 bg-[#FFF6F2] text-[#EA580C] border border-[#FED7AA] font-bold px-2.5 py-0.5 rounded-full text-xs font-mono shadow-2xs">
              Pesan {row.recommendedOrder} unit
            </span>
          ) : (
            <span className="text-xs text-slate-400 font-mono">
              Stok Aman
            </span>
          )}
        </div>
      ),
    },
    {
      header: 'Aksi',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => handleOpenRestockModal(row)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition-colors cursor-pointer shadow-2xs"
            title={`Terima Stok Masuk untuk ${row.name}`}
          >
            <PackagePlus className="w-3.5 h-3.5" />
            <span>Terima Stok</span>
          </button>
          <button
            type="button"
            onClick={() => handleOpenSimulator(row)}
            className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
            title="Uji Hitung Rumus SMA"
          >
            <Calculator className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Clean Toolbar: Filter Tabs & Tombol Kalkulator (Konsisten dengan halaman lain) */}
      <div className="bg-white p-2.5 rounded-xl border border-slate-200/90 shadow-2xs flex flex-wrap items-center justify-between gap-2.5">
        {/* Left: Filter Tabs */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'all'
                ? 'bg-[#356BF3] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <span>Semua Produk</span>
            <span
              className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full font-bold ${
                activeTab === 'all'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {restockList.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('critical')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'critical'
                ? 'bg-[#356BF3] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <span>Perlu Restock</span>
            <span
              className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full font-bold ${
                activeTab === 'critical'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {criticalCount}
            </span>
          </button>
        </div>

        {/* Right: Tombol Refresh & Kalkulator Simulasi */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchRestockData}
            disabled={loading}
            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg border border-slate-200 transition-colors cursor-pointer"
            title="Muat ulang rekomendasi restock"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <Button
            variant="outline"
            size="sm"
            icon={Calculator}
            disabled={restockList.length === 0}
            onClick={() => handleOpenSimulator(restockList[0])}
          >
            <span>Kalkulator Rumus SMA</span>
          </Button>
        </div>
      </div>

      {/* Data Table */}
      <Table
        columns={tableColumns}
        data={filteredData}
        isLoading={loading}
        emptyMessage="Semua stok produk saat ini dalam batas aman menurut estimasi SMA."
      />

      {/* Modal Simulasi Interaktif Rumus SMA */}
      <Modal
        isOpen={calcModalOpen}
        onClose={() => setCalcModalOpen(false)}
        title="Simulasi Rumus Moving Average 3 Periode"
        subtitle={simProduct ? `Produk: ${simProduct.name}` : ''}
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setCalcModalOpen(false)} disabled={savingSim}>
              Batal
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={Save}
              isLoading={savingSim}
              onClick={handleSaveSimulation}
            >
              Terapkan ke Sistem
            </Button>
          </div>
        }
      >
        <div className="space-y-3.5 text-xs">
          <p className="text-slate-600">
            Uji variabel historis penjualan dan sisa stok untuk melihat hasil peramalan secara transparan:
          </p>

          {/* Form Input Uji Angka */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
            <div>
              <label htmlFor="sim-d2" className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Penjualan Dt-2 <span className="text-rose-500 font-bold">*</span>
              </label>
              <input
                id="sim-d2"
                name="weekMinus2"
                type="number"
                min="0"
                step="1"
                value={simD2}
                onChange={(e) => {
                  setSimD2(e.target.value);
                  if (simErrors.simD2) setSimErrors((prev) => ({ ...prev, simD2: false }));
                }}
                className={`w-full rounded px-2 py-1.5 font-mono text-center font-bold outline-none transition-all ${
                  simErrors.simD2
                    ? 'border-2 border-rose-500 bg-rose-50/30 text-rose-900 focus:ring-2 focus:ring-rose-500/20'
                    : 'bg-white border border-slate-300 text-slate-900 focus:border-[#356BF3] focus:ring-2 focus:ring-[#356BF3]/15'
                }`}
              />
            </div>
            <div>
              <label htmlFor="sim-d1" className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Penjualan Dt-1 <span className="text-rose-500 font-bold">*</span>
              </label>
              <input
                id="sim-d1"
                name="weekMinus1"
                type="number"
                min="0"
                step="1"
                value={simD1}
                onChange={(e) => {
                  setSimD1(e.target.value);
                  if (simErrors.simD1) setSimErrors((prev) => ({ ...prev, simD1: false }));
                }}
                className={`w-full rounded px-2 py-1.5 font-mono text-center font-bold outline-none transition-all ${
                  simErrors.simD1
                    ? 'border-2 border-rose-500 bg-rose-50/30 text-rose-900 focus:ring-2 focus:ring-rose-500/20'
                    : 'bg-white border border-slate-300 text-slate-900 focus:border-[#356BF3] focus:ring-2 focus:ring-[#356BF3]/15'
                }`}
              />
            </div>
            <div>
              <label htmlFor="sim-d0" className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Penjualan Dt <span className="text-rose-500 font-bold">*</span>
              </label>
              <input
                id="sim-d0"
                name="weekCurrent"
                type="number"
                min="0"
                step="1"
                value={simD0}
                onChange={(e) => {
                  setSimD0(e.target.value);
                  if (simErrors.simD0) setSimErrors((prev) => ({ ...prev, simD0: false }));
                }}
                className={`w-full rounded px-2 py-1.5 font-mono text-center font-bold outline-none transition-all ${
                  simErrors.simD0
                    ? 'border-2 border-rose-500 bg-rose-50/30 text-rose-900 focus:ring-2 focus:ring-rose-500/20'
                    : 'bg-white border border-slate-300 text-slate-900 focus:border-[#356BF3] focus:ring-2 focus:ring-[#356BF3]/15'
                }`}
              />
            </div>
            <div>
              <label htmlFor="sim-stock" className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Sisa Stok Toko <span className="text-rose-500 font-bold">*</span>
              </label>
              <input
                id="sim-stock"
                name="currentStock"
                type="number"
                min="0"
                step="1"
                value={simCurrentStock}
                onChange={(e) => {
                  setSimCurrentStock(e.target.value);
                  if (simErrors.simCurrentStock) setSimErrors((prev) => ({ ...prev, simCurrentStock: false }));
                }}
                className={`w-full rounded px-2 py-1.5 font-mono text-center font-bold outline-none transition-all ${
                  simErrors.simCurrentStock
                    ? 'border-2 border-rose-500 bg-rose-50/30 text-rose-900 focus:ring-2 focus:ring-rose-500/20'
                    : 'bg-white border border-slate-300 text-slate-900 focus:border-[#356BF3] focus:ring-2 focus:ring-[#356BF3]/15'
                }`}
              />
            </div>
          </div>

          {/* Langkah Perhitungan Transparan */}
          <div className="border border-slate-200 rounded-lg p-3 space-y-2 bg-white font-mono text-[11px]">
            <span className="font-bold text-slate-900 block text-xs font-sans">
              Langkah Perhitungan Sistem:
            </span>

            <div className="flex items-center justify-between text-slate-600 py-1 border-b border-slate-100">
              <span>1. Total Penjualan 3 Periode:</span>
              <span className="font-bold text-slate-900">
                {simD2} + {simD1} + {simD0} = {simTotalSales} unit
              </span>
            </div>

            <div className="flex items-center justify-between text-slate-600 py-1 border-b border-slate-100">
              <span>2. Estimasi Permintaan (SMA):</span>
              <span className="font-bold text-slate-900">
                {simTotalSales} / 3 = {simSMA.toFixed(2)} unit (&asymp; {simRoundedSMA} unit)
              </span>
            </div>

            <div className="flex items-center justify-between text-slate-600 py-1">
              <span>3. Defisit vs Stok Toko:</span>
              <span className="font-bold text-slate-900">
                {simRoundedSMA} - {simCurrentStock} = {simDeficit} unit
              </span>
            </div>
          </div>

          {/* Kotak Keputusan Rekomendasi */}
          <div
            className={`p-3 rounded-lg border flex items-center justify-between ${
              simRecommendedRestock > 0
                ? 'bg-primary text-slate-950 border-primary-dark shadow-xs'
                : 'bg-slate-100 text-slate-800 border-slate-200'
            }`}
          >
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider block">
                Keputusan Sistem:
              </span>
              <span className="text-xs font-semibold">
                {simRecommendedRestock > 0
                  ? `Sisa stok (${simCurrentStock} unit) kurang dari estimasi permintaan.`
                  : `Sisa stok (${simCurrentStock} unit) masih mencukupi kebutuhan.`}
              </span>
            </div>

            <div className="text-right shrink-0">
              <span className={`text-xs block ${simRecommendedRestock > 0 ? 'text-slate-900 font-semibold' : 'text-slate-500'}`}>Saran Order:</span>
              <span className="text-base font-black font-mono">
                {simRecommendedRestock > 0 ? `+${simRecommendedRestock} unit` : '0 unit'}
              </span>
            </div>
          </div>
        </div>
      </Modal>

      {/* Modal Terima Stok Masuk Cepat */}
      <Modal
        isOpen={restockModalOpen}
        onClose={() => setRestockModalOpen(false)}
        title="Terima Stok Masuk (Restock)"
        subtitle="Catat penambahan fisik stok ATK dari supplier / distributor ke gudang"
        size="md"
        footer={
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setRestockModalOpen(false)}
              disabled={savingRestock}
            >
              Batal
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={PackagePlus}
              isLoading={savingRestock}
              onClick={handleSaveRestock}
            >
              Simpan Stok Masuk
            </Button>
          </>
        }
      >
        {selectedRestockProduct && (
          <form onSubmit={handleSaveRestock} className="space-y-4 text-xs">
            {/* Info Produk Card */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-start justify-between gap-3">
              <div>
                <span className="font-bold text-slate-900 block text-sm">
                  {selectedRestockProduct.name}
                </span>
                <span className="font-mono text-slate-500 text-[11px] block mt-0.5">
                  SKU: {selectedRestockProduct.sku} &bull; Kategori: {selectedRestockProduct.category}
                </span>
              </div>
              <div className="text-right shrink-0">
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                  Sisa Stok Sekarang
                </span>
                <span className="font-mono text-base font-black text-slate-900">
                  {selectedRestockProduct.stock} unit
                </span>
              </div>
            </div>

            {/* Rekomendasi Algoritma SMA Banner */}
            <div className="p-2.5 bg-amber-50/80 border border-amber-200/80 rounded-lg flex items-center justify-between text-amber-900">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  Estimasi kebutuhan SMA: <strong>{selectedRestockProduct.roundedSMA} unit</strong>
                </span>
              </div>
              <span className="font-mono font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded text-[11px]">
                {selectedRestockProduct.recommendedOrder > 0
                  ? `Saran: +${selectedRestockProduct.recommendedOrder} unit`
                  : 'Stok Aman'}
              </span>
            </div>

            {/* Preset Buttons */}
            <div>
              <label className="text-slate-700 font-semibold block mb-1.5">
                Pilih Cepat Jumlah Restock:
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                {selectedRestockProduct.recommendedOrder > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setIncomingStockQty(String(selectedRestockProduct.recommendedOrder));
                      setRestockError('');
                    }}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#FFF6F2] text-[#EA580C] hover:bg-[#FFEDD5] border border-[#FED7AA] transition-colors cursor-pointer"
                  >
                    + Rekomendasi ({selectedRestockProduct.recommendedOrder} unit)
                  </button>
                )}
                {[10, 20, 50, 100].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => {
                      setIncomingStockQty(String(num));
                      setRestockError('');
                    }}
                    className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-900 border border-slate-200 transition-colors cursor-pointer"
                  >
                    +{num}
                  </button>
                ))}
              </div>
            </div>

            {/* Input Manual Jumlah Masuk */}
            <div>
              <label htmlFor="incoming-stock-qty" className="text-slate-700 font-semibold block mb-1">
                Jumlah Barang Masuk (unit) <span className="text-rose-500 font-bold">*</span>
              </label>
              <input
                id="incoming-stock-qty"
                name="incomingStockQty"
                type="number"
                min="1"
                step="1"
                value={incomingStockQty}
                onChange={(e) => {
                  setIncomingStockQty(e.target.value);
                  if (restockError) setRestockError('');
                }}
                placeholder="Misal: 25"
                className={`w-full rounded-lg px-3 py-2 text-slate-900 text-xs transition-all outline-none font-mono ${
                  restockError
                    ? 'border border-rose-500 bg-rose-50/30 text-rose-900 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20'
                    : 'border border-slate-300 bg-white hover:border-slate-400 focus:border-[#356BF3] focus:ring-2 focus:ring-[#356BF3]/15'
                }`}
              />
              {restockError && (
                <p className="mt-1 text-[11px] text-rose-600 font-medium flex items-center gap-1 animate-in fade-in">
                  <span>&bull;</span>
                  <span>{restockError}</span>
                </p>
              )}
            </div>

            {/* Kalkulasi Live Hasil Restock */}
            <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-200/80 flex items-center justify-between">
              <span className="text-slate-600 font-medium">Proyeksi Total Stok Baru:</span>
              <div className="flex items-center gap-2 font-mono">
                <span className="text-slate-500">{selectedRestockProduct.stock}</span>
                <span className="text-slate-400">+</span>
                <span className="text-[#356BF3] font-bold">
                  {Number(incomingStockQty) > 0 ? Number(incomingStockQty) : 0}
                </span>
                <span className="text-slate-400">=</span>
                <span className="text-emerald-700 font-black text-sm bg-emerald-100 px-2 py-0.5 rounded">
                  {Number(selectedRestockProduct.stock) +
                    (Number(incomingStockQty) > 0 ? Number(incomingStockQty) : 0)}{' '}
                  unit
                </span>
              </div>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
