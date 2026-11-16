import React from 'react';
import { Link, useLocation } from 'react-router-dom';

/**
 * Mobile Bottom Navigation Bar untuk Admin Toko Manfaat
 * Tampil khusus di layar mobile (< lg: 1024px) di bagian bawah layar.
 */
export default function AdminBottomNav({ menuItems = [] }) {
  const location = useLocation();
  const isActive = (path) => {
    if (path === '/') return location.pathname === '/' || location.pathname === '/catalog';
    return location.pathname.startsWith(path);
  };

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 lg:hidden shadow-[0_-4px_16px_rgba(0,0,0,0.04)]">
      <div className="grid grid-cols-5 h-16 max-w-lg mx-auto px-0.5">
        {menuItems.map((item) => {
          const active = isActive(item.path);
          const Icon = item.icon;

          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center justify-center gap-1 relative transition-all touch-manipulation active:scale-95 ${
                active
                  ? 'text-slate-950 font-black'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {/* Active Top Bar Indicator */}
              {active && (
                <span className="absolute top-0 w-8 h-1 bg-[#356BF3] rounded-full shadow-xs" />
              )}

              {/* Icon Container with subtle background when active */}
              <div
                className={`p-1 rounded-lg transition-all ${
                  active
                    ? 'bg-[#356BF3] text-white scale-105 shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                {Icon && (
                  <Icon
                    className={`w-5 h-5 ${
                      active ? 'stroke-[2.2]' : 'stroke-[1.8]'
                    }`}
                  />
                )}
              </div>

              {/* Text Label */}
              <span className={`text-[10px] tracking-tight leading-none truncate max-w-[70px] ${
                active ? 'text-[#356BF3] font-bold' : 'text-slate-500'
              }`}>
                {item.shortLabel || item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

