import React from 'react';
import { Loader2, Inbox } from 'lucide-react';

/**
 * Modern Responsive Data Table Component
 * - Desktop (>= md): Layout tabular elegan dengan border 1px dan handling overflow.
 * - Mobile (< md): Murni otomatis responsif (Adaptive Cards) tanpa perlu tombol toggle manual.
 */
export default function Table({
  columns = [],
  data = [],
  isLoading = false,
  emptyMessage = 'Belum ada data tersedia.',
  className = '',
  renderMobileCard,
}) {
  // Klasifikasi peran kolom untuk transformasi otomatis ke kartu mobile
  const primaryCol = columns[0];
  const actionCol = columns.find(
    (col) =>
      col.header === 'Aksi' ||
      col.isAction ||
      (typeof col.header === 'string' && col.header.toLowerCase().includes('aksi'))
  );
  const detailCols = columns.filter(
    (col) => col !== primaryCol && col !== actionCol
  );

  return (
    <div className={`w-full space-y-3 ${className}`}>
      {/* 1. Mobile Adaptive Cards View (Murni otomatis tampil pada layar ponsel < md) */}
      <div className="block md:hidden space-y-3">
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="p-4 bg-white rounded-xl border border-slate-200 space-y-3 animate-pulse"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-slate-100 shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3.5 bg-slate-100 rounded w-3/4" />
                    <div className="h-2.5 bg-slate-100 rounded w-1/2" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                  <div className="h-8 bg-slate-50 rounded" />
                  <div className="h-8 bg-slate-50 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : data.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-2">
            <Inbox className="w-6 h-6 text-slate-300 stroke-[1.5] mx-auto" />
            <span className="text-xs text-slate-400 block">{emptyMessage}</span>
          </div>
        ) : (
          data.map((row, rowIdx) => {
            if (renderMobileCard) {
              return renderMobileCard(row, rowIdx);
            }

            return (
              <div
                key={row.id || rowIdx}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3 hover:border-slate-300 transition-colors"
              >
                {/* Header Kartu: Kolom Utama / Identitas Baris */}
                {primaryCol && (
                  <div className="min-w-0">
                    {primaryCol.render
                      ? primaryCol.render(row, rowIdx)
                      : primaryCol.accessor
                      ? row[primaryCol.accessor]
                      : null}
                  </div>
                )}

                {/* Body Kartu: Grid 2 Kolom untuk Info & Data Detail */}
                {detailCols.length > 0 && (
                  <div className="grid grid-cols-2 gap-2.5 pt-2.5 border-t border-slate-100 text-xs">
                    {detailCols.map((col, cIdx) => (
                      <div
                        key={cIdx}
                        className={`space-y-0.5 ${
                          col.mobileFull || col.colSpan === 'full' ? 'col-span-2' : ''
                        }`}
                      >
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                          {col.header}
                        </span>
                        <div className="text-slate-800 text-xs leading-snug">
                          {col.render
                            ? col.render(row, rowIdx)
                            : col.accessor
                            ? row[col.accessor]
                            : '-'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Footer Kartu: Tombol Aksi Cepat */}
                {actionCol && (
                  <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Aksi Cepat
                    </span>
                    <div className="shrink-0">
                      {actionCol.render
                        ? actionCol.render(row, rowIdx)
                        : actionCol.accessor
                        ? row[actionCol.accessor]
                        : null}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* 2. Desktop Standard Table View (Murni otomatis tampil pada layar desktop/tablet >= md) */}
      <div className="hidden md:block w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                {columns.map((col, idx) => (
                  <th
                    key={idx}
                    scope="col"
                    className={`px-4 py-3 whitespace-nowrap ${col.className || ''} ${
                      col.align === 'center'
                        ? 'text-center'
                        : col.align === 'right'
                        ? 'text-right'
                        : 'text-left'
                    }`}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-10 text-center text-slate-500">
                    <div className="flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-slate-500" />
                      <span className="text-xs">Memuat data...</span>
                    </div>
                  </td>
                </tr>
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-10 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <Inbox className="w-6 h-6 text-slate-300 stroke-[1.5]" />
                      <span className="text-xs">{emptyMessage}</span>
                    </div>
                  </td>
                </tr>
              ) : (
                data.map((row, rowIdx) => (
                  <tr
                    key={row.id || rowIdx}
                    className="hover:bg-slate-50/60 transition-colors"
                  >
                    {columns.map((col, colIdx) => (
                      <td
                        key={colIdx}
                        className={`px-4 py-3 text-slate-700 align-middle ${col.className || ''} ${
                          col.align === 'center'
                            ? 'text-center'
                            : col.align === 'right'
                            ? 'text-right'
                            : 'text-left'
                        }`}
                      >
                        {col.render
                          ? col.render(row, rowIdx)
                          : col.accessor
                          ? row[col.accessor]
                          : null}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
