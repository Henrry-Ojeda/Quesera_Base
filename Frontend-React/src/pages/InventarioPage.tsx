import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Boxes, History } from 'lucide-react';
import { apiClient } from '../api/client';
import { DataTable, type ColumnDef } from '../components/DataTable';
import type { HistorialInsumoDto, InventarioProductoDto } from '../types';

export function InventarioPage() {
  const [tab, setTab] = useState<'terminado' | 'kardex'>('terminado');

  const { data: inventario = [], isLoading: loadingInv } = useQuery<InventarioProductoDto[]>({
    queryKey: ['inventario'],
    queryFn: async () => (await apiClient.get('/inventario')).data,
  });

  const { data: kardex = [], isLoading: loadingKardex } = useQuery<HistorialInsumoDto[]>({
    queryKey: ['kardex-insumos'],
    queryFn: async () => (await apiClient.get('/inventario/kardex-insumos')).data,
  });

  const colsInv: ColumnDef<InventarioProductoDto>[] = [
    { key: 'codigoLote', header: 'Lote', render: (r) => <span className="font-bold text-emerald-600">{r.codigoLote}</span> },
    { key: 'productoNombre', header: 'Producto', render: (r) => <div><div className="font-semibold">{r.productoNombre}</div><div className="text-xs text-[var(--text-muted)]">{r.productoCodigo}</div></div> },
    { key: 'estadoLecheNombre', header: 'Origen Leche' },
    { key: 'cantidadEstimada', header: 'Est. Kg', align: 'right' },
    { key: 'cantidadReal', header: 'Real Kg', align: 'right', render: (r) => (r.cantidadReal > 0 ? `${r.cantidadReal} Kg` : '—') },
    { key: 'stockDisponible', header: 'Disponible', align: 'right', render: (r) => <span className="font-extrabold text-sky-600">{r.stockDisponible} {r.unidadMedida}</span> },
    { key: 'costoPorKgUSD', header: 'Costo/Kg', align: 'right', render: (r) => `$ ${r.costoPorKgUSD.toFixed(2)}` },
    { key: 'fechaVencimiento', header: 'Vencimiento', render: (r) => (r.fechaVencimiento ? new Date(r.fechaVencimiento).toLocaleDateString() : '—') },
    {
      key: 'aprobado',
      header: 'Estado',
      render: (r) => (
        <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${r.aprobado ? 'bg-emerald-500/15 text-emerald-600' : 'bg-amber-500/15 text-amber-600'}`}>
          {r.aprobado ? 'Aprobado' : 'Por Aprobar'}
        </span>
      ),
    },
  ];

  const colsKardex: ColumnDef<HistorialInsumoDto>[] = [
    { key: 'fecha', header: 'Fecha', render: (r) => new Date(r.fecha).toLocaleString() },
    { key: 'insumoNombre', header: 'Insumo', render: (r) => <span className="font-semibold">{r.insumoNombre}</span> },
    { key: 'tipoMovimiento', header: 'Tipo', render: (r) => <span className="px-2 py-0.5 rounded text-xs font-bold bg-slate-500/15">{r.tipoMovimiento}</span> },
    { key: 'codigoLote', header: 'Lote', render: (r) => r.codigoLote || '—' },
    {
      key: 'cantidad',
      header: 'Cantidad',
      align: 'right',
      render: (r) => (
        <span className={r.cantidad < 0 ? 'text-rose-600 font-bold' : 'text-emerald-600 font-bold'}>
          {r.cantidad > 0 ? `+${r.cantidad}` : r.cantidad} {r.unidadMedida}
        </span>
      ),
    },
    { key: 'costoTotalUSD', header: 'Costo ($)', align: 'right', render: (r) => `$ ${r.costoTotalUSD.toFixed(2)}` },
    { key: 'observaciones', header: 'Observaciones' },
  ];

  const stockDispKg = inventario.reduce((acc, i) => acc + i.stockDisponible, 0);
  const pendientesAprob = inventario.filter((i) => !i.aprobado).length;
  const valorCava = inventario.reduce((acc, i) => acc + i.stockDisponible * i.costoPorKgUSD, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2">
            <Boxes className="w-6 h-6 text-emerald-600" /> Inventario de Cava y Kardex de Insumos
          </h1>
          <p className="text-sm text-[var(--text-muted)]">Control de stock por lote aprobado y movimientos históricos de insumos.</p>
        </div>

        <div className="flex rounded-lg border border-[var(--border-table-head)] bg-[var(--bg-card)] overflow-hidden">
          <button
            type="button"
            onClick={() => setTab('terminado')}
            className={`px-4 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer ${tab === 'terminado' ? 'bg-emerald-600 text-white' : 'text-[var(--text-main)] hover:bg-[var(--bg-subtle)]'}`}
          >
            <Boxes className="w-3.5 h-3.5" /> Producto Terminado
          </button>
          <button
            type="button"
            onClick={() => setTab('kardex')}
            className={`px-4 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer ${tab === 'kardex' ? 'bg-emerald-600 text-white' : 'text-[var(--text-main)] hover:bg-[var(--bg-subtle)]'}`}
          >
            <History className="w-3.5 h-3.5" /> Kardex Insumos
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="kpi-card">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Lotes en Inventario</div>
          <div className="text-xl font-extrabold mt-1">{inventario.length}</div>
        </div>
        <div className="kpi-card">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Stock Disponible</div>
          <div className="text-xl font-extrabold mt-1 text-sky-600">{stockDispKg.toLocaleString()} Kg</div>
        </div>
        <div className="kpi-card">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Por Aprobar</div>
          <div className={`text-xl font-extrabold mt-1 ${pendientesAprob > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>{pendientesAprob}</div>
        </div>
        <div className="kpi-card">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Valor en Cava</div>
          <div className="text-xl font-extrabold mt-1 text-emerald-600">$ {valorCava.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        </div>
      </div>

      {tab === 'terminado' ? (
        <DataTable
          data={inventario as unknown as Record<string, unknown>[]}
          columns={colsInv as unknown as ColumnDef<Record<string, unknown>>[]}
          isLoading={loadingInv}
          exportFileName="Inventario_Producto_Terminado"
          searchPlaceholder="Buscar por lote o producto..."
        />
      ) : (
        <DataTable
          data={kardex as unknown as Record<string, unknown>[]}
          columns={colsKardex as unknown as ColumnDef<Record<string, unknown>>[]}
          isLoading={loadingKardex}
          exportFileName="Kardex_Insumos"
          searchPlaceholder="Buscar por insumo, lote o tipo..."
        />
      )}
    </div>
  );
}
