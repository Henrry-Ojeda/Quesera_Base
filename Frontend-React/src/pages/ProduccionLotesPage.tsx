import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Factory, Plus, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '../api/client';
import { DataTable, type ColumnDef } from '../components/DataTable';
import { Modal } from '../components/Modal';
import { SearchableSelect } from '../components/SearchableSelect';
import type { AnalisisLecheDto, LoteProduccionDto, ProductoDto } from '../types';

export function ProduccionLotesPage() {
  const [openCreate, setOpenCreate] = useState(false);
  const [soloPendientes, setSoloPendientes] = useState(false);
  const [approveLote, setApproveLote] = useState<LoteProduccionDto | null>(null);
  const [kgReales, setKgReales] = useState('');
  const [obsAprob, setObsAprob] = useState('');

  const [form, setForm] = useState({
    analisisLecheId: '' as number | '',
    productoId: '' as number | '',
    litrosUsados: '',
    costoManoObraUSD: '40',
    costoOtrosUSD: '15',
    observaciones: '',
  });

  const qc = useQueryClient();

  const { data: lotes = [], isLoading } = useQuery<LoteProduccionDto[]>({
    queryKey: ['lotes'],
    queryFn: async () => (await apiClient.get('/produccion/lotes')).data,
  });

  const { data: analisisDisp = [] } = useQuery<AnalisisLecheDto[]>({
    queryKey: ['analisis-disponibles'],
    queryFn: async () => (await apiClient.get('/analisis-leche?soloDisponibles=true')).data,
  });

  const { data: productos = [] } = useQuery<ProductoDto[]>({
    queryKey: ['productos'],
    queryFn: async () => (await apiClient.get('/catalogos/productos')).data,
  });

  const selectedAnalisis = analisisDisp.find((a) => a.id === Number(form.analisisLecheId));
  const selectedProd = productos.find((p) => p.id === Number(form.productoId));
  const litrosNum = Number(form.litrosUsados) || 0;
  const kgEstPreview =
    selectedProd && selectedProd.litrosPorUnidadEsperado > 0
      ? (litrosNum / selectedProd.litrosPorUnidadEsperado).toFixed(2)
      : '0.00';

  const createMut = useMutation({
    mutationFn: async () =>
      (
        await apiClient.post('/produccion/lotes', {
          analisisLecheId: Number(form.analisisLecheId),
          productoId: Number(form.productoId),
          litrosUsados: Number(form.litrosUsados),
          costoManoObraUSD: Number(form.costoManoObraUSD || 0),
          costoOtrosUSD: Number(form.costoOtrosUSD || 0),
          observaciones: form.observaciones,
        })
      ).data,
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['lotes'] });
      qc.invalidateQueries({ queryKey: ['analisis-disponibles'] });
      qc.invalidateQueries({ queryKey: ['inventario'] });
      qc.invalidateQueries({ queryKey: ['dashboard-resumen'] });
      setOpenCreate(false);
      setForm({ analisisLecheId: '', productoId: '', litrosUsados: '', costoManoObraUSD: '40', costoOtrosUSD: '15', observaciones: '' });
      toast.success(`Lote ${res.codigoLote} creado. Insumos y leche descontados automáticamente.`);
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Error al crear lote'),
  });

  const approveMut = useMutation({
    mutationFn: async () =>
      apiClient.post(`/produccion/lotes/${approveLote!.id}/aprobar`, {
        kgReales: Number(kgReales),
        observaciones: obsAprob || null,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lotes'] });
      qc.invalidateQueries({ queryKey: ['inventario'] });
      qc.invalidateQueries({ queryKey: ['dashboard-resumen'] });
      setApproveLote(null);
      setKgReales('');
      setObsAprob('');
      toast.success('Lote aprobado y contabilizado en inventario de producto terminado');
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Error al aprobar lote'),
  });

  const columns: ColumnDef<LoteProduccionDto>[] = [
    { key: 'codigoLote', header: 'Lote', render: (r) => <span className="font-bold text-emerald-600 dark:text-emerald-400">{r.codigoLote}</span> },
    { key: 'fechaProduccion', header: 'Fecha', render: (r) => new Date(r.fechaProduccion).toLocaleDateString() },
    { key: 'codigoRecepcion', header: 'Origen Leche', render: (r) => <div><div className="font-medium">{r.codigoRecepcion}</div><div className="text-xs text-[var(--text-muted)]">{r.rutaNombre}</div></div> },
    { key: 'productoNombre', header: 'Producto', render: (r) => <span className="font-semibold">{r.productoNombre}</span> },
    { key: 'litrosUsados', header: 'Litros', align: 'right', render: (r) => `${r.litrosUsados.toLocaleString()} L` },
    { key: 'kgEstimados', header: 'Est. Kg', align: 'right', render: (r) => `${r.kgEstimados} Kg` },
    { key: 'kgReales', header: 'Real Kg', align: 'right', render: (r) => (r.kgReales > 0 ? <span className="font-bold">{r.kgReales} Kg</span> : '—') },
    { key: 'rendimientoReal', header: 'Rend. (Lt/Kg)', align: 'right', render: (r) => (r.rendimientoReal > 0 ? `${r.rendimientoReal}` : '—') },
    { key: 'costoPorKgUSD', header: 'Costo/Kg', align: 'right', render: (r) => `$ ${r.costoPorKgUSD.toFixed(2)}` },
    {
      key: 'estado',
      header: 'Estado',
      render: (r) => (
        <span
          className={`px-2.5 py-1 rounded-full text-xs font-bold ${
            r.estado === 'APROBADO'
              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
              : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
          }`}
        >
          {r.estado === 'APROBADO' ? 'Aprobado' : 'Pendiente Cava'}
        </span>
      ),
    },
    {
      key: 'acciones',
      header: 'Acción',
      align: 'center',
      render: (r) =>
        r.estado !== 'APROBADO' ? (
          <button
            type="button"
            onClick={() => {
              setApproveLote(r);
              setKgReales(String(r.kgEstimados));
              setObsAprob('');
            }}
            className="btn-primary py-1 px-2.5 text-xs"
          >
            <CheckCircle className="w-3.5 h-3.5" /> Aprobar Peso
          </button>
        ) : (
          <span className="text-xs text-[var(--text-muted)]">Contabilizado</span>
        ),
    },
  ];

  const aprobados = lotes.filter((l) => l.estado === 'APROBADO').length;
  const pendientes = lotes.length - aprobados;
  const litrosProcesados = lotes.reduce((acc, l) => acc + l.litrosUsados, 0);
  const visibleLotes = soloPendientes ? lotes.filter((l) => l.estado !== 'APROBADO') : lotes;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2">
            <Factory className="w-6 h-6 text-emerald-600" /> Producción y Trazabilidad por Lotes
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Transforma leche analizada en lotes de queso trazables con consumo automático de receta y cálculo de rendimiento.
          </p>
        </div>
        <button type="button" onClick={() => setOpenCreate(true)} className="btn-primary">
          <Plus className="w-4 h-4" /> Nuevo Lote de Producción
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div
          onClick={() => setSoloPendientes(false)}
          className={`kpi-card kpi-card-clickable ${!soloPendientes ? 'ring-2 ring-emerald-500/30 border-emerald-500' : ''}`}
        >
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Total Lotes</div>
          <div className="text-xl font-extrabold mt-1">{lotes.length}</div>
        </div>
        <div className="kpi-card">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Aprobados</div>
          <div className="text-xl font-extrabold mt-1 text-emerald-600">{aprobados}</div>
        </div>
        <div
          onClick={() => setSoloPendientes((v) => !v)}
          className={`kpi-card kpi-card-clickable ${soloPendientes ? 'ring-2 ring-amber-500/35 border-amber-500' : ''}`}
        >
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Pendientes Cava</div>
          <div className={`text-xl font-extrabold mt-1 ${pendientes > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>{pendientes}</div>
        </div>
        <div className="kpi-card">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Litros Procesados</div>
          <div className="text-xl font-extrabold mt-1 text-sky-600">{litrosProcesados.toLocaleString()} L</div>
        </div>
      </div>

      <DataTable
        data={visibleLotes as unknown as Record<string, unknown>[]}
        columns={columns as unknown as ColumnDef<Record<string, unknown>>[]}
        isLoading={isLoading}
        exportFileName="Lotes_Produccion"
        searchPlaceholder="Buscar por lote, recepción o producto..."
        headerActions={
          soloPendientes ? (
            <button type="button" onClick={() => setSoloPendientes(false)} className="btn-secondary text-xs">
              Mostrar todos
            </button>
          ) : undefined
        }
      />

      {/* Modal Crear Lote */}
      <Modal
        open={openCreate}
        onClose={() => setOpenCreate(false)}
        title="Iniciar Nuevo Lote de Producción"
        subtitle="Descuenta litros del análisis seleccionado y descuenta insumos según la receta del producto."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMut.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <label className="text-xs font-semibold block mb-1">Recepción / Análisis de Leche Disponible *</label>
            <SearchableSelect
              options={analisisDisp.map((a) => ({
                value: a.id,
                label: `${a.codigoRecepcion} — ${a.rutaNombre} (${a.litrosDisponibles} L disp.)`,
                sublabel: `${a.estadoLecheNombre} · $${a.costoLitroUSD}/Lt`,
              }))}
              value={form.analisisLecheId}
              onChange={(v) => setForm((p) => ({ ...p, analisisLecheId: Number(v) }))}
              placeholder="Seleccionar leche disponible..."
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold block mb-1">Producto a Fabricar *</label>
              <SearchableSelect
                options={productos.map((p) => ({
                  value: p.id,
                  label: p.nombre,
                  sublabel: `Rend. esperado: ${p.litrosPorUnidadEsperado} Lt/${p.unidadMedida}`,
                }))}
                value={form.productoId}
                onChange={(v) => setForm((p) => ({ ...p, productoId: Number(v) }))}
                placeholder="Seleccionar queso/producto..."
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">
                Litros a Procesar * {selectedAnalisis && `(Máx: ${selectedAnalisis.litrosDisponibles} L)`}
              </label>
              <input
                type="number"
                step="0.01"
                required
                max={selectedAnalisis?.litrosDisponibles}
                className="input-field"
                value={form.litrosUsados}
                onChange={(e) => setForm((p) => ({ ...p, litrosUsados: e.target.value }))}
              />
            </div>
          </div>

          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between text-sm">
            <span>Producción estimada por receta:</span>
            <span className="font-extrabold text-emerald-700 dark:text-emerald-400">
              {kgEstPreview} {selectedProd?.unidadMedida || 'Kg'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold block mb-1">Costo Mano de Obra ($)</label>
              <input
                type="number"
                step="0.01"
                className="input-field"
                value={form.costoManoObraUSD}
                onChange={(e) => setForm((p) => ({ ...p, costoManoObraUSD: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Otros Costos Indirectos ($)</label>
              <input
                type="number"
                step="0.01"
                className="input-field"
                value={form.costoOtrosUSD}
                onChange={(e) => setForm((p) => ({ ...p, costoOtrosUSD: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold block mb-1">Observaciones de Tina / Proceso</label>
            <input
              className="input-field"
              value={form.observaciones}
              onChange={(e) => setForm((p) => ({ ...p, observaciones: e.target.value }))}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpenCreate(false)} className="btn-secondary">Cancelar</button>
            <button
              type="submit"
              disabled={createMut.isPending || !form.analisisLecheId || !form.productoId || !form.litrosUsados}
              className="btn-primary"
            >
              {createMut.isPending ? 'Procesando...' : 'Crear Lote'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Aprobar Peso Real */}
      <Modal
        open={!!approveLote}
        onClose={() => setApproveLote(null)}
        title={`Aprobar Peso Real — ${approveLote?.codigoLote}`}
        subtitle={`${approveLote?.productoNombre} · Litros usados: ${approveLote?.litrosUsados} L · Estimado: ${approveLote?.kgEstimados} Kg`}
        maxWidth="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            approveMut.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <label className="text-xs font-semibold block mb-1">Cantidad Real Obtenida (Kg) *</label>
            <input
              type="number"
              step="0.01"
              required
              className="input-field text-lg font-bold"
              value={kgReales}
              onChange={(e) => setKgReales(e.target.value)}
            />
            {approveLote && Number(kgReales) > 0 && (
              <div className="text-xs text-[var(--text-muted)] mt-1.5">
                Rendimiento real: <strong>{(approveLote.litrosUsados / Number(kgReales)).toFixed(2)} Lt/Kg</strong> ·
                Costo unitario: <strong>$ {(approveLote.costoTotalUSD / Number(kgReales)).toFixed(2)}/Kg</strong>
              </div>
            )}
          </div>
          <div>
            <label className="text-xs font-semibold block mb-1">Nota de Aprobación</label>
            <input className="input-field" value={obsAprob} onChange={(e) => setObsAprob(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setApproveLote(null)} className="btn-secondary">Cancelar</button>
            <button type="submit" disabled={approveMut.isPending} className="btn-primary">
              Confirmar y Contabilizar
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
