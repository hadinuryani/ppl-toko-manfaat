/**
 * =============================================================================
 * HALAMAN: MANAJEMEN PESANAN & RESI KURIR (OrdersPage.jsx)
 * AKTOR: Pemilik Toko (Admin / Owner Toko Manfaat)
 * TIKET BACKLOG: [PPL-08] Manajemen Pesanan Masuk, Cetak Label & Input Resi Kurir
 * =============================================================================
 */

import React, { useState, useEffect } from 'react';
import {
  Search,
  Truck,
  Printer,
  Eye,
  FileText,
  RefreshCw,
  X,
} from 'lucide-react';
import {
  Button,
  Badge,
  Input,
  Table,
  Modal,
  useToast,
} from '../../components/common';
import { formatRupiah } from '../../utils/formatters';
import { orderService, normalizeOrder } from '../../service/orderService';
import logo from '../../assets/logo.png';

export default function OrdersPage() {
  const toast = useToast();
  const [orders, setOrders] = useState(() => {
    try {
      const saved = localStorage.getItem('tm_customer_orders');
      if (saved) {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed.map(normalizeOrder).filter(Boolean) : [];
      }
      return [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch data pesanan dari backend API (PPL-08)
  const fetchOrders = async () => {
    setLoading(true);
    try {
      const data = await orderService.getAdminOrders();
      if (Array.isArray(data)) {
        const normalized = data.map(normalizeOrder).filter(Boolean);
        setOrders(normalized);
        localStorage.setItem('tm_customer_orders', JSON.stringify(normalized));
      }
    } catch (err) {
      console.warn('Gagal memuat pesanan dari backend, menggunakan data lokal:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    const handleSyncOrders = () => {
      try {
        const saved = localStorage.getItem('tm_customer_orders');
        if (saved) {
          const parsed = JSON.parse(saved);
          setOrders(Array.isArray(parsed) ? parsed.map(normalizeOrder).filter(Boolean) : []);
        }
      } catch {}
    };
    window.addEventListener('tm:orders-updated', handleSyncOrders);
    return () => window.removeEventListener('tm:orders-updated', handleSyncOrders);
  }, []);

  // Modal States
  const [resiModalOpen, setResiModalOpen] = useState(false);
  const [selectedOrderForResi, setSelectedOrderForResi] = useState(null);
  const [trackingInput, setTrackingInput] = useState('');
  const [trackingError, setTrackingError] = useState('');
  const [isSavingResi, setIsSavingResi] = useState(false);

  const [labelModalOpen, setLabelModalOpen] = useState(false);
  const [selectedOrderForLabel, setSelectedOrderForLabel] = useState(null);

  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedOrderForDetail, setSelectedOrderForDetail] = useState(null);

  // Tab Filter Counts
  const counts = {
    all: orders.length,
    paid: orders.filter((o) => o?.status === 'paid').length,
    shipped: orders.filter((o) => o?.status === 'shipped').length,
    completed: orders.filter((o) => o?.status === 'completed').length,
    pending: orders.filter((o) => o?.status === 'pending').length,
  };

  // Filter Orders
  const filteredOrders = orders.filter((order) => {
    if (!order) return false;
    const matchTab = activeTab === 'all' ? true : order.status === activeTab;
    const query = searchQuery.trim().toLowerCase();
    if (!query) return matchTab;

    const orderNum = String(order.orderNumber || order.order_number || order.id || '').toLowerCase();
    const custName = String(order.customer?.name || order.customer_name || '').toLowerCase();
    const tracking = String(order.trackingNumber || order.tracking_number || '').toLowerCase();

    const matchSearch =
      orderNum.includes(query) ||
      custName.includes(query) ||
      tracking.includes(query);

    return matchTab && matchSearch;
  });

  // Handle Input Resi
  const handleOpenResiModal = (order) => {
    setSelectedOrderForResi(order);
    setTrackingInput(order.trackingNumber || '');
    setTrackingError('');
    setResiModalOpen(true);
  };

  const handleSaveResi = async (e) => {
    e.preventDefault();
    if (!trackingInput.trim()) {
      setTrackingError('Nomor resi / AWB pengiriman wajib diisi.');
      toast.error('Silakan isi nomor resi ekspedisi.', 'Resi Belum Diisi');
      return;
    }

    setTrackingError('');
    setIsSavingResi(true);
    const cleanResi = trackingInput.trim().toUpperCase();

    try {
      await orderService.updateTrackingNumber(selectedOrderForResi.id, cleanResi);
      toast.success(`Nomor resi ${cleanResi} berhasil disimpan untuk pesanan #${selectedOrderForResi.orderNumber}.`, 'Resi Disimpan');
    } catch (err) {
      console.warn('Simpan resi ke API gagal, memperbarui state lokal:', err.message);
      toast.info(`Nomor resi ${cleanResi} disimpan secara lokal.`, 'Resi Disimpan');
    } finally {
      setIsSavingResi(false);
    }

    setOrders((prev) => {
      const updated = prev.map((o) =>
        o.id === selectedOrderForResi.id
          ? {
              ...o,
              trackingNumber: cleanResi,
              status: 'shipped',
              shippedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
            }
          : o
      );
      try {
        localStorage.setItem('tm_customer_orders', JSON.stringify(updated));
      } catch (err) {
        console.error(err);
      }
      window.dispatchEvent(new Event('tm:orders-updated'));
      return updated;
    });
    setResiModalOpen(false);
    setSelectedOrderForResi(null);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'paid':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#EBF2FF] text-[#356BF3] border border-[#DCE8FD]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#356BF3] shrink-0" />
            Perlu Dikirim
          </span>
        );
      case 'shipped':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
            Dalam Pengiriman
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
            Selesai
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
            Menunggu Bayar
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
            {status}
          </span>
        );
    }
  };

  // Kolom Konfigurasi Table Bersih & Ringkas (Maksimal 2 baris terstruktur per sel)
  const tableColumns = [
    {
      header: 'Pesanan & Pelanggan',
      render: (row) => (
        <div className="max-w-full md:max-w-xs">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSelectedOrderForDetail(row);
                setDetailModalOpen(true);
              }}
              className="font-mono text-xs font-bold text-slate-900 hover:text-slate-600 cursor-pointer text-left"
            >
              #{row.orderNumber || row.order_number || row.id}
            </button>
            <span className="text-slate-300">&bull;</span>
            <span className="text-xs font-medium text-slate-800 truncate">
              {row.customer?.name || row.customer_name || 'Pelanggan'}
            </span>
          </div>
          <div className="text-[11px] text-slate-400 font-mono mt-0.5">
            <span>{row.createdAt || row.created_at || '-'}</span>
            <span className="mx-1">&bull;</span>
            <span className="text-slate-500">
              {(row.paymentMethod || row.payment_method || 'Midtrans').replace(' (Sandbox)', '')}
            </span>
          </div>
        </div>
      ),
    },
    {
      header: 'Tujuan & Kurir',
      render: (row) => (
        <div className="max-w-full md:max-w-[200px]">
          <span className="text-xs font-medium text-slate-800 block truncate">
            {row.customer?.city || row.destination_city || '-'}
          </span>
          <span className="text-[11px] text-slate-400 font-mono block mt-0.5">
            {row.courier?.name || row.courier_name || 'Kurir'} ({row.courier?.service || row.courier_service || 'Reguler'}) &bull; {(((row.totalWeight || row.total_weight || 1000)) / 1000).toFixed(2)}kg
          </span>
        </div>
      ),
    },
    {
      header: 'Total Tagihan',
      align: 'right',
      render: (row) => (
        <div>
          <span className="font-mono text-xs font-bold text-slate-900 block">
            {formatRupiah(row.totalAmount ?? row.total_amount ?? 0)}
          </span>
          <span className="text-[11px] text-slate-400 block font-mono">
            {(row.items || []).length} jenis ATK
          </span>
        </div>
      ),
    },
    {
      header: 'Status & Resi',
      align: 'center',
      render: (row) => (
        <div className="flex flex-col items-center gap-0.5">
          {getStatusBadge(row.status)}
          {row.trackingNumber ? (
            <span className="font-mono text-[11px] font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 mt-1 inline-block">
              {row.trackingNumber}
            </span>
          ) : (
            <span className="text-[11px] text-slate-400 mt-0.5 block font-mono">
              Belum ada resi
            </span>
          )}
        </div>
      ),
    },
    {
      header: 'Aksi',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5 md:w-28">
          {/* Tombol Input / Edit Resi Kurir (Konsisten di semua baris!) */}
          {row.status === 'paid' ? (
            <button
              type="button"
              onClick={() => handleOpenResiModal(row)}
              className="p-1.5 bg-[#356BF3] text-white rounded-lg hover:bg-[#2563EB] shadow-2xs cursor-pointer transition-colors"
              title="Input Nomor Resi Kurir"
            >
              <Truck className="w-3.5 h-3.5 stroke-[2.2]" />
            </button>
          ) : row.status === 'shipped' || row.status === 'completed' ? (
            <button
              type="button"
              onClick={() => handleOpenResiModal(row)}
              className="p-1.5 text-slate-400 hover:text-[#356BF3] hover:bg-slate-100 rounded-lg transition-colors cursor-pointer border border-transparent"
              title="Ubah / Cek Nomor Resi"
            >
              <Truck className="w-3.5 h-3.5" />
            </button>
          ) : (
            <span className="p-1.5 text-slate-300 cursor-not-allowed border border-transparent" title="Menunggu pembayaran">
              <Truck className="w-3.5 h-3.5 stroke-[1.5]" />
            </span>
          )}

          {/* Tombol Cetak Label Thermal Pengiriman */}
          <button
            type="button"
            onClick={() => {
              setSelectedOrderForLabel(row);
              setLabelModalOpen(true);
            }}
            className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
            title="Cetak Label Pengiriman"
          >
            <Printer className="w-3.5 h-3.5" />
          </button>

          {/* Tombol Lihat Detail Pesanan */}
          <button
            type="button"
            onClick={() => {
              setSelectedOrderForDetail(row);
              setDetailModalOpen(true);
            }}
            className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
            title="Lihat Detail Pesanan"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Clean Single Toolbar: Status Tabs & Search */}
      <div className="bg-white p-2.5 rounded-xl border border-slate-200/90 shadow-2xs flex flex-wrap items-center justify-between gap-2.5">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto w-full sm:w-auto">
          {[
            { key: 'all', label: 'Semua', count: counts.all },
            { key: 'paid', label: 'Perlu Dikirim', count: counts.paid },
            { key: 'shipped', label: 'Dalam Pengiriman', count: counts.shipped },
            { key: 'completed', label: 'Selesai', count: counts.completed },
            { key: 'pending', label: 'Menunggu Bayar', count: counts.pending },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer ${
                activeTab === tab.key
                  ? 'bg-[#356BF3] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full font-bold ${
                  activeTab === tab.key
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Search Order & Refresh */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={fetchOrders}
            disabled={loading}
            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg border border-slate-200 transition-colors cursor-pointer"
            title="Muat ulang daftar pesanan"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <div className="relative w-full sm:w-64">
            <input
              type="text"
              placeholder="Cari order, nama, atau resi..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full bg-slate-50 text-xs text-slate-800 placeholder:text-slate-400 pl-8 rounded-lg border border-slate-200 focus:bg-white focus:border-primary outline-none transition-colors py-1.5 ${
                searchQuery ? 'pr-8' : 'pr-3'
              }`}
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-700 rounded-full cursor-pointer transition-colors"
                title="Hapus kata kunci pencarian"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <Table
        columns={tableColumns}
        data={filteredOrders}
        emptyMessage="Tidak ada pesanan yang cocok dengan filter."
      />

      {/* Modal Input Resi Kurir */}
      <Modal
        isOpen={resiModalOpen}
        onClose={() => setResiModalOpen(false)}
        title="Input Nomor Resi Kurir"
        subtitle={
          selectedOrderForResi
            ? `#${selectedOrderForResi.orderNumber || selectedOrderForResi.order_number || selectedOrderForResi.id} • ${
                selectedOrderForResi.courier?.name || selectedOrderForResi.courier_name || 'Kurir'
              }`
            : ''
        }
        size="sm"
        footer={
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setResiModalOpen(false)}
              disabled={isSavingResi}
            >
              Batal
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSaveResi}
              isLoading={isSavingResi}
            >
              Simpan Resi
            </Button>
          </>
        }
      >
        <form onSubmit={handleSaveResi} className="space-y-3">
          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500">Penerima:</span>
              <span className="font-semibold text-slate-800">
                {selectedOrderForResi?.customer?.name || selectedOrderForResi?.customer_name || '-'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Ekspedisi:</span>
              <span className="font-semibold text-slate-800">
                {selectedOrderForResi?.courier?.name || selectedOrderForResi?.courier_name || 'Kurir'} (
                {selectedOrderForResi?.courier?.service || selectedOrderForResi?.courier_service || 'Reguler'})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Tujuan:</span>
              <span className="font-semibold text-slate-800">
                {selectedOrderForResi?.customer?.city || selectedOrderForResi?.destination_city || '-'}
              </span>
            </div>
          </div>

          <Input
            label="Nomor Resi / AWB Ekspedisi"
            required
            placeholder="JNE88291039912 / JT99201129381"
            value={trackingInput}
            onChange={(e) => {
              setTrackingInput(e.target.value);
              if (trackingError) setTrackingError('');
            }}
            error={trackingError}
            helperText="Resi akan tampil di akun pembeli untuk pelacakan barang"
            icon={Truck}
          />
        </form>
      </Modal>

      {/* Modal Cetak Label Pengiriman */}
      <Modal
        isOpen={labelModalOpen}
        onClose={() => setLabelModalOpen(false)}
        title="Label Pengiriman Ekspedisi"
        subtitle="Format cetak standar wrapping Toko Manfaat"
        size="md"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setLabelModalOpen(false)}>
              Tutup
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={Printer}
              onClick={() => window.print()}
            >
              Cetak Label
            </Button>
          </>
        }
      >
        {selectedOrderForLabel && (
          <div className="print-shipping-label border border-slate-300 rounded-xl p-4.5 bg-white space-y-3 print:border-black text-xs">
            {/* Header Label */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <div className="flex items-center gap-2">
                <img src={logo} alt="Toko Manfaat" className="h-7 w-7 object-contain rounded" />
                <span className="font-black text-sm text-slate-900 tracking-tight">
                  TOKO MANFAAT
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs font-bold text-slate-900 font-mono block">
                  {selectedOrderForLabel.courier?.name || selectedOrderForLabel.courier_name || 'Kurir'}
                </span>
                <span className="text-[10px] text-slate-500 block">
                  {selectedOrderForLabel.courier?.service || selectedOrderForLabel.courier_service || 'Reguler'}
                </span>
              </div>
            </div>

            {/* Barcode SVG Otentik (Selalu tercetak tajam di printer tanpa terpengaruh background-graphics browser) */}
            <div className="bg-slate-50 border border-slate-300 p-2.5 rounded-lg text-center print:bg-white print:border-black">
              <svg
                className="w-64 h-9 mx-auto"
                viewBox="0 0 240 36"
                preserveAspectRatio="none"
              >
                {[
                  3, 1, 2, 4, 1, 3, 2, 4, 1, 3, 2, 5, 1, 4, 2, 1, 3, 2, 4, 1, 2, 5, 2, 3, 1, 4, 2, 1, 3, 4, 2, 1, 3, 2, 4, 1, 3, 2
                ].map((w, i) => {
                  const isBar = i % 2 === 0;
                  const pattern = [
                    3, 1, 2, 4, 1, 3, 2, 4, 1, 3, 2, 5, 1, 4, 2, 1, 3, 2, 4, 1, 2, 5, 2, 3, 1, 4, 2, 1, 3, 4, 2, 1, 3, 2, 4, 1, 3, 2
                  ];
                  let x = 0;
                  for (let j = 0; j < i; j++) x += pattern[j] * 2.4;
                  if (!isBar) return null;
                  return (
                    <rect
                      key={i}
                      x={x}
                      y={0}
                      width={w * 2.2}
                      height={36}
                      fill="#000000"
                    />
                  );
                })}
              </svg>
              <span className="font-mono text-xs font-bold text-slate-900 block mt-1 tracking-widest">
                {selectedOrderForLabel.trackingNumber || selectedOrderForLabel.tracking_number || selectedOrderForLabel.orderNumber || selectedOrderForLabel.order_number}
              </span>
            </div>

            {/* Address Grid */}
            <div className="grid grid-cols-2 gap-3 border-y border-slate-200 py-2.5">
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Penerima:
                </span>
                <span className="font-bold text-slate-900 block">
                  {selectedOrderForLabel.customer?.name || selectedOrderForLabel.customer_name || '-'}
                </span>
                <span className="font-mono text-slate-600 block">
                  {selectedOrderForLabel.customer?.phone || selectedOrderForLabel.customer_phone || '-'}
                </span>
                <p className="text-slate-600 text-[11px] leading-snug">
                  {selectedOrderForLabel.customer?.address || selectedOrderForLabel.customer_address || '-'}
                </p>
                <span className="font-semibold text-slate-800 text-[11px] block">
                  {selectedOrderForLabel.customer?.city || selectedOrderForLabel.destination_city || '-'}
                </span>
              </div>

              <div className="space-y-0.5 border-l border-slate-200 pl-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Pengirim:
                </span>
                <span className="font-bold text-slate-900 block">Toko Manfaat</span>
                <span className="font-mono text-slate-600 block">0851-2345-6789</span>
                <p className="text-slate-600 text-[11px] leading-snug">Gedangan, Kab. Sidoarjo, Jatim 61254</p>
                <div className="mt-1 font-mono text-[10px] font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded inline-block">
                  Berat: {(((selectedOrderForLabel.totalWeight || selectedOrderForLabel.total_weight || 1000)) / 1000).toFixed(2)} kg
                </div>
              </div>
            </div>

            {/* Manifest Barang */}
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Manifest Barang ATK:
              </span>
              <ul className="text-[11px] divide-y divide-slate-100">
                {(selectedOrderForLabel.items || []).map((item, idx) => (
                  <li key={idx} className="py-0.5 flex justify-between">
                    <span className="text-slate-700">
                      {item.qty}x {item.name || item.product_name} {item.isWholesale ? '(Grosir)' : ''}
                    </span>
                    <span className="font-mono text-slate-500">{formatRupiah(item.subtotal)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Detail Pesanan */}
      <Modal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title="Rincian Transaksi Belanja"
        subtitle={selectedOrderForDetail?.orderNumber || selectedOrderForDetail?.order_number || selectedOrderForDetail?.id}
        size="md"
        footer={
          <Button variant="outline" size="sm" onClick={() => setDetailModalOpen(false)}>
            Tutup
          </Button>
        }
      >
        {selectedOrderForDetail && (
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-lg border border-slate-200">
              <div>
                <span className="text-slate-400 block text-[10px]">Status:</span>
                <div className="mt-0.5">{getStatusBadge(selectedOrderForDetail.status)}</div>
              </div>
              <div className="text-right">
                <span className="text-slate-400 block text-[10px]">Metode Bayar:</span>
                <span className="font-semibold text-slate-800">
                  {selectedOrderForDetail.paymentMethod || selectedOrderForDetail.payment_method || 'Midtrans (Sandbox)'}
                </span>
              </div>
            </div>

            <div>
              <span className="font-bold text-slate-900 block mb-1.5">Barang Belanjaan:</span>
              <div className="border border-slate-200 rounded-lg overflow-hidden divide-y divide-slate-100">
                {(selectedOrderForDetail.items || []).map((item, i) => (
                  <div key={i} className="p-2.5 flex items-center justify-between">
                    <div>
                      <span className="font-medium text-slate-800 block">{item.name || item.product_name}</span>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-slate-500 text-[11px]">
                          {item.qty} x {formatRupiah(item.price)}
                        </span>
                        {item.isWholesale && (
                          <Badge variant="primary" size="sm">Grosir</Badge>
                        )}
                      </div>
                    </div>
                    <span className="font-mono font-bold text-slate-900">
                      {formatRupiah(item.subtotal)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 space-y-1 font-mono">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal Produk:</span>
                <span>{formatRupiah(selectedOrderForDetail.itemsSubtotal ?? selectedOrderForDetail.items_subtotal ?? 0)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Ongkos Kirim:</span>
                <span>{formatRupiah(selectedOrderForDetail.shippingCost ?? selectedOrderForDetail.shipping_cost ?? 0)}</span>
              </div>
              <div className="flex justify-between text-slate-900 font-bold border-t border-slate-200 pt-1 mt-1">
                <span>Total Pembayaran:</span>
                <span>{formatRupiah(selectedOrderForDetail.totalAmount ?? selectedOrderForDetail.total_amount ?? 0)}</span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
