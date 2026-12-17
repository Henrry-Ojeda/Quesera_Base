import { useState, useMemo, useEffect, type ReactNode } from 'react';
import {
  FileSpreadsheet,
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  FolderOpen,
  Loader2,
} from 'lucide-react';
import * as XLSX from 'xlsx';

export interface ColumnDef<T> {
  key: string;
  header: string;
  render?: (row: T) => ReactNode;
  exportValue?: (row: T) => string | number;
  align?: 'left' | 'right' | 'center';
  sortable?: boolean;
  width?: string | number;
  minWidth?: string | number;
}

interface Props<T> {
  data: T[];
  columns: ColumnDef<T>[];
  searchPlaceholder?: string;
  searchFilter?: (row: T, term: string) => boolean;
  exportFileName?: string;
  emptyMessage?: string;
  headerActions?: ReactNode;
  isLoading?: boolean;
  pageSizeDefault?: number;
  footerContent?: (filteredData: T[]) => ReactNode;
}

export function DataTable<T extends Record<string, unknown>>({
  data,
  columns,
  searchPlaceholder = 'Buscar en tabla...',
  searchFilter,
  exportFileName,
  emptyMessage = 'No hay registros disponibles',
  headerActions,
  isLoading = false,
  pageSizeDefault = 10,
  footerContent,
}: Props<T>) {
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(pageSizeDefault);

  const filtered = useMemo(() => {
    if (!search.trim()) return data;
    const q = search.trim().toLowerCase();
    if (searchFilter) {
      return data.filter((row) => searchFilter(row, q));
    }
    return data.filter((row) =>
      Object.values(row).some((v) => v !== null && v !== undefined && String(v).toLowerCase().includes(q))
    );
  }, [data, search, searchFilter]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    return [...filtered].sort((a, b) => {
      const aVal = a[sortKey];
      const bVal = b[sortKey];
      if (aVal === bVal) return 0;
      if (aVal == null) return 1;
      if (bVal == null) return -1;
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
      }
      const res = String(aVal).localeCompare(String(bVal), 'es', { numeric: true, sensitivity: 'base' });
      return sortDirection === 'asc' ? res : -res;
    });
  }, [filtered, sortKey, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sorted.slice(start, start + pageSize);
  }, [sorted, currentPage, pageSize]);

  const handleSort = (col: ColumnDef<T>) => {
    if (col.sortable === false || col.key === 'acciones') return;
    if (sortKey === col.key) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(col.key);
      setSortDirection('asc');
    }
  };

  const handleExport = () => {
    if (!sorted.length) return;
    const rows = sorted.map((r) => {
      const obj: Record<string, unknown> = {};
      columns.forEach((c) => {
        if (c.key === 'acciones') return;
        obj[c.header] = c.exportValue ? c.exportValue(r) : r[c.key] ?? '';
      });
      return obj;
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Datos');
    XLSX.writeFile(wb, `${exportFileName || 'reporte'}.xlsx`);
  };

  return (
    <div className="card-surface p-5">
      {/* Barra de Búsqueda y Acciones — Estándar TrazaLac */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="relative w-full sm:w-80">
          <Search
            className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder={searchPlaceholder}
            className="input-field"
            style={{ paddingLeft: '36px', paddingRight: search ? '32px' : '12px' }}
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCurrentPage(1);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-rose-500 transition-colors p-0.5 cursor-pointer"
              title="Limpiar búsqueda"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {headerActions}
          {exportFileName && (
            <button
              type="button"
              onClick={handleExport}
              disabled={sorted.length === 0}
              className="btn-secondary text-xs"
              title="Exportar a Excel"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              Exportar
            </button>
          )}
        </div>
      </div>

      {/* Contenedor Tabla Responsive */}
      <div className="overflow-x-auto rounded-lg border border-[var(--border-color)]">
        {isLoading ? (
          <div className="py-12 text-center text-[var(--text-muted)] flex flex-col items-center gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
            <p className="text-sm font-medium m-0">Cargando información...</p>
          </div>
        ) : paginated.length === 0 ? (
          <div className="py-12 text-center text-[var(--text-muted)] flex flex-col items-center gap-1.5">
            <FolderOpen className="w-8 h-8 opacity-45" />
            <p className="text-sm font-semibold text-[var(--text-main)] m-0">{emptyMessage}</p>
            <p className="text-xs m-0">
              {search
                ? 'No hay datos que coincidan con los criterios de búsqueda.'
                : 'Agrega un nuevo registro para comenzar.'}
            </p>
          </div>
        ) : (
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-[var(--bg-table-head)] border-b-2 border-[var(--border-table-head)]">
                {columns.map((c) => {
                  const isSortable = c.sortable !== false && c.key !== 'acciones';
                  const isSorted = sortKey === c.key;
                  const justify =
                    c.align === 'right'
                      ? 'justify-end'
                      : c.align === 'center'
                      ? 'justify-center'
                      : 'justify-start';
                  return (
                    <th
                      key={c.key}
                      onClick={() => handleSort(c)}
                      style={{ width: c.width, minWidth: c.minWidth }}
                      className={`px-4 py-3 text-[11.5px] font-extrabold uppercase tracking-wider text-[var(--text-table-head)] whitespace-nowrap select-none ${
                        isSortable ? 'cursor-pointer hover:text-[var(--text-main)] transition-colors' : ''
                      } ${c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : 'text-left'}`}
                    >
                      <div className={`flex items-center gap-1.5 ${justify}`}>
                        <span>{c.header}</span>
                        {isSortable && (
                          <span className={isSorted ? 'text-emerald-600' : 'opacity-40'}>
                            {isSorted ? (
                              sortDirection === 'asc' ? (
                                <ArrowUp className="w-3.5 h-3.5" />
                              ) : (
                                <ArrowDown className="w-3.5 h-3.5" />
                              )
                            ) : (
                              <ArrowUpDown className="w-3 h-3" />
                            )}
                          </span>
                        )}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {paginated.map((row, idx) => (
                <tr
                  key={(row.id as string | number) ?? idx}
                  className="border-b border-[var(--border-color)] last:border-b-0 hover:bg-[var(--bg-table-hover)] transition-colors"
                >
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      style={{ width: c.width, minWidth: c.minWidth }}
                      className={`px-4 py-3.5 whitespace-nowrap align-middle text-[13px] ${
                        c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : 'text-left'
                      }`}
                    >
                      {c.render ? c.render(row) : String(row[c.key] ?? '—')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            {footerContent && (
              <tfoot className="bg-[var(--bg-table-head)] border-t-2 border-[var(--border-table-head)] font-bold text-xs">
                {footerContent(sorted)}
              </tfoot>
            )}
          </table>
        )}
      </div>

      {/* Paginación — Estándar TrazaLac */}
      {!isLoading && sorted.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3.5 mt-3 border-t border-[var(--border-color)] text-xs text-[var(--text-muted)]">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span>
              Mostrando <strong className="text-[var(--text-main)]">{Math.min(sorted.length, (currentPage - 1) * pageSize + 1)}</strong> a{' '}
              <strong className="text-[var(--text-main)]">{Math.min(sorted.length, currentPage * pageSize)}</strong> de{' '}
              <strong className="text-[var(--text-main)]">{sorted.length}</strong> registros
            </span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              aria-label="Registros por página"
              className="rounded-md border border-[var(--border-table-head)] bg-[var(--bg-card)] text-[var(--text-main)] h-8 px-2 text-xs font-medium outline-none focus:border-emerald-600 cursor-pointer"
            >
              <option value="10">10 por pág.</option>
              <option value="25">25 por pág.</option>
              <option value="50">50 por pág.</option>
              <option value="100">100 por pág.</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="btn-secondary h-8 px-2.5 text-xs"
              title="Página anterior"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-2.5 font-bold text-[var(--text-main)]">
              Página {currentPage} de {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="btn-secondary h-8 px-2.5 text-xs"
              title="Página siguiente"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
