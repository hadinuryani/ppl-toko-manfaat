import React from 'react';
import { Loader2 } from 'lucide-react';

/**
 * Minimalist Button Component
 * Menggunakan variabel tema Tailwind v4: bg-primary, bg-secondary, text-primary, dll.
 */
export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  isLoading = false,
  disabled = false,
  icon: Icon = null,
  iconPosition = 'left',
  type = 'button',
  onClick,
  ...props
}) {
  const baseStyles = 'inline-flex items-center justify-center transition-all duration-150 rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed select-none cursor-pointer touch-manipulation active:scale-[0.98]';

  const sizeStyles = {
    sm: 'text-xs px-3 sm:px-2.5 py-2 sm:py-1.5 gap-1.5 font-medium min-h-[36px] sm:min-h-0',
    md: 'text-sm px-4 sm:px-3.5 py-2.5 sm:py-2 gap-2 font-medium min-h-[40px] sm:min-h-0',
    lg: 'text-sm sm:text-base px-5 py-3 sm:py-2.5 gap-2.5 font-semibold min-h-[44px] sm:min-h-[40px]',
  };

  const variantStyles = {
    // Primary - Royal Cerulean Blue (#356BF3) Sesuai Tema Mockup Admin & Navigasi
    primary: 'bg-[#356BF3] hover:bg-[#2563EB] text-white font-semibold focus:ring-blue-400 border border-transparent shadow-xs',
    // Gold / Sunshine - Solid Vivid Accent
    gold: 'bg-[#F5A623] hover:bg-[#D97706] text-white font-bold focus:ring-amber-400 border border-transparent shadow-xs',
    // Secondary - Dark Royal Navy (#1F345F)
    secondary: 'bg-[#1F345F] hover:bg-[#16274B] text-white font-semibold focus:ring-slate-400 border border-[#172545] shadow-xs',
    // Accent - Solid Marigold Orange
    accent: 'bg-accent hover:bg-accent-hover text-white font-bold focus:ring-accent/50 border border-accent shadow-xs',
    // Outline - Solid Border Bersih
    outline: 'border border-slate-200 hover:border-[#356BF3] hover:text-[#356BF3] hover:bg-slate-50 text-slate-700 font-semibold focus:ring-blue-200',
    // Ghost
    ghost: 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 focus:ring-slate-200 border border-transparent font-semibold',
    // Danger
    danger: 'bg-rose-600 hover:bg-rose-700 text-white font-bold focus:ring-rose-400 border border-rose-700 shadow-xs',
    // Success
    success: 'bg-emerald-600 hover:bg-emerald-700 text-white font-bold focus:ring-emerald-400 border border-emerald-700 shadow-xs',
  };

  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      onClick={onClick}
      className={`${baseStyles} ${sizeStyles[size] || sizeStyles.md} ${variantStyles[variant] || variantStyles.primary} ${className}`}
      {...props}
    >
      {isLoading ? (
        <>
          <Loader2 className="w-3.5 h-3.5 animate-spin text-current" />
          <span>Memuat...</span>
        </>
      ) : (
        <>
          {Icon && iconPosition === 'left' && <Icon className="w-3.5 h-3.5 text-current shrink-0" />}
          {children}
          {Icon && iconPosition === 'right' && <Icon className="w-3.5 h-3.5 text-current shrink-0" />}
        </>
      )}
    </button>
  );
}
