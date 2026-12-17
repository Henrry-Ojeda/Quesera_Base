import { useQuery } from '@tanstack/react-query';
import {
  Droplets, Factory, Gauge, Boxes, DollarSign, TrendingUp, AlertTriangle, CheckCircle2
} from 'lucide-react';
import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip, Legend } from 'chart.js';
import { apiClient } from '../api/client';
import type { DashboardResumenDto } from '../types';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

export function DashboardPage() {
  const { data, isLoading } = useQuery<DashboardResumenDto>({
    queryKey: ['dashboard-resumen'],
    queryFn: async () => (await apiClient.get('/dashboard/resumen')).data,
  });

  if (isLoading || !data) {
    return <div className="p-8 text-center text-[var(--text-muted)]">Cargando indicadores de planta...</div>;
  }

  const kpis = [
    {
      label: 'Leche Recibida (30d)',
      value: `${data.litrosRecibidosMes.toLocaleString()} L`,
      sub: `Disponible en planta: ${data.litrosDisponiblesPlanta.toLocaleString()} L`,
      icon: Droplets,
      color: 'text-sky-600 bg-sky-500/10',
    },
    {
      label: 'Producción (30d)',
      value: `${data.kgProducidosMes.toLocaleString()} Kg`,
      sub: `Rendimiento prom: ${data.rendimientoPromedioLtPorKg} Lt/Kg`,
      icon: Factory,
      color: 'text-emerald-600 bg-emerald-500/10',
    },
    {
      label: 'Stock Terminado',
      value: `${data.stockTerminadoTotalKg.toLocaleString()} Kg`,
      sub: `${data.lotesPendientesAprobacion} lote(s) por aprobar`,
      icon: Boxes,
      color: 'text-amber-600 bg-amber-500/10',
    },
    {
      label: 'Ventas (30d)',
      value: `$ ${data.ventasMesUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
      sub: `Margen bruto: $ ${data.margenBrutoMesUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
      icon: DollarSign,
      color: 'text-violet-600 bg-violet-500/10',
    },
  ];

  const chartData = {
    labels: data.produccionPorProducto.map((p) => p.producto),
    datasets: [
      {
        label: 'Kg Producidos',
        data: data.produccionPorProducto.map((p) => p.kgProducidos),
        backgroundColor: '#059669',
        borderRadius: 6,
      },
    ],
  };

  const pctOptima =
    data.litrosRecibidosMes > 0
      ? Math.round((data.litrosOptimosMes / data.litrosRecibidosMes) * 100)
      : 100;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Panel de Control — Planta Quesera</h1>
        <p className="text-sm text-[var(--text-muted)]">
          Resumen operativo de calidad de leche, producción por lotes, inventario y rentabilidad.
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="card-surface p-5 flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">{k.label}</div>
                <div className="text-2xl font-extrabold mt-1.5">{k.value}</div>
                <div className="text-xs text-[var(--text-muted)] mt-1">{k.sub}</div>
              </div>
              <div className={`p-2.5 rounded-xl ${k.color}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Calidad de Leche + Producción Chart + Alertas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card-surface p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-bold text-base">Producción por Producto (Kg)</h2>
              <p className="text-xs text-[var(--text-muted)]">Volumen acumulado por tipo de queso</p>
            </div>
            <Gauge className="w-4 h-4 text-[var(--text-muted)]" />
          </div>
          {data.produccionPorProducto.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-sm text-[var(--text-muted)]">
              Sin lotes registrados todavía.
            </div>
          ) : (
            <div className="h-64">
              <Bar
                data={chartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                }}
              />
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="card-surface p-5">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold text-sm">Calidad de Leche Recibida</h3>
              <TrendingUp className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="flex items-baseline justify-between text-xs mb-1.5">
              <span className="text-emerald-600 font-bold">Óptima: {data.litrosOptimosMes.toLocaleString()} L ({pctOptima}%)</span>
              <span className="text-amber-600 font-semibold">No Óptima: {data.litrosNoOptimosMes.toLocaleString()} L</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-amber-500/20 overflow-hidden">
              <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${pctOptima}%` }} />
            </div>
          </div>

          <div className="card-surface p-5">
            <h3 className="font-bold text-sm mb-3">Alertas de Planta</h3>
            {data.alertas.length === 0 ? (
              <div className="flex items-center gap-2 text-xs text-emerald-600">
                <CheckCircle2 className="w-4 h-4" /> Todo en orden. Sin alertas activas.
              </div>
            ) : (
              <div className="space-y-2.5">
                {data.alertas.map((a, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-lg text-xs border ${
                      a.tipo === 'danger'
                        ? 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
                        : 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    <div className="font-bold flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {a.titulo}
                    </div>
                    <div className="mt-0.5 opacity-90">{a.detalle}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
