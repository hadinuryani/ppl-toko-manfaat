import { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

// Create Context for Toast Notifications
const ToastContext = createContext(null);

/**
 * Toast Provider Component
 * Wrap your app with this provider to enable toast notifications anywhere.
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback(({
    type = 'info',
    title,
    message,
    duration = 4000,
  }) => {
    const id = Math.random().toString(36).substring(2, 9);
    const newToast = { id, type, title, message, duration };

    setToasts((prev) => [...prev, newToast]);

    if (duration > 0) {
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
    }

    return id;
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Helper shortcuts
  const toast = {
    success: (message, title = 'Berhasil') => addToast({ type: 'success', title, message }),
    error: (message, title = 'Terjadi Kesalahan') => addToast({ type: 'error', title, message }),
    warning: (message, title = 'Perhatian') => addToast({ type: 'warning', title, message }),
    info: (message, title = 'Informasi') => addToast({ type: 'info', title, message }),
    custom: addToast,
    remove: removeToast,
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </ToastContext.Provider>
  );
}

/**
 * Hook to consume toast notifications in any component
 * Example:
 * const toast = useToast();
 * toast.success('Produk ditambahkan ke keranjang!');
 */
// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

/**
 * Toast Container for positioning notifications (Top-Right Minimalist)
 */
export function ToastContainer({ toasts = [], onRemove }) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onRemove={() => onRemove(toast.id)} />
      ))}
    </div>
  );
}

/**
 * Individual Toast Item
 */
export function ToastItem({ toast, onRemove }) {
  const { type = 'info', title, message } = toast;

  const config = {
    success: {
      icon: CheckCircle2,
      iconColor: 'text-emerald-600',
      bgColor: 'bg-white',
      borderColor: 'border-emerald-200',
      badgeColor: 'bg-emerald-50 text-emerald-800',
    },
    error: {
      icon: AlertCircle,
      iconColor: 'text-rose-600',
      bgColor: 'bg-white',
      borderColor: 'border-rose-200',
      badgeColor: 'bg-rose-50 text-rose-800',
    },
    warning: {
      icon: AlertTriangle,
      iconColor: 'text-amber-600',
      bgColor: 'bg-white',
      borderColor: 'border-amber-200',
      badgeColor: 'bg-amber-50 text-amber-800',
    },
    info: {
      icon: Info,
      iconColor: 'text-[#173F70]',
      bgColor: 'bg-white',
      borderColor: 'border-slate-200',
      badgeColor: 'bg-[#173F70]/10 text-[#173F70]',
    },
  };

  const current = config[type] || config.info;
  const Icon = current.icon;

  return (
    <div
      role="alert"
      className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border shadow-lg transition-all duration-200 animate-in slide-in-from-top-2 ${current.bgColor} ${current.borderColor}`}
    >
      <div className="shrink-0 mt-0.5">
        <Icon className={`w-4 h-4 ${current.iconColor}`} />
      </div>

      <div className="flex-1 min-w-0">
        {title && (
          <h4 className="text-xs font-semibold text-slate-900 leading-tight">
            {title}
          </h4>
        )}
        {message && (
          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
            {message}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={onRemove}
        className="shrink-0 rounded p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
        title="Tutup Notifikasi"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export default ToastItem;

