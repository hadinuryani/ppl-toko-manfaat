/**
 * =============================================================================
 * CONTEXT: KERANJANG BELANJA & PESANAN PEMBELI (CartContext.jsx)
 * TIKET BACKLOG:
 * - [PPL-02] Keranjang Belanja (Shopping Cart) & Diskon Grosir Otomatis
 * - [PPL-04] Transaksi & Pembuatan Pesanan
 * - [PPL-05] Riwayat Pesanan Pembeli
 * =============================================================================
 */

import { createContext, useContext, useState, useEffect } from 'react';

const CartContext = createContext();

const CART_STORAGE_KEY = 'tm_cart_items';
const ORDERS_STORAGE_KEY = 'tm_customer_orders';

export function CartProvider({ children }) {
  // 1. State Keranjang Belanja (Tersimpan di LocalStorage)
  const [cartItems, setCartItems] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // 2. State Riwayat Pesanan Pembeli (Riil tanpa data dummy)
  const [orders, setOrders] = useState(() => {
    try {
      const saved = localStorage.getItem(ORDERS_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Sinkronisasi Cart ke LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch (e) {
      console.error('Gagal menyimpan keranjang:', e);
    }
  }, [cartItems]);

  // Sinkronisasi Orders ke LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch (e) {
      console.error('Gagal menyimpan pesanan:', e);
    }
  }, [orders]);

  // Tambah Produk ke Keranjang (Mendeteksi Tiering Harga Grosir Otomatis - Rule-Based & Capped by Stock)
  const addToCart = (product, quantity = 1) => {
    const currentStock = typeof product.stock === 'number' ? product.stock : 999;
    if (currentStock <= 0) return false;

    setCartItems((prevItems) => {
      const existingIndex = prevItems.findIndex((item) => item.id === product.id);
      const wholesaleMin = product.wholesaleMinQty || product.minWholesaleQty || 5;
      const wholesalePrice = product.wholesalePrice || product.price;

      if (existingIndex > -1) {
        const updated = [...prevItems];
        const maxStock = updated[existingIndex].stock ?? currentStock;
        const requestedQty = updated[existingIndex].qty + quantity;
        const newQty = Math.min(maxStock, requestedQty);
        const isWholesale = newQty >= wholesaleMin;
        const effectivePrice = isWholesale ? wholesalePrice : product.price;

        updated[existingIndex] = {
          ...updated[existingIndex],
          stock: maxStock,
          qty: newQty,
          isWholesale,
          effectivePrice,
          subtotal: effectivePrice * newQty,
        };
        return updated;
      } else {
        const newQty = Math.min(currentStock, quantity);
        const isWholesale = newQty >= wholesaleMin;
        const effectivePrice = isWholesale ? wholesalePrice : product.price;

        return [
          ...prevItems,
          {
            id: product.id,
            sku: product.sku || `SKU-${product.id}`,
            name: product.name,
            category: product.category,
            price: product.price,
            wholesalePrice,
            wholesaleMinQty: wholesaleMin,
            weight: product.weight || 100, // gram
            image: product.image || null,
            stock: currentStock,
            qty: newQty,
            isWholesale,
            effectivePrice,
            subtotal: effectivePrice * newQty,
          },
        ];
      }
    });
    return true;
  };

  // Update Kuantitas Barang (Dibatasi Maksimal Stok)
  const updateQuantity = (productId, newQty) => {
    if (newQty <= 0) {
      removeFromCart(productId);
      return;
    }

    setCartItems((prevItems) =>
      prevItems.map((item) => {
        if (item.id === productId) {
          const maxStock = typeof item.stock === 'number' ? item.stock : 999;
          const cappedQty = Math.min(maxStock, newQty);
          const isWholesale = cappedQty >= item.wholesaleMinQty;
          const effectivePrice = isWholesale ? item.wholesalePrice : item.price;
          return {
            ...item,
            qty: cappedQty,
            isWholesale,
            effectivePrice,
            subtotal: effectivePrice * cappedQty,
          };
        }
        return item;
      })
    );
  };

  // Hapus Produk dari Keranjang
  const removeFromCart = (productId) => {
    setCartItems((prev) => prev.filter((item) => item.id !== productId));
  };

  // Kosongkan Keranjang
  const clearCart = () => {
    setCartItems([]);
  };

  // Bersihkan cache pesanan lokal ketika akun berganti atau logout
  useEffect(() => {
    const handleAuthChange = () => {
      setOrders([]);
    };
    window.addEventListener('tm:auth-changed', handleAuthChange);
    return () => window.removeEventListener('tm:auth-changed', handleAuthChange);
  }, []);

  // Tambah Pesanan Baru (Setelah Pembayaran Berhasil)
  const addOrder = (newOrder) => {
    setOrders((prev) => [newOrder, ...prev]);
    clearCart();
  };

  // Update Status Pesanan Pembeli (misal: Konfirmasi Penerimaan Paket 'completed')
  const updateOrderStatus = (orderId, newStatus) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId || order.orderNumber === orderId
          ? { ...order, status: newStatus }
          : order
      )
    );
  };

  // Kalkulasi Ringkasan Keranjang
  const totalItems = cartItems.reduce((sum, item) => sum + item.qty, 0);
  const cartSubtotal = cartItems.reduce((sum, item) => sum + item.subtotal, 0);
  const totalWeight = cartItems.reduce((sum, item) => sum + (item.weight * item.qty), 0); // gram
  const normalSubtotal = cartItems.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const wholesaleDiscountTotal = Math.max(0, normalSubtotal - cartSubtotal);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        totalItems,
        cartSubtotal,
        totalWeight,
        normalSubtotal,
        wholesaleDiscountTotal,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        orders,
        addOrder,
        updateOrderStatus,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart harus digunakan di dalam CartProvider');
  }
  return context;
}

