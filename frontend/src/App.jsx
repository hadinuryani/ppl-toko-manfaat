import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import AppRoutes from './routes';
import { ToastProvider } from './components/common';
import { CartProvider } from './context/CartContext';

/**
 * Root Application Component
 * Terhubung ke React Router, Toast Provider, dan CartProvider
 */
export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <CartProvider>
          <AppRoutes />
        </CartProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
