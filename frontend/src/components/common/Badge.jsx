import React from 'react';

/**
 * Minimalist Badge Component
 * Menggunakan variabel tema Tailwind v4
 */
export default function Badge({
  children,
  variant = 'neutral',
  size = 'md',
  dot = false,
  className = '',
}) {
  const sizeStyles = {
    sm: 'text-[11px] px-2 py-0.5 font-medium tracking-tight',
    md: 'text-xs px-2.5 py-0.5 font-medium',
  };

  const variantStyles = {
    neutral: 'bg-slate-200 text-slate-800 border border-slate-300 font-semibold',
    // Solid Bright Gold Badge (100% Solid & Cerah)
    primary: 'bg-primary text-slate-950 border border-primary-dark font-black shadow-2xs',
    // Solid Royal Navy Badge
    secondary: 'bg-secondary text-white border border-secondary font-bold shadow-2xs',
    // Solid Marigold Accent
    accent: 'bg-accent text-white border border-amber-600 font-bold shadow-2xs',
    success: 'bg-emerald-600 text-white border border-emerald-700 font-semibold',
    warning: 'bg-amber-500 text-slate-950 border border-amber-600 font-bold',
    danger: 'bg-rose-600 text-white border border-rose-700 font-semibold',
    info: 'bg-sky-600 text-white border border-sky-700 font-semibold',
  };

  const dotColors = {
    neutral: 'bg-slate-600',
    primary: 'bg-slate-950',
    secondary: 'bg-white',
    accent: 'bg-white',
    success: 'bg-white',
    warning: 'bg-slate-950',
    danger: 'bg-white',
    info: 'bg-white',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md ${sizeStyles[size] || sizeStyles.md} ${variantStyles[variant] || variantStyles.neutral} ${className}`}
    >
      {dot && (
        <span
          className={`w-1.5 h-1.5 rounded-full ${dotColors[variant] || dotColors.neutral} shrink-0`}
        />
      )}
      {children}
    </span>
  );
}
