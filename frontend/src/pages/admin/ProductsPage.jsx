/**
 * =============================================================================
 * HALAMAN: MASTER PRODUK & INVENTORI STOK (ProductsPage.jsx)
 * AKTOR: Pemilik Toko (Admin / Owner Toko Manfaat)
 * TIKET BACKLOG: [PPL-07] Pengelolaan Master Produk & Stok (CRUD Produk ATK)
 * =============================================================================
 */

import { useState, useRef, useEffect } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  UploadCloud,
  Package,
  Check,
  Sparkles,
  X,
} from 'lucide-react';
import {
  Button,
  Input,
  Table,
  Modal,
  ConfirmModal,
  Pagination,
  useToast,
} from '../../components/common';
import { productService } from '../../service';
import { formatRupiah, getImageUrl } from '../../utils/formatters';

const ITEMS_PER_PAGE = 10;

export default function ProductsPage() {
  const toast = useToast();
  const fileInputRef = useRef(null);

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState(['Semua Kategori']);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua Kategori');
  const [currentPage, setCurrentPage] = useState(1);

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
  useEffect(() => {
    let isMounted = true;

    const loadProducts = async () => {
      try {
        const data = await productService.getProducts({ status: 'all' });
        if (isMounted) {
          setProducts(Array.isArray(data) ? data : []);
        }
      } catch {
        if (isMounted) {
          setProducts([]);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadProducts();
    window.addEventListener('tm:products-updated', loadProducts);
    return () => {
      isMounted = false;
      window.removeEventListener('tm:products-updated', loadProducts);
    };
  }, []);

  // Modal States
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState(null);
  const [imageInputMode, setImageInputMode] = useState('file'); // 'file' | 'url'
  const [imagePreviewError, setImagePreviewError] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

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

  const handleFieldChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (field === 'image') {
      setImagePreviewError(false);
    }
    if (formErrors[field]) {
      setFormErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  // Filter Data Produk & Paginasi
  const filteredProducts = products.filter((p) => {
    const matchSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase());
    const matchCategory =
      selectedCategory === 'Semua Kategori' || p.category === selectedCategory;

    return matchSearch && matchCategory;
  });

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedProducts = filteredProducts.slice(
    (safeCurrentPage - 1) * ITEMS_PER_PAGE,
    safeCurrentPage * ITEMS_PER_PAGE
  );

  // Modal Open Handlers
  const handleOpenAdd = () => {
    setEditingProduct(null);
    setFormData(initialForm);
    setFormErrors({});
    setImagePreviewError(false);
    setImageInputMode('file');
    setFormModalOpen(true);
  };

  const handleOpenEdit = (product) => {
    setEditingProduct(product);
    setFormErrors({});
    setImagePreviewError(false);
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

  // Generator SKU Cerdas (Hybrid: Otomatis tersusun namun tetap bebas diedit)
  const handleGenerateSku = () => {
    const categoryPrefixMap = {
      'Buku & Kertas': 'BK',
      'Alat Tulis (Pulpen & Pensil)': 'AT',
      'Alat Tulis': 'AT',
      'Berkas & Map Organizer': 'BM',
      'Organisasi & Arsip': 'BM',
      'Perekat & Lakban': 'PL',
      'Peralatan Sekolah & Meja': 'PS',
      'Kebutuhan Sekolah': 'PS',
      'Peralatan Kantor': 'PK',
      'Aksesoris & Lainnya': 'AK',
    };

    const prefix = categoryPrefixMap[formData.category] || 'ATK';
    const cleanName = formData.name.trim();

    let namePart = '';
    if (cleanName) {
      const words = cleanName
        .replace(/[^a-zA-Z0-9\s]/g, '')
        .split(/\s+/)
        .filter(Boolean);

      const parts = [];
      for (const w of words.slice(0, 4)) {
        if (/^\d+[a-zA-Z]*$/.test(w) || /^[a-zA-Z]+\d+$/.test(w)) {
          // Token angka/tipe varian (misal: '2B', '38', 'A4')
          parts.push(w.toUpperCase());
        } else {
          // Huruf awal suku kata
          parts.push(w[0].toUpperCase());
        }
      }
      namePart = parts.join('');
    }

    // Pastikan kode unik terhadap daftar produk yang ada
    let generated = '';
    let isDuplicate = true;
    let attempts = 0;

    while (isDuplicate && attempts < 30) {
      const randomSuffix = Math.floor(100 + Math.random() * 900);
      generated = namePart ? `${prefix}-${namePart}-${randomSuffix}` : `${prefix}-${randomSuffix}`;

      isDuplicate = products.some(
        (p) => p.sku && p.sku.toLowerCase() === generated.toLowerCase() && p.id !== editingProduct?.id
      );
      attempts++;
    }

    handleFieldChange('sku', generated);
    toast.info(`Kode SKU "${generated}" berhasil digenerate otomatis.`, 'SKU Otomatis');
  };

  // Handler Upload Gambar dari File Komputer (PPL-07)
  const handleImageFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      toast.error('Ukuran file foto melebihi 2MB. Silakan pilih foto dengan ukuran lebih kecil.', 'File Terlalu Besar');
      e.target.value = '';
      return;
    }

    setIsUploadingImage(true);
    try {
      const uploadedUrl = await productService.uploadImage(file);
      if (uploadedUrl) {
        setFormData((prev) => ({ ...prev, image: uploadedUrl }));
        setImagePreviewError(false);
        toast.success('Foto produk berhasil diunggah ke server!', 'Foto Terunggah');
      } else {
        toast.error('Server tidak mengembalikan URL foto yang valid.', 'Upload Gagal');
      }
    } catch (err) {
      const msg = err?.message || 'Gagal mengunggah file gambar ke server. Coba gunakan mode Tautan URL.';
      toast.error(msg, 'Upload Gagal');
    } finally {
      setIsUploadingImage(false);
      e.target.value = '';
    }
  };

  // Submit Tambah / Edit (PPL-07)
  const handleSaveProduct = async (e) => {
    e.preventDefault();
    const trimmedName = formData.name.trim();
    const trimmedSku = formData.sku.trim();
    const errors = {};

    if (!trimmedName) {
      errors.name = 'Nama produk ATK wajib diisi.';
    }

    if (!trimmedSku) {
      errors.sku = 'Kode SKU wajib diisi.';
    }

    const priceNum = Number(formData.price);
    if (!formData.price || isNaN(priceNum) || priceNum <= 0) {
      errors.price = 'Harga eceran harus berupa angka lebih dari 0.';
    }

    const weightNum = Number(formData.weight);
    if (!formData.weight || isNaN(weightNum) || weightNum <= 0) {
      errors.weight = 'Bobot paket wajib diisi (minimal 1 gram).';
    }

    const stockNum = Number(formData.stock);
    if (formData.stock === '' || isNaN(stockNum) || stockNum < 0) {
      errors.stock = 'Jumlah stok awal wajib diisi (minimal 0 unit).';
    }

    const wholesaleMin = Number(formData.wholesaleMinQty) || 0;
    const wholesalePriceNum = Number(formData.wholesalePrice) || 0;

    if (wholesaleMin > 0) {
      if (!formData.wholesalePrice || wholesalePriceNum <= 0) {
        errors.wholesalePrice = 'Harga grosir wajib diisi jika min. beli grosir diisi.';
      } else if (priceNum > 0 && wholesalePriceNum >= priceNum) {
        errors.wholesalePrice = 'Harga grosir harus lebih murah dari harga eceran.';
      }
    }

    // Validasi Duplikasi SKU di Klien
    if (trimmedSku && !errors.sku) {
      const isSkuDuplicate = products.some(
        (p) => p.sku && p.sku.toLowerCase() === trimmedSku.toLowerCase() && p.id !== editingProduct?.id
      );
      if (isSkuDuplicate) {
        errors.sku = `Kode SKU "${trimmedSku}" sudah terdaftar pada produk lain. Gunakan kode unik.`;
      }
    }

    // Validasi Duplikasi Nama Produk di Klien
    if (trimmedName && !errors.name) {
      const isNameDuplicate = products.some(
        (p) => p.name && p.name.toLowerCase() === trimmedName.toLowerCase() && p.id !== editingProduct?.id
      );
      if (isNameDuplicate) {
        errors.name = `Produk dengan nama "${trimmedName}" sudah ada di etalase toko.`;
      }
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      toast.error('Mohon lengkapi dan periksa input yang ditandai merah.', 'Form Belum Lengkap');
      return;
    }

    setFormErrors({});
    setIsSubmitting(true);

    const payload = {
      name: trimmedName,
      category: formData.category,
      sku: trimmedSku,
      price: priceNum,
      wholesaleMinQty: wholesaleMin,
      wholesalePrice: wholesalePriceNum,
      weight: weightNum,
      stock: stockNum,
      minStockAlert: Number(formData.minStockAlert) || 10,
      description: formData.description,
      image: formData.image,
      status: editingProduct?.status || 'active',
    };

    if (editingProduct) {
      try {
        await productService.updateProduct(editingProduct.id, payload);
        const updatedList = products.map((p) =>
          p.id === editingProduct.id ? { ...p, ...payload } : p
        );
        setProducts(updatedList);
        toast.success(`Data produk "${trimmedName}" berhasil diperbarui.`, 'Berhasil Disimpan');
        setFormModalOpen(false);
        window.dispatchEvent(new Event('tm:products-updated'));
      } catch (err) {
        console.error('Gagal update produk ke API:', err);
        const msg = err.response?.data?.message || err.message || 'Gagal memperbarui data produk di server.';
        toast.error(msg, 'Gagal Menyimpan');
      } finally {
        setIsSubmitting(false);
      }
    } else {
      try {
        const createdProduct = await productService.createProduct(payload);
        const newProduct = createdProduct || {
          id: `PRD-${String(products.length + 1).padStart(3, '0')}`,
          ...payload,
          salesHistory: { weekMinus2: 0, weekMinus1: 0, weekCurrent: 0 },
          status: 'active',
        };
        const updatedList = [newProduct, ...products];
        setProducts(updatedList);
        toast.success(`Produk "${trimmedName}" berhasil ditambahkan ke etalase.`, 'Produk Ditambahkan');
        setFormModalOpen(false);
        window.dispatchEvent(new Event('tm:products-updated'));
      } catch (err) {
        console.error('Gagal create produk ke API:', err);
        const msg = err.response?.data?.message || err.message || 'Gagal menambahkan produk baru ke server.';
        toast.error(msg, 'Gagal Menyimpan');
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  // Handle Hapus Produk (PPL-07)
  const handleConfirmDelete = async () => {
    if (productToDelete) {
      setIsDeleting(true);
      try {
        await productService.deleteProduct(productToDelete.id);
        const updatedList = products.filter((p) => p.id !== productToDelete.id);
        setProducts(updatedList);
        toast.success(`Produk "${productToDelete.name}" telah dihapus dari etalase.`, 'Produk Dihapus');
        setDeleteConfirmOpen(false);
        setProductToDelete(null);
        window.dispatchEvent(new Event('tm:products-updated'));
      } catch (err) {
        console.error('Gagal hapus produk di API:', err);
        const msg = err.response?.data?.message || err.message || 'Gagal menghapus produk dari server.';
        toast.error(msg, 'Gagal Menghapus');
      } finally {
        setIsDeleting(false);
      }
    }
  };

  // Kolom Konfigurasi Table Bersih & Minimalis dengan Thumbnail Foto
  const tableColumns = [
    {
      header: 'Produk & SKU',
      render: (row) => (
        <div className="flex items-center gap-3 max-w-full md:max-w-sm">
          {/* Thumbnail Foto Produk */}
          <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
            {row.image ? (
              <img
                src={getImageUrl(row.image)}
                alt={row.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <Package className="w-5 h-5 text-slate-300 stroke-[1.5]" />
            )}
          </div>

          <div className="min-w-0">
            <span className="font-semibold text-slate-900 block text-xs leading-snug line-clamp-2 md:truncate">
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
              id="product-search"
              name="search"
              type="text"
              placeholder="Cari nama atau SKU..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className={`w-full bg-slate-50 text-xs text-slate-800 placeholder:text-slate-400 pl-8 rounded-lg border border-slate-200 focus:bg-white focus:border-primary outline-none transition-colors py-2 ${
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

          <select
            id="product-category-filter"
            name="categoryFilter"
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setCurrentPage(1);
            }}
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
        data={paginatedProducts}
        isLoading={loading}
        emptyMessage="Tidak ada produk yang cocok dengan pencarian."
      />

      {!loading && filteredProducts.length > 0 && (
        <Pagination
          currentPage={safeCurrentPage}
          totalPages={totalPages}
          totalItems={filteredProducts.length}
          itemsPerPage={ITEMS_PER_PAGE}
          onPageChange={setCurrentPage}
        />
      )}

      {/* Modal Tambah / Edit Produk */}
      <Modal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingProduct ? 'Ubah Data Produk' : 'Tambah Produk Baru'}
        subtitle="Data bobot gram digunakan untuk integrasi ongkir kurir ekspedisi"
        size="lg"
        footer={
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setFormModalOpen(false)}
              disabled={isSubmitting}
            >
              Batal
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSaveProduct}
              isLoading={isSubmitting || isUploadingImage}
              disabled={isSubmitting || isUploadingImage}
            >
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
                onChange={(e) => handleFieldChange('name', e.target.value)}
                error={formErrors.name}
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

              {/* Input file selalu ter-mount agar tombol "Ganti File" dapat membuka dialog file */}
              <input
                key="product-image-file-input"
                id="product-image-file"
                name="imageFile"
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleImageFileChange}
                className="hidden"
              />

              {imageInputMode === 'url' ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      key="product-image-url-input"
                      id="product-image-url"
                      name="imageUrl"
                      type="url"
                      placeholder="Masukkan URL foto: https://images.unsplash.com/... atau tautan gambar"
                      value={formData.image || ''}
                      onChange={(e) => handleFieldChange('image', e.target.value)}
                      className="flex-1 bg-white text-xs text-slate-800 p-2 rounded-lg border border-slate-200 focus:border-[#356BF3] outline-none font-mono"
                    />
                    {formData.image && (
                      <button
                        type="button"
                        onClick={() => handleFieldChange('image', '')}
                        className="text-[11px] font-semibold text-rose-600 hover:underline px-2 py-1 shrink-0 cursor-pointer"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400 block">
                    Tempelkan atau ketik tautan langsung ke file gambar (JPG/PNG/WEBP)
                  </span>

                  {formData.image.trim() && (
                    <div className="relative rounded-xl border border-slate-200 bg-white p-2.5 flex items-center gap-3">
                      <div className="w-14 h-14 rounded-lg bg-slate-50 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                        {!imagePreviewError && /^(https?:\/\/|data:|\/)/i.test(formData.image.trim()) ? (
                          <img
                            src={getImageUrl(formData.image.trim())}
                            alt="Preview Produk"
                            onLoad={() => setImagePreviewError(false)}
                            onError={() => setImagePreviewError(true)}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Package className="w-5 h-5 text-slate-300 stroke-[1.5]" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        {!imagePreviewError && /^(https?:\/\/|data:|\/)/i.test(formData.image.trim()) ? (
                          <div className="flex items-center gap-1.5 text-emerald-700 text-xs font-semibold">
                            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                            <span>Foto siap ditampilkan di katalog</span>
                          </div>
                        ) : (
                          <p className="text-[11px] font-medium text-amber-600">
                            Menunggu tautan URL gambar yang lengkap dan dapat dimuat...
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : formData.image ? (
                <div className="relative rounded-xl border border-slate-200 bg-white p-2.5 flex items-center gap-3">
                  <div className="w-16 h-16 rounded-lg bg-slate-50 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                    <img
                      src={getImageUrl(formData.image)}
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
                      <button
                        type="button"
                        disabled={isUploadingImage}
                        onClick={() => fileInputRef.current?.click()}
                        className="text-[11px] font-semibold text-[#356BF3] hover:underline cursor-pointer disabled:opacity-50"
                      >
                        {isUploadingImage ? 'Mengunggah...' : 'Ganti File'}
                      </button>
                      <span className="text-slate-300">&bull;</span>
                      <button
                        type="button"
                        disabled={isUploadingImage}
                        onClick={() => handleFieldChange('image', '')}
                        className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer disabled:opacity-50"
                      >
                        Hapus Foto
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => !isUploadingImage && fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-200 hover:border-[#356BF3] rounded-xl p-4 text-center cursor-pointer transition-colors bg-white hover:bg-blue-50/20 group"
                >
                  <UploadCloud className="w-7 h-7 text-slate-400 group-hover:text-[#356BF3] mx-auto mb-1 transition-colors" />
                  <span className="text-xs font-bold text-slate-700 group-hover:text-[#356BF3] block transition-colors">
                    {isUploadingImage ? 'Mengunggah foto ke server...' : 'Pilih File Foto Produk dari Komputer'}
                  </span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    Format PNG, JPG, atau WEBP (Maksimal 2MB)
                  </span>
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="product-category"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
              >
                Kategori <span className="text-rose-500 font-bold">*</span>
              </label>
              <select
                id="product-category"
                name="category"
                required
                value={formData.category}
                onChange={(e) => handleFieldChange('category', e.target.value)}
                className="w-full bg-white text-xs text-slate-800 px-3 py-2 rounded-lg border border-slate-300 hover:border-slate-400 focus:border-[#356BF3] focus:ring-2 focus:ring-[#356BF3]/15 outline-none cursor-pointer transition-colors"
              >
                {categories.filter((c) => c !== 'Semua Kategori').map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Kode SKU <span className="text-rose-500 font-bold">*</span>
                </label>
                <button
                  type="button"
                  onClick={handleGenerateSku}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#356BF3] hover:text-[#2563EB] bg-blue-50 hover:bg-blue-100 px-2 py-0.5 rounded-md transition-colors cursor-pointer border border-blue-200/60 active:scale-95"
                  title="Generate kode unik otomatis berdasarkan kategori dan nama produk"
                >
                  <Sparkles className="w-3 h-3 text-[#356BF3]" />
                  <span>Generate Otomatis</span>
                </button>
              </div>
              <Input
                placeholder="BK-SIDU-38"
                value={formData.sku}
                onChange={(e) => handleFieldChange('sku', e.target.value.toUpperCase())}
                error={formErrors.sku}
                helperText="Bisa diisi manual sesuai barcode fisik atau klik 'Generate Otomatis'"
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
                onChange={(e) => handleFieldChange('price', e.target.value)}
                error={formErrors.price}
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
                onChange={(e) => handleFieldChange('weight', e.target.value)}
                error={formErrors.weight}
              />
            </div>

            <div>
              <Input
                label="Min. Beli Grosir"
                type="number"
                suffix="unit"
                placeholder="5"
                value={formData.wholesaleMinQty}
                onChange={(e) => handleFieldChange('wholesaleMinQty', e.target.value)}
                error={formErrors.wholesaleMinQty}
                helperText="Kosongkan jika produk hanya dijual eceran"
              />
            </div>

            <div>
              <Input
                label="Harga Grosir per Unit"
                type="number"
                prefix="Rp"
                placeholder="32500"
                value={formData.wholesalePrice}
                onChange={(e) => handleFieldChange('wholesalePrice', e.target.value)}
                error={formErrors.wholesalePrice}
                helperText="Wajib lebih murah dari harga eceran"
              />
            </div>

            <div>
              <Input
                label="Jumlah Stok"
                type="number"
                required
                placeholder="20"
                value={formData.stock}
                onChange={(e) => handleFieldChange('stock', e.target.value)}
                error={formErrors.stock}
              />
            </div>

            <div>
              <Input
                label="Batas Stok Kritis"
                type="number"
                required
                placeholder="10"
                value={formData.minStockAlert}
                onChange={(e) => handleFieldChange('minStockAlert', e.target.value)}
                error={formErrors.minStockAlert}
                helperText="Peringatan saat stok tersisa sedikit"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="product-description"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
              >
                Deskripsi Singkat
              </label>
              <textarea
                id="product-description"
                name="description"
                rows={2}
                value={formData.description}
                onChange={(e) => handleFieldChange('description', e.target.value)}
                placeholder="Spesifikasi bahan, isi pak, dll."
                className="w-full bg-white text-xs text-slate-800 p-2.5 rounded-lg border border-slate-300 hover:border-slate-400 focus:border-[#356BF3] focus:ring-2 focus:ring-[#356BF3]/15 outline-none transition-colors"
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
        isLoading={isDeleting}
        title="Hapus Produk"
        message={`Hapus produk "${productToDelete?.name}" dari katalog etalase? Tindakan ini tidak dapat dibatalkan.`}
        confirmText="Ya, Hapus"
        confirmVariant="danger"
        type="danger"
      />
    </div>
  );
}
