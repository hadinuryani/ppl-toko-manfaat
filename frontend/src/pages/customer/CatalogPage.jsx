/**
 * =============================================================================
 * HALAMAN: KATALOG PRODUK PEMBELI (CatalogPage.jsx)
 * AKTOR: Pembeli (Customer)
 * TIKET BACKLOG: [PPL-01] Katalog Produk & Filter 6 Kategori ATK
 * =============================================================================
 */

import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  ShoppingBag,
  Package,
  Plus,
  Minus,
  X,
} from 'lucide-react';
import { ProductCard, useToast, Button } from '../../components/common';
import { useCart } from '../../context/CartContext';
import { productService, authService } from '../../service';
import { formatRupiah, getImageUrl } from '../../utils/formatters';

export default function CatalogPage() {
  const toast = useToast();
  const { addToCart, cartItems } = useCart();
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [categoryList, setCategoryList] = useState(['Semua Kategori']);
  const [activeCategory, setActiveCategory] = useState('Semua Kategori');
  const searchQuery = searchParams.get('q') || '';
  const filterKey = `${activeCategory}::${searchQuery}`;
  const [loadedFilterKey, setLoadedFilterKey] = useState('');
  const loading = loadedFilterKey !== filterKey;

  // Ambil data kategori riil dari database (PPL-01)
  useEffect(() => {
    productService
      .getCategories()
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) {
          const names = res.map((c) => c.name);
          setCategoryList(['Semua Kategori', ...names]);
        }
      })
      .catch(() => {});
  }, []);

  // Quick View / Detail Modal State
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [modalQty, setModalQty] = useState(1);

  // Escape key & Scroll lock untuk Quick View Modal
  useEffect(() => {
    if (selectedProduct) {
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e) => {
        if (e.key === 'Escape') setSelectedProduct(null);
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = 'unset';
        window.removeEventListener('keydown', handleKeyDown);
      };
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [selectedProduct]);

  // Sinkronisasi Produk dari Backend API MySQL (PPL-01)
  useEffect(() => {
    let isMounted = true;

    const loadProducts = async () => {
      try {
        const data = await productService.getProducts({
          category: activeCategory,
          q: searchQuery,
        });
        if (isMounted) {
          setProducts(Array.isArray(data) ? data : []);
        }
      } catch {
        if (isMounted) {
          setProducts([]);
        }
      } finally {
        if (isMounted) {
          setLoadedFilterKey(filterKey);
        }
      }
    };

    loadProducts();

    window.addEventListener('tm:products-updated', loadProducts);
    return () => {
      isMounted = false;
      window.removeEventListener('tm:products-updated', loadProducts);
    };
  }, [activeCategory, searchQuery, filterKey]);

  const handleSearchChange = (val) => {
    if (val.trim()) {
      setSearchParams({ q: val }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  // Filter Produk berdasarkan Kategori & Pencarian
  const filteredProducts = products.filter((product) => {
    const matchCategory =
      activeCategory === 'Semua Kategori' || product.category === activeCategory;
    const matchSearch =
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchSearch;
  });

  const handleAddToCart = (product, qty = 1) => {
    if (authService.isAdmin()) {
      toast.warning('Akun Admin/Pemilik Toko tidak dapat membeli barang. Silakan login sebagai Pembeli (Customer).');
      return;
    }
    addToCart(product, qty);
    toast.success(`${qty}x ${product.name} dimasukkan ke keranjang.`);
    if (selectedProduct) setSelectedProduct(null);
  };

  const handleOpenDetail = (product) => {
    setSelectedProduct(product);
    setModalQty(1);
  };

  // Kalkulasi Grosir & Ketersediaan pada Modal Quick View
  const modalWholesaleMin = selectedProduct?.wholesaleMinQty || selectedProduct?.minWholesaleQty || 5;
  const modalHasWholesale = Boolean(
    selectedProduct &&
    selectedProduct.wholesalePrice &&
    selectedProduct.wholesalePrice < selectedProduct.price
  );
  const modalCanWholesale = Boolean(modalHasWholesale && selectedProduct && selectedProduct.stock >= modalWholesaleMin);
  const modalIsWholesaleActive = Boolean(modalHasWholesale && modalQty >= modalWholesaleMin);
  const modalUnitPrice = modalIsWholesaleActive
    ? selectedProduct.wholesalePrice
    : selectedProduct?.price || 0;
  const modalSubtotal = modalUnitPrice * modalQty;

  return (
    <div className="space-y-5">
      {/* Header & Search Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 pb-3">
        <div>
          <h1 className="text-base font-bold text-slate-900 tracking-tight">
            Katalog Produk
          </h1>
          <p className="text-xs text-slate-500">
            {loading ? 'Memuat katalog produk ATK...' : `${filteredProducts.length} produk ATK tersedia`}
            {!loading && searchQuery && (
              <span> untuk pencarian &quot;{searchQuery}&quot;</span>
            )}
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-72">
          <input
            type="text"
            placeholder="Cari nama atau SKU..."
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full bg-white text-xs text-slate-800 placeholder:text-slate-400 pl-8 pr-3 py-2 rounded-lg border border-slate-200 focus:border-[#356BF3] outline-none shadow-2xs transition-colors"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
        </div>
      </div>

      {/* Category Pills Filter */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {categoryList.map((cat) => {
          const active = activeCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Grid Produk */}
      {loading && products.length === 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-slate-200 bg-white overflow-hidden animate-pulse"
            >
              <div className="aspect-4/3 w-full bg-slate-100" />
              <div className="p-4 space-y-2.5">
                <div className="h-3 bg-slate-100 rounded w-1/2" />
                <div className="h-4 bg-slate-100 rounded w-4/5" />
                <div className="h-5 bg-slate-100 rounded w-2/3 mt-3" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="p-12 bg-white rounded-xl border border-slate-200 text-center space-y-2">
          <ShoppingBag className="w-8 h-8 text-slate-300 mx-auto" />
          <h3 className="text-xs font-bold text-slate-800">Produk tidak ditemukan</h3>
          <p className="text-xs text-slate-400">
            Coba ubah kata kunci pencarian atau kategori filter.
          </p>
          <button
            type="button"
            onClick={() => {
              handleSearchChange('');
              setActiveCategory('Semua Kategori');
            }}
            className="text-xs font-semibold text-[#356BF3] hover:underline cursor-pointer pt-1 inline-block"
          >
            Reset filter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {filteredProducts.map((product) => {
            const inCartItem = cartItems?.find((it) => it.id === product.id);
            const inCartQty = inCartItem?.qty || 0;

            return (
              <ProductCard
                key={product.id}
                product={product}
                inCartQty={inCartQty}
                onClick={() => handleOpenDetail(product)}
                onAddToCart={() => handleAddToCart(product, 1)}
              />
            );
          })}
        </div>
      )}

      {/* Modal Quick Detail Produk */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
          onClick={() => setSelectedProduct(null)}
        >
          {/* Backdrop */}
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity" />

          {/* Dialog Box */}
          <div
            className="relative bg-white rounded-t-2xl sm:rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg max-h-[92vh] sm:max-h-[88vh] overflow-hidden flex flex-col z-10 animate-in slide-in-from-bottom-4 sm:slide-in-from-bottom-2 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile Pull Indicator */}
            <div className="sm:hidden w-10 h-1 bg-slate-200 rounded-full mx-auto mt-2.5 mb-1 shrink-0" />

            {/* Modal Header (Sticky) */}
            <div className="p-4 border-b border-slate-100 flex items-start justify-between bg-slate-50/70 shrink-0">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                  {selectedProduct.category} &bull; {selectedProduct.sku}
                </span>
                <h3 className="text-sm font-bold text-slate-900">
                  {selectedProduct.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-200/50 cursor-pointer transition-colors"
                title="Tutup (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body (Scrollable) */}
            <div className="p-4 space-y-4 overflow-y-auto flex-1">
              <div className="flex flex-col sm:flex-row gap-3.5">
                {/* Frame Foto Produk */}
                <div className="w-full sm:w-32 h-32 rounded-xl bg-slate-50 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                  {getImageUrl(selectedProduct.image) ? (
                    <img
                      src={getImageUrl(selectedProduct.image)}
                      alt={selectedProduct.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-slate-300 p-2 text-center">
                      <Package className="w-8 h-8 stroke-[1.2]" />
                      <span className="text-[10px] text-slate-400 mt-1 font-medium">{selectedProduct.category}</span>
                    </div>
                  )}
                </div>

                <div className="flex-1">
                  <div className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-100 h-full">
                    {selectedProduct.description || 'Perlengkapan alat tulis kantor dan sekolah berkualitas dari Toko Manfaat.'}
                  </div>
                </div>
              </div>

              {/* Rincian Harga & Spesifikasi */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-2.5 rounded-lg border border-slate-100 bg-white">
                  <span className="text-[10px] text-slate-400 block">Harga Eceran</span>
                  <span className="font-mono text-sm font-bold text-slate-900">
                    {formatRupiah(selectedProduct.price)}
                  </span>
                </div>

                <div className={`p-2.5 rounded-lg border ${modalCanWholesale ? 'border-amber-200 bg-amber-50/50' : 'border-slate-100 bg-slate-50/50'}`}>
                  <span className={`text-[10px] font-semibold block ${modalCanWholesale ? 'text-amber-700' : 'text-slate-400'}`}>
                    Grosir &ge;{modalWholesaleMin} pcs
                  </span>
                  <span className={`font-mono text-sm font-bold ${modalCanWholesale ? 'text-amber-800' : 'text-slate-400 line-through'}`}>
                    {formatRupiah(selectedProduct.wholesalePrice)}
                  </span>
                  {!modalCanWholesale && modalHasWholesale && (
                    <span className="text-[9px] text-rose-500 block leading-tight mt-0.5">
                      Stok kurang untuk grosir
                    </span>
                  )}
                </div>

                <div className="p-2.5 rounded-lg border border-slate-100 bg-white">
                  <span className="text-[10px] text-slate-400 block">Bobot Produk</span>
                  <span className="font-mono text-xs font-semibold text-slate-700">
                    {selectedProduct.weight} gram / pcs
                  </span>
                </div>

                <div className="p-2.5 rounded-lg border border-slate-100 bg-white">
                  <span className="text-[10px] text-slate-400 block">Status Stok</span>
                  <span className={`text-xs font-semibold ${selectedProduct.stock <= 5 ? 'text-amber-600 font-bold' : 'text-slate-700'}`}>
                    {selectedProduct.stock > 0 ? `${selectedProduct.stock} unit tersedia` : 'Stok Habis'}
                  </span>
                </div>
              </div>

              {/* Pilihan Skema Pembelian (Eceran vs Grosir) */}
              {modalHasWholesale && (
                <div className="space-y-1.5 pt-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                    Pilihan Skema Pembelian:
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {/* Tombol Opsi Eceran */}
                    <button
                      type="button"
                      onClick={() => setModalQty(1)}
                      className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                        !modalIsWholesaleActive
                          ? 'border-[#356BF3] bg-blue-50/70 shadow-2xs'
                          : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-bold ${!modalIsWholesaleActive ? 'text-[#356BF3]' : 'text-slate-800'}`}>
                          Beli Eceran
                        </span>
                        {!modalIsWholesaleActive && (
                          <span className="text-[9px] font-bold text-[#356BF3] bg-blue-100 px-1 py-0.2 rounded">
                            Aktif
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-500 block mt-0.5 font-mono">
                        {formatRupiah(selectedProduct.price)} / unit
                      </span>
                    </button>

                    {/* Tombol Opsi Grosir */}
                    <button
                      type="button"
                      disabled={!modalCanWholesale}
                      onClick={() => modalCanWholesale && setModalQty(modalWholesaleMin)}
                      className={`p-2.5 rounded-lg border text-left transition-all relative ${
                        !modalCanWholesale
                          ? 'border-slate-200 bg-slate-100/80 opacity-60 cursor-not-allowed'
                          : modalIsWholesaleActive
                          ? 'border-amber-500 bg-amber-50/80 shadow-2xs'
                          : 'border-slate-200 bg-white hover:border-amber-300 hover:bg-amber-50/30 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-bold ${modalIsWholesaleActive ? 'text-amber-900' : 'text-slate-800'}`}>
                          Paket Grosir
                        </span>
                        {modalCanWholesale ? (
                          <span className="text-[9px] font-bold text-amber-800 bg-amber-100 px-1 py-0.2 rounded">
                            Hemat {formatRupiah(selectedProduct.price - selectedProduct.wholesalePrice)}/pcs
                          </span>
                        ) : (
                          <span className="text-[9px] font-semibold text-rose-600 bg-rose-50 px-1 py-0.2 rounded border border-rose-200">
                            Stok Kurang
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-amber-800 font-mono block mt-0.5">
                        {formatRupiah(selectedProduct.wholesalePrice)} (min. {modalWholesaleMin} pcs)
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Sticky Modal Footer (Selalu terlihat di HP & Desktop tanpa perlu scroll) */}
            <div className="p-4 border-t border-slate-100 bg-white shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[0_-4px_12px_rgba(0,0,0,0.03)]">
              <div>
                <span className="text-[10px] text-slate-400 block">
                  Total ({modalQty} unit):
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-base font-black text-slate-950">
                    {formatRupiah(modalSubtotal)}
                  </span>
                  {modalIsWholesaleActive && (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded">
                      Harga Grosir Aktif
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3">
                <div className="flex items-center border border-slate-200 rounded-lg bg-white overflow-hidden shadow-2xs">
                  <button
                    type="button"
                    onClick={() => setModalQty(Math.max(1, modalQty - 1))}
                    disabled={modalQty <= 1}
                    className="px-2.5 py-1.5 text-slate-500 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-3 py-1.5 font-mono text-xs font-bold text-slate-800 min-w-[32px] text-center">
                    {modalQty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setModalQty(Math.min(selectedProduct.stock, modalQty + 1))}
                    disabled={modalQty >= selectedProduct.stock}
                    className="px-2.5 py-1.5 text-slate-500 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                    title={modalQty >= selectedProduct.stock ? 'Maksimal stok tercapai' : 'Tambah 1'}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <Button
                  variant="primary"
                  size="sm"
                  disabled={selectedProduct.stock <= 0}
                  onClick={() => handleAddToCart(selectedProduct, modalQty)}
                  className="py-2 text-xs font-bold shrink-0 shadow-xs"
                >
                  Tambah ke Keranjang
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
