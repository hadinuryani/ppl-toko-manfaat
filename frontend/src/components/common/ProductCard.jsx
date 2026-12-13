import { Plus, Package } from 'lucide-react';
import Badge from './Badge';
import { getImageUrl } from '../../utils/formatters';

/**
 * Minimalist Product Card Component (Modern Tokopedia / Shopee Pattern)
 * Menggunakan variabel tema Tailwind v4: text-secondary, bg-primary, border-primary
 */
export default function ProductCard({
  product,
  onAddToCart,
  onClick,
  inCartQty = 0,
  className = '',
}) {
  const {
    name = 'Produk ATK',
    category = 'Alat Tulis',
    price = 0,
    wholesalePrice = null,
    stock = 0,
    weight = 50,
    image = null,
  } = product || {};

  const wholesaleMin = product?.wholesaleMinQty || product?.minWholesaleQty;
  const isOutOfStock = stock <= 0;
  const hasWholesale = wholesalePrice && wholesaleMin && wholesalePrice < price;
  const isWholesaleAvailable = hasWholesale && stock >= wholesaleMin;

  const formatRupiah = (val) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  return (
    <div
      onClick={onClick}
      className={`group flex flex-col rounded-xl border border-slate-200 bg-white hover:border-[#356BF3] hover:shadow-xs transition-all duration-150 overflow-hidden cursor-pointer ${className}`}
    >
      {/* Product Image / Placeholder */}
      <div className="relative aspect-4/3 w-full bg-slate-50 border-b border-slate-100 flex items-center justify-center overflow-hidden">
        {getImageUrl(image) ? (
          <img
            src={getImageUrl(image)}
            alt={name}
            className="h-full w-full object-cover object-center group-hover:scale-105 transition-transform duration-200"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-slate-300">
            <Package className="w-9 h-9 stroke-[1.2]" />
            <span className="text-[11px] font-medium text-slate-400 mt-1">{category}</span>
          </div>
        )}

        {/* Out of Stock Badge (Only displayed when out of stock) */}
        {isOutOfStock && (
          <div className="absolute top-2 right-2">
            <Badge variant="danger" size="sm">Habis</Badge>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4">
        {/* Category & Weight */}
        <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
          <span className="uppercase font-semibold tracking-wider text-slate-500">{category}</span>
          <span className="font-mono">{weight}g</span>
        </div>

        {/* Title */}
        <h4 className="font-bold text-slate-900 text-sm line-clamp-2 leading-snug group-hover:text-secondary transition-colors min-h-[2.5rem]">
          {name}
        </h4>

        {/* Pricing & Action Bar (Modern Tokopedia / Shopee Pattern) */}
        <div className="mt-auto pt-3 border-t border-slate-100 flex items-end justify-between gap-2">
          {/* Left: Wholesale Tag & Price */}
          <div className="min-w-0">
            {isWholesaleAvailable ? (
              <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200/80 px-1.5 py-0.5 rounded inline-block mb-1">
                Grosir Tersedia
              </span>
            ) : (
              <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider mb-0.5">
                Harga
              </span>
            )}
            <div className="font-mono text-base font-black text-slate-950 tracking-tight leading-none">
              {formatRupiah(price)}
            </div>
          </div>

          {/* Right: Quick Action Button */}
          {isOutOfStock ? (
            <span className="text-[11px] font-bold text-slate-400 bg-slate-100 border border-slate-200 px-2 py-1 rounded-lg shrink-0 select-none">
              Habis
            </span>
          ) : (
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (onAddToCart) onAddToCart(product);
                }}
                title={inCartQty > 0 ? `Tambah lagi (${inCartQty} sudah di keranjang)` : "Tambah ke Keranjang"}
                aria-label={`Tambah ${name} ke Keranjang`}
                className="w-8 h-8 rounded-lg bg-[#356BF3] hover:bg-[#2563EB] active:scale-90 text-white flex items-center justify-center transition-all shadow-xs hover:shadow cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
              </button>
              {inCartQty > 0 && (
                <span
                  title={`${inCartQty} unit di keranjang`}
                  className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-slate-900 border border-white text-white font-mono text-[9px] font-bold flex items-center justify-center pointer-events-none shadow-xs animate-in zoom-in-50 duration-150"
                >
                  {inCartQty}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
