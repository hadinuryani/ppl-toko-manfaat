/**
 * =============================================================================
 * HALAMAN: MASTER PRODUK & INVENTORI STOK (ProductsPage.jsx)
 * AKTOR: Pemilik Toko (Admin / Owner Toko Manfaat)
 * TIKET BACKLOG: [PPL-07] Pengelolaan Master Produk & Stok (CRUD Produk ATK)
 * =============================================================================
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  UploadCloud,
  Image,
  Package,
  X,
  Check,
} from 'lucide-react';
import {
  Button,
  Input,
  Table,
  Modal,
  ConfirmModal,
  useToast,
} from '../../components/common';
import { productService } from '../../service';
import { formatRupiah } from '../../utils/formatters';

export default function ProductsPage() {
  const toast = useToast();
  const fileInputRef = useRef(null);

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState(['Semua Kategori']);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua Kategori');

  // Muat Kategori Riil dari Database
  useEffect(() => {
    productService
      .getCategories()
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) {
          const names = res.map((c) => c.name);
          setCategories(['Semua Kategori', ...names]);
        }
      })
      .catch(() => {});
  }, []);

  // Sinkronisasi Master Produk dari API Backend Go MySQL (PPL-07)
  const refreshProducts = async () => {
    try {
      const data = await productService.getProducts({ status: 'all' });
      setProducts(Array.isArray(data) ? data : []);
    } catch {
      setProducts([]);
    }
  };

  useEffect(() => {
    refreshProducts();
    window.addEventListener('tm:products-updated', refreshProducts);
    return () => window.removeEventListener('tm:products-updated', refreshProducts);
  }, []);

  // Modal States
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState(null);
  const [imageInputMode, setImageInputMode] = useState('file'); // 'file' | 'url'

  // Form State
  const initialForm = {
    name: '',
    category: 'Buku & Kertas',
    sku: '',
    price: '',
    wholesaleMinQty: '',
    wholesalePrice: '',
    weight: '',
    stock: '',
    minStockAlert: '10',
    description: '',
    image: '',
  };
  const [formData, setFormData] = useState(initialForm);

  // Filter Data Produk
  const filteredProducts = products.filter((p) => {
    const matchSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase());
    const matchCategory =
      selectedCategory === 'Semua Kategori' || p.category === selectedCategory;

    return matchSearch && matchCategory;
  });

  // Modal Open Handlers
  const handleOpenAdd = () => {
    setEditingProduct(null);
    setFormData(initialForm);
    setImageInputMode('file');
    setFormModalOpen(true);
  };

  const handleOpenEdit = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      category: product.category,
      sku: product.sku,
      price: product.price,
      wholesaleMinQty: product.wholesaleMinQty,
      wholesalePrice: product.wholesalePrice,
      weight: product.weight,
      stock: product.stock,
      minStockAlert: product.minStockAlert,
      description: product.description || '',
      image: product.image || '',
    });
    setImageInputMode(product.image && product.image.startsWith('http') ? 'url' : 'file');
    setFormModalOpen(true);
  };

  // Handler Upload Gambar dari File Komputer (PPL-07)
  const handleImageFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      toast.error('Ukuran file foto melebihi 2MB. Silakan pilih foto dengan ukuran lebih kecil.', 'File Terlalu Besar');
      return;
    }

    try {
      // Coba upload file ke backend static storage (PPL-07)
      const uploadedUrl = await productService.uploadImage(file);
      if (uploadedUrl) {
        setFormData((prev) => ({ ...prev, image: uploadedUrl }));
        toast.success('Foto produk berhasil diunggah ke server!', 'Foto Terpilih');
        return;
      }
    } catch {
      // Fallback base64 lokal jika server offline
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      setFormData((prev) => ({ ...prev, image: event.target.result }));
      toast.success('Foto produk berhasil dipilih!', 'Foto Terpilih');
    };
    reader.onerror = () => {
      toast.error('Gagal membaca file gambar.', 'Error');
    };
    reader.readAsDataURL(file);
  };

  // Submit Tambah / Edit (PPL-07)
  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.sku.trim()) {
      toast.error('Nama produk dan SKU wajib diisi.');
      return;
    }

    const payload = {
      name: formData.name.trim(),
      category: formData.category,
      sku: formData.sku.trim(),
      price: Number(formData.price) || 0,
      wholesaleMinQty: Number(formData.wholesaleMinQty) || 0,
      wholesalePrice: Number(formData.wholesalePrice) || 0,
      weight: Number(formData.weight) || 100,
      stock: Number(formData.stock) || 0,
      minStockAlert: Number(formData.minStockAlert) || 10,
      description: formData.description,
      image: formData.image,
      status: editingProduct?.status || 'active',
    };

    if (editingProduct) {
      try {
        await productService.updateProduct(editingProduct.id, payload);
      } catch (err) {
        console.warn('Gagal update produk ke API, menggunakan fallback lokal:', err.message);
      }

      const updatedList = products.map((p) =>
        p.id === editingProduct.id ? { ...p, ...payload } : p
      );
      setProducts(updatedList);
      setStoredProducts(updatedList);
      toast.success(`Data produk "${formData.name}" berhasil diperbarui.`);
    } else {
      let createdProduct = null;
      try {
        createdProduct = await productService.createProduct(payload);
      } catch (err) {
        console.warn('Gagal create produk ke API, menggunakan fallback lokal:', err.message);
      }

      const newProduct = createdProduct || {
        id: `PRD-${String(products.length + 1).padStart(3, '0')}`,
        ...payload,
        salesHistory: { weekMinus2: 0, weekMinus1: 0, weekCurrent: 0 },
        status: 'active',
      };
      const updatedList = [newProduct, ...products];
      setProducts(updatedList);
      setStoredProducts(updatedList);
      toast.success(`Produk "${formData.name}" berhasil ditambahkan ke etalase.`);
    }

    setFormModalOpen(false);
  };

  // Handle Hapus Produk (PPL-07)
  const handleConfirmDelete = async () => {
    if (productToDelete) {
      try {
        await productService.deleteProduct(productToDelete.id);
      } catch (err) {
        console.warn('Gagal hapus produk di API, menggunakan fallback lokal:', err.message);
      }

      const updatedList = products.filter((p) => p.id !== productToDelete.id);
      setProducts(updatedList);
      setStoredProducts(updatedList);
      toast.success(`Produk "${productToDelete.name}" telah dihapus.`);
      setDeleteConfirmOpen(false);
      setProductToDelete(null);
    }
  };

  // Kolom Konfigurasi Table Bersih & Minimalis dengan Thumbnail Foto
  const tableColumns = [
    {
      header: 'Produk & SKU',
      render: (row) => (
        <div className="flex items-center gap-3 max-w-xs sm:max-w-sm">
          {/* Thumbnail Foto Produk */}
          <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
            {row.image ? (
              <img
                src={row.image}
                alt={row.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <Package className="w-5 h-5 text-slate-300 stroke-[1.5]" />
            )}
          </div>

          <div className="min-w-0">
            <span className="font-semibold text-slate-900 block text-xs leading-snug truncate">
              {row.name}
            </span>
            <div className="flex items-center gap-1.5 mt-0.5 text-[11px] font-mono text-slate-400">
              <span>{row.sku}</span>
              <span>&bull;</span>
              <span>{row.weight}g</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      header: 'Kategori',
      render: (row) => (
        <span className="text-xs text-slate-600 block whitespace-nowrap">
          {row.category}
        </span>
      ),
    },
    {
      header: 'Harga Eceran',
      align: 'right',
      render: (row) => (
        <span className="font-mono text-xs font-bold text-slate-900 block">
          {formatRupiah(row.price)}
        </span>
      ),
    },
    {
      header: 'Harga Grosir',
      align: 'right',
      render: (row) =>
        row.wholesalePrice && row.wholesaleMinQty && row.wholesalePrice < row.price ? (
          <div>
            <span className="font-mono text-xs font-bold text-slate-900 block">
              {formatRupiah(row.wholesalePrice)}
            </span>
            <span className="text-[10px] text-slate-400 block font-mono">
              &ge;{row.wholesaleMinQty} unit
            </span>
          </div>
        ) : (
          <span className="text-slate-400 text-xs italic font-normal">
            Eceran Saja
          </span>
        ),
    },
    {
      header: 'Sisa Stok',
      align: 'center',
      render: (row) => {
        const isCritical = row.stock <= row.minStockAlert;
        return (
          <div className="flex justify-center">
            {isCritical ? (
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#EA580C] bg-[#FFF6F2] border border-[#FED7AA] px-2.5 py-0.5 rounded-full shadow-2xs">
                <span className="w-1.5 h-1.5 rounded-full bg-[#EA580C] shrink-0" />
                {row.stock} unit
              </span>
            ) : (
              <span className="font-mono text-xs font-medium text-slate-600">
                {row.stock} unit
              </span>
            )}
          </div>
        );
      },
    },
    {
      header: 'Aksi',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => handleOpenEdit(row)}
            className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
            title="Ubah Produk"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setProductToDelete(row);
              setDeleteConfirmOpen(true);
            }}
            className="p-1.5 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
            title="Hapus Produk"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Clean Single Toolbar: Search, Kategori & Tombol Tambah */}
      <div className="bg-white p-3 rounded-xl border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-2.5">
        {/* Left: Search & Filter Kategori */}
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto flex-1">
          <div className="relative w-full sm:w-72">
            <input
              type="text"
              placeholder="Cari nama atau SKU..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 text-xs text-slate-800 placeholder:text-slate-400 pl-8 pr-3 py-2 rounded-lg border border-slate-200 focus:bg-white focus:border-primary outline-none transition-colors"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-slate-50 text-xs text-slate-700 px-3 py-2 rounded-lg border border-slate-200 focus:bg-white focus:border-primary outline-none cursor-pointer w-full sm:w-auto"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Right: Tombol Tambah Produk */}
        <Button
          variant="primary"
          size="sm"
          icon={Plus}
          onClick={handleOpenAdd}
          className="w-full sm:w-auto shrink-0"
        >
          <span>Tambah Produk</span>
        </Button>
      </div>

      {/* Data Table */}
      <Table
        columns={tableColumns}
        data={filteredProducts}
        emptyMessage="Tidak ada produk yang cocok dengan pencarian."
      />

      {/* Modal Tambah / Edit Produk */}
      <Modal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingProduct ? 'Ubah Data Produk' : 'Tambah Produk Baru'}
        subtitle="Data bobot gram digunakan untuk integrasi ongkir kurir ekspedisi"
        size="lg"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setFormModalOpen(false)}>
              Batal
            </Button>
            <Button variant="primary" size="sm" onClick={handleSaveProduct}>
              {editingProduct ? 'Simpan Perubahan' : 'Simpan Produk'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSaveProduct} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <Input
                label="Nama Produk ATK"
                required
                placeholder="Contoh: Buku Tulis Sinar Dunia 38 Lembar - Pack isi 10"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            {/* Upload Foto Produk */}
            <div className="sm:col-span-2 space-y-1.5 bg-slate-50/70 p-3 rounded-xl border border-slate-200/80">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Foto Produk ATK
                </label>
                <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setImageInputMode('file')}
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                      imageInputMode === 'file'
                        ? 'bg-[#356BF3] text-white'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    Upload File
                  </button>
                  <button
                    type="button"
                    onClick={() => setImageInputMode('url')}
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                      imageInputMode === 'url'
                        ? 'bg-[#356BF3] text-white'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    Tautan URL
                  </button>
                </div>
              </div>

              {formData.image ? (
                <div className="relative rounded-xl border border-slate-200 bg-white p-2.5 flex items-center gap-3">
                  <div className="w-16 h-16 rounded-lg bg-slate-50 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                    <img
                      src={formData.image}
                      alt="Preview Produk"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-1.5 text-emerald-700 text-xs font-semibold">
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      <span>Foto siap ditampilkan di katalog</span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Foto akan tampil di frame kartu etalase pembeli.
                    </p>
                    <div className="flex items-center gap-2 pt-0.5">
                      {imageInputMode === 'file' && (
                        <>
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="text-[11px] font-semibold text-[#356BF3] hover:underline cursor-pointer"
                          >
                            Ganti File
                          </button>
                          <span className="text-slate-300">&bull;</span>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, image: '' })}
                        className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                      >
                        Hapus Foto
                      </button>
                    </div>
                  </div>
                </div>
              ) : imageInputMode === 'file' ? (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-200 hover:border-[#356BF3] rounded-xl p-4 text-center cursor-pointer transition-colors bg-white hover:bg-blue-50/20 group"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleImageFileChange}
                    className="hidden"
                  />
                  <UploadCloud className="w-7 h-7 text-slate-400 group-hover:text-[#356BF3] mx-auto mb-1 transition-colors" />
                  <span className="text-xs font-bold text-slate-700 group-hover:text-[#356BF3] block transition-colors">
                    Pilih File Foto Produk dari Komputer
                  </span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    Format PNG, JPG, atau WEBP (Maksimal 2MB)
                  </span>
                </div>
              ) : (
                <div className="space-y-1">
                  <input
                    type="url"
                    placeholder="Masukkan URL foto: https://images.unsplash.com/... atau tautan gambar"
                    value={formData.image}
                    onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                    className="w-full bg-white text-xs text-slate-800 p-2 rounded-lg border border-slate-200 focus:border-[#356BF3] outline-none font-mono"
                  />
                  <span className="text-[10px] text-slate-400 block">
                    Tempelkan tautan langsung ke file gambar (JPG/PNG/WEBP)
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Kategori <span className="text-slate-400">*</span>
              </label>
              <select
                required
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full bg-white text-xs text-slate-800 px-3 py-2 rounded-lg border border-slate-200 focus:border-primary outline-none cursor-pointer"
              >
                {categories.filter((c) => c !== 'Semua Kategori').map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Input
                label="Kode SKU"
                required
                placeholder="BK-SIDU-38"
                value={formData.sku}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
              />
            </div>

            <div>
              <Input
                label="Harga Eceran (Rp)"
                type="number"
                required
                prefix="Rp"
                placeholder="36000"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
              />
            </div>

            <div>
              <Input
                label="Berat Paket (Gram)"
                type="number"
                required
                suffix="gram"
                placeholder="1200"
                value={formData.weight}
                onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
              />
            </div>

            <div>
              <Input
                label="Min. Beli Grosir"
                type="number"
                required
                suffix="unit"
                placeholder="5"
                value={formData.wholesaleMinQty}
                onChange={(e) =>
                  setFormData({ ...formData, wholesaleMinQty: e.target.value })
                }
              />
            </div>

            <div>
              <Input
                label="Harga Grosir per Unit"
                type="number"
                required
                prefix="Rp"
                placeholder="32500"
                value={formData.wholesalePrice}
                onChange={(e) =>
                  setFormData({ ...formData, wholesalePrice: e.target.value })
                }
              />
            </div>

            <div>
              <Input
                label="Jumlah Stok"
                type="number"
                required
                placeholder="20"
                value={formData.stock}
                onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
              />
            </div>

            <div>
              <Input
                label="Batas Stok Kritis"
                type="number"
                required
                placeholder="10"
                value={formData.minStockAlert}
                onChange={(e) =>
                  setFormData({ ...formData, minStockAlert: e.target.value })
                }
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Deskripsi Singkat
              </label>
              <textarea
                rows={2}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Spesifikasi bahan, isi pak, dll."
                className="w-full bg-white text-xs text-slate-800 p-2.5 rounded-lg border border-slate-200 focus:border-primary outline-none"
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Confirm Modal Hapus */}
      <ConfirmModal
        isOpen={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Hapus Produk"
        message={`Hapus produk "${productToDelete?.name}" dari katalog etalase?`}
        confirmText="Ya, Hapus"
        confirmVariant="primary"
        type="neutral"
      />
    </div>
  );
}
