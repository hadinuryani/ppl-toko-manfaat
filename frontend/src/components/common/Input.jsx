import React from 'react';

/**
 * Minimalist Form Input Component
 * Menggunakan variabel tema Tailwind v4: focus:border-primary, focus:ring-primary
 */
export default function Input({
  label,
  id,
  name,
  type = 'text',
  placeholder = '',
  value,
  onChange,
  error,
  helperText,
  required = false,
  disabled = false,
  icon: Icon = null,
  prefix = null,
  suffix = null,
  className = '',
  ...props
}) {
  const inputId = id || name || Math.random().toString(36).substr(2, 9);

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
        >
          {label}
          {required && <span className="text-rose-500 ml-1 font-bold">*</span>}
        </label>
      )}

      <div className="relative">
        {/* Leading Icon / Prefix */}
        {(Icon || prefix) && (
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            {Icon ? <Icon className={`w-4 h-4 ${error ? 'text-rose-500' : 'text-slate-400'}`} /> : <span className={`text-xs font-medium ${error ? 'text-rose-600' : 'text-slate-500'}`}>{prefix}</span>}
          </div>
        )}

        <input
          id={inputId}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          className={`block w-full rounded-lg border px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 transition-all duration-150
            ${Icon || prefix ? 'pl-9' : ''}
            ${suffix ? 'pr-12' : ''}
            ${error
              ? 'border-rose-500 bg-rose-50/30 text-rose-900 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 placeholder:text-rose-300'
              : 'border-slate-300 hover:border-slate-400 focus:border-[#356BF3] focus:ring-2 focus:ring-[#356BF3]/15 bg-white'
            }
            focus:outline-none disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed`}
          {...props}
        />

        {/* Trailing Suffix */}
        {suffix && (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
            <span className={`text-xs font-medium ${error ? 'text-rose-600' : 'text-slate-500'}`}>{suffix}</span>
          </div>
        )}
      </div>

      {error ? (
        <p className="mt-1.5 text-xs text-rose-600 font-medium flex items-center gap-1 animate-in fade-in slide-in-from-top-1 duration-150">
          <span>&bull;</span>
          <span>{error}</span>
        </p>
      ) : helperText ? (
        <p className="mt-1 text-xs text-slate-400">{helperText}</p>
      ) : null}
    </div>
  );
}
