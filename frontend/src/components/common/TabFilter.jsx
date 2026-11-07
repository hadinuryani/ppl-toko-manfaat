import React from 'react';

/**
 * Minimalist TabFilter Component
 * Menggunakan variabel tema Tailwind v4: bg-primary, border-primary, dll.
 */
export default function TabFilter({
  tabs = [],
  activeTab,
  onChange,
  className = '',
}) {
  return (
    <div className={`w-full overflow-x-auto pb-1 scrollbar-none ${className}`}>
      <div className="inline-flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg border border-slate-200/80">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs whitespace-nowrap transition-all duration-150 cursor-pointer select-none
                ${isActive
                  ? 'bg-primary text-slate-950 font-black shadow-xs border border-primary-dark'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white font-semibold'
                }`}
            >
              {Icon && (
                <Icon
                  className={`w-3.5 h-3.5 ${isActive ? 'text-slate-950 stroke-[2.4]' : 'text-slate-400'}`}
                />
              )}
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-black
                    ${isActive
                      ? 'bg-slate-950 text-primary'
                      : 'bg-slate-200 text-slate-700'
                    }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
