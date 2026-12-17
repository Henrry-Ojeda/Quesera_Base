import { useQuery } from '@tanstack/react-query';
import { DollarSign } from 'lucide-react';
import { apiClient } from '../api/client';
import { DataTable, type ColumnDef } from '../components/DataTable';
import type { RentabilidadLoteDto } from '../types';

export function CostosRentabilidadPage() {
  const { data: rows = [], isLoading } = useQuery<RentabilidadLoteDto[]>({
    queryKey: ['costos-rentabilidad'],
    queryFn: async () => (await apiClient.get('/costos/rentabilidad')).data,
  });

  const totalCosto = rows.reduce((a, r) => a + r.costoTotalUSD, 0);
  const totalIngreso = rows.reduce((a, r) => a + r.ingresoPotencialUSD, 0);
  const totalMargen = rows.reduce((a, r) => a + r.margenEstimadoUSD, 0);
  const pctGlobal = totalIngreso > 0 ? ((totalMargen / totalIngreso) * 100).toFixed(1) : '0.0';

  const columns: ColumnDef<RentabilidadLoteDto>[] = [
    { key: 'codigoLote', header: 'Lote', render: (r) => <span className="font-bold text-emerald-600">{r.codigoLote}</span> },
    { key: 'productoNombre', header: 'Producto', render: (r) => <span className="font-semibold">{r.productoNombre}</span> },
    { key: 'kgReales', header: 'Kg Prod.', align: 'right', render: (r) => `${r.kgReales} Kg` },
    { key: 'costoLecheUSD', header: 'Leche ($)', align: 'right', render: (r) => `$ ${r.costoLecheUSD.toFixed(2)}` },
    { key: 'costoInsumosUSD', header: 'Insumos ($)', align: 'right', render: (r) => `$ ${r.costoInsumosUSD.toFixed(2)}` },
    { key: 'costoManoObraUSD', header: 'M. Obra ($)', align: 'right', render: (r) => `$ ${r.costoManoObraUSD.toFixed(2)}` },
    { key: 'costoTotalUSD', header: 'Costo Total', align: 'right', render: (r) => <span className="font-bold">$ {r.costoTotalUSD.toFixed(2)}</span> },
    { key: 'costoPorKgUSD', header: 'Costo/Kg', align: 'right', render: (r) => `$ ${r.costoPorKgUSD.toFixed(2)}` },
    { key: 'precioVentaUSD', header: 'P. Venta/Kg', align: 'right', render: (r) => `$ ${r.precioVentaUSD.toFixed(2)}` },
    {
      key: 'margenEstimadoUSD',
      header: 'Margen Est.',
      align: 'right',
      render: (r) => (
        <span className={r.margenEstimadoUSD >= 0 ? 'font-extrabold text-emerald-600' : 'font-extrabold text-rose-600'}>
          $ {r.margenEstimadoUSD.toFixed(2)} ({r.margenPorcentaje}%)
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold flex items-center gap-2">
          <DollarSign className="w-6 h-6 text-emerald-600" /> Costos de Producción y Rentabilidad por Lote
        </h1>
        <p className="text-sm text-[var(--text-muted)]">Desglose financiero de materia prima, insumos, mano de obra y margen estimado por lote.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card-surface p-4">
          <div className="text-xs font-bold uppercase text-[var(--text-muted)]">Costo Total Lotes</div>
          <div className="text-2xl font-extrabold mt-1">$ {totalCosto.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
        </div>
        <div className="card-surface p-4">
          <div className="text-xs font-bold uppercase text-[var(--text-muted)]">Ingreso Potencial</div>
          <div className="text-2xl font-extrabold mt-1 text-sky-600">$ {totalIngreso.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
        </div>
        <div className="card-surface p-4">
          <div className="text-xs font-bold uppercase text-[var(--text-muted)]">Margen Bruto Estimado</div>
          <div className="text-2xl font-extrabold mt-1 text-emerald-600">
            $ {totalMargen.toLocaleString(undefined, { minimumFractionDigits: 2 })} ({pctGlobal}%)
          </div>
        </div>
      </div>

      <DataTable
        data={rows as unknown as Record<string, unknown>[]}
        columns={columns as unknown as ColumnDef<Record<string, unknown>>[]}
        isLoading={isLoading}
        exportFileName="Costos_Rentabilidad_Lotes"
        searchPlaceholder="Buscar por lote o producto..."
      />
    </div>
  );
}
