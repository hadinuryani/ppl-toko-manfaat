import React, { useEffect } from 'react';
import { X, AlertTriangle, Info, CheckCircle2 } from 'lucide-react';
import Button from './Button';

/**
 * Minimalist Modal Dialog Component
 * Clean 1px border, subtle backdrop, smooth responsiveness.
 */
export default function Modal({
  isOpen = false,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = 'md',
  closeOnBackdrop = true,
  centered = false,
}) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e) => {
        if (e.key === 'Escape' && onClose) {
          onClose();
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = 'unset';
        window.removeEventListener('keydown', handleKeyDown);
      };
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sizeStyles = {
    sm: 'max-w-sm sm:max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-3xl',
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex ${
        centered
          ? 'items-center justify-center p-4'
          : 'items-end sm:items-center justify-center p-0 sm:p-4'
      } overflow-y-auto cursor-pointer`}
      onClick={closeOnBackdrop ? onClose : undefined}
    >
      {/* Subtle Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity pointer-events-none"
      />

      {/* Modal Dialog Box (Bottom Sheet on mobile if centered=false, Centered Alert if centered=true, Floating Box on desktop) */}
      <div
        className={`relative w-full ${sizeStyles[size] || sizeStyles.md} max-h-[92vh] sm:max-h-[88vh] ${
          centered
            ? 'rounded-2xl mx-auto my-auto'
            : 'rounded-t-2xl sm:rounded-xl my-0 sm:my-6'
        } bg-white border border-slate-200 shadow-2xl overflow-hidden z-10 flex flex-col ${
          centered
            ? 'animate-in zoom-in-95 fade-in duration-150'
            : 'animate-in slide-in-from-bottom-4 sm:slide-in-from-bottom-2 duration-200'
        } cursor-default`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Pull Indicator (only for bottom sheet mode) */}
        {!centered && (
          <div className="sm:hidden w-10 h-1 bg-slate-200 rounded-full mx-auto mt-2.5 mb-1 shrink-0" />
        )}

        {/* Header (Sticky Top) */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 bg-slate-50/80 shrink-0">
          <div>
            <h3 className="text-sm font-bold text-slate-900">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition-colors cursor-pointer"
            title="Tutup (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body (Scrollable) */}
        <div className="px-5 py-4 overflow-y-auto flex-1">
          {children}
        </div>

        {/* Footer (Sticky Bottom) */}
        {footer && (
          <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-5 py-3 bg-slate-50/80 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Minimalist Confirmation Modal Component
 * Useful for Delete, Cancel, or Submit confirmations
 */
export function ConfirmModal({
  isOpen = false,
  onClose,
  onConfirm,
  title = 'Konfirmasi Tindakan',
  message = 'Apakah Anda yakin ingin melanjutkan tindakan ini?',
  confirmText = 'Lanjutkan',
  cancelText = 'Batal',
  confirmVariant = 'danger',
  isLoading = false,
  type = 'warning', // 'warning' | 'danger' | 'info' | 'success'
  centered = true,
}) {
  const iconConfig = {
    neutral: { icon: AlertTriangle, color: 'text-slate-700 bg-slate-100 border-slate-200' },
    warning: { icon: AlertTriangle, color: 'text-amber-700 bg-amber-50 border-amber-200' },
    danger: { icon: AlertTriangle, color: 'text-rose-600 bg-rose-50 border-rose-200' },
    info: { icon: Info, color: 'text-blue-600 bg-blue-50 border-blue-200' },
    success: { icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
  };

  const IconComponent = iconConfig[type]?.icon || AlertTriangle;
  const colorClass = iconConfig[type]?.color || iconConfig.warning.color;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      title={title}
      centered={centered}
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose} disabled={isLoading}>
            {cancelText}
          </Button>
          <Button
            variant={confirmVariant}
            size="sm"
            onClick={onConfirm}
            isLoading={isLoading}
          >
            {confirmText}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3.5 py-1">
        <div className={`p-2 rounded-lg border shrink-0 ${colorClass}`}>
          <IconComponent className="w-5 h-5" />
        </div>
        <div className="text-xs text-slate-600 leading-relaxed pt-0.5">
          {message}
        </div>
      </div>
    </Modal>
  );
}
