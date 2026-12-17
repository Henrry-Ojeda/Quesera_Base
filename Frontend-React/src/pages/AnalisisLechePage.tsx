import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, FlaskConical } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '../api/client';
import { DataTable, type ColumnDef } from '../components/DataTable';
import { Modal } from '../components/Modal';
import { SearchableSelect } from '../components/SearchableSelect';
import type { AnalisisLecheDto, RutaDto } from '../types';

const initialForm = {
  rutaId: '' as number | '',
  chofer: '',
  litros: '',
  costoLitroUSD: '0.44',
  acidez: '16.0',
  alcohol: 'Negativo',
  rezazurina: 'Azul (Grado 1)',
  grasa: '3.70',
  solidos: '8.60',
  densidad: '1.0305',
  lactosa: '4.60',
  temperatura: '6.5',
  puntoCongelacion: '-0.532',
  cloruro: '0.10',
  proteina: '3.30',
  aguaAdicionada: '0',
  solidosTotales: '12.30',
  observaciones: '',
};

export function AnalisisLechePage() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(initialForm);
  const qc = useQueryClient();

  const { data: analisis = [], isLoading } = useQuery<AnalisisLecheDto[]>({
    queryKey: ['analisis-leche'],
    queryFn: async () => (await apiClient.get('/analisis-leche')).data,
  });

  const { data: rutas = [] } = useQuery<RutaDto[]>({
    queryKey: ['rutas'],
    queryFn: async () => (await apiClient.get('/catalogos/rutas')).data,
  });

  const createMut = useMutation({
    mutationFn: async () => {
      const num = (v: string) => (v === '' ? null : Number(v));
      const { data } = await apiClient.post('/analisis-leche', {
        rutaId: Number(form.rutaId),
        chofer: form.chofer,
        litros: Number(form.litros),
        costoLitroUSD: Number(form.costoLitroUSD),
        acidez: num(form.acidez),
        alcohol: form.alcohol,
        rezazurina: form.rezazurina,
        grasa: num(form.grasa),
        solidos: num(form.solidos),
        densidad: num(form.densidad),
        lactosa: num(form.lactosa),
        temperatura: num(form.temperatura),
        puntoCongelacion: num(form.puntoCongelacion),
        cloruro: num(form.cloruro),
        proteina: num(form.proteina),
        aguaAdicionada: num(form.aguaAdicionada),
        solidosTotales: num(form.solidosTotales),
        observaciones: form.observaciones,
      });
      return data;
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['analisis-leche'] });
      qc.invalidateQueries({ queryKey: ['dashboard-resumen'] });
      setOpen(false);
      setForm(initialForm);
      if (res.alertas?.length > 0) {
        toast.warning(`Recepción ${res.codigoRecepcion} registrada (${res.estadoSugerido}): ${res.alertas.join('; ')}`);
      } else {
        toast.success(`Recepción ${res.codigoRecepcion} registrada como Leche Óptima`);
      }
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Error al registrar análisis'),
  });

  const columns: ColumnDef<AnalisisLecheDto>[] = [
    { key: 'codigoRecepcion', header: 'Código', render: (r) => <span className="font-bold">{r.codigoRecepcion}</span> },
    { key: 'fecha', header: 'Fecha', render: (r) => new Date(r.fecha).toLocaleDateString() },
    { key: 'rutaNombre', header: 'Ruta / Chofer', render: (r) => <div><div className="font-medium">{r.rutaNombre}</div><div className="text-xs text-[var(--text-muted)]">{r.chofer || '—'}</div></div> },
    { key: 'litros', header: 'Litros Recib.', align: 'right', render: (r) => `${r.litros.toLocaleString()} L` },
    { key: 'litrosDisponibles', header: 'Disponibles', align: 'right', render: (r) => <span className="font-bold text-sky-600">{r.litrosDisponibles.toLocaleString()} L</span> },
    { key: 'acidez', header: 'Acidez', align: 'right', render: (r) => r.acidez ?? '—' },
    { key: 'grasa', header: 'Grasa %', align: 'right', render: (r) => r.grasa ?? '—' },
    { key: 'proteina', header: 'Prot. %', align: 'right', render: (r) => r.proteina ?? '—' },
    { key: 'densidad', header: 'Densidad', align: 'right', render: (r) => r.densidad ?? '—' },
    {
      key: 'estadoLecheNombre',
      header: 'Clasificación',
      render: (r) => (
        <span
          className="px-2.5 py-1 rounded-full text-xs font-bold text-white"
          style={{ backgroundColor: r.estadoLecheColor }}
        >
          {r.estadoLecheNombre}
        </span>
      ),
    },
  ];

  const setField = (k: keyof typeof initialForm, v: string) => setForm((prev) => ({ ...prev, [k]: v }));

  const totalLitros = analisis.reduce((acc, a) => acc + a.litros, 0);
  const totalDisp = analisis.reduce((acc, a) => acc + a.litrosDisponibles, 0);
  const litrosOptimos = analisis
    .filter((a) => a.estadoLecheNombre?.toLowerCase().includes('óptima') && !a.estadoLecheNombre?.toLowerCase().includes('no'))
    .reduce((acc, a) => acc + a.litros, 0);
  const pctOptima = totalLitros > 0 ? Math.round((litrosOptimos / totalLitros) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2">
            <FlaskConical className="w-6 h-6 text-emerald-600" /> Análisis y Recepción de Leche
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Evaluación fisicoquímica automática contra los parámetros de calidad de la planta.
          </p>
        </div>
        <button type="button" onClick={() => setOpen(true)} className="btn-primary">
          <Plus className="w-4 h-4" /> Nuevo Análisis
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="kpi-card">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Recepciones</div>
          <div className="text-xl font-extrabold mt-1">{analisis.length}</div>
        </div>
        <div className="kpi-card">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Litros Recibidos</div>
          <div className="text-xl font-extrabold mt-1">{totalLitros.toLocaleString()} L</div>
        </div>
        <div className="kpi-card">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Disponibles en Planta</div>
          <div className="text-xl font-extrabold mt-1 text-sky-600">{totalDisp.toLocaleString()} L</div>
        </div>
        <div className="kpi-card">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Calidad Óptima</div>
          <div className="text-xl font-extrabold mt-1 text-emerald-600">{pctOptima}%</div>
        </div>
      </div>

      <DataTable
        data={analisis as unknown as Record<string, unknown>[]}
        columns={columns as unknown as ColumnDef<Record<string, unknown>>[]}
        isLoading={isLoading}
        exportFileName="Analisis_Leche"
        searchPlaceholder="Buscar por código, ruta o chofer..."
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Registrar Recepción y Análisis de Leche"
        subtitle="El sistema clasifica automáticamente en Leche Óptima, No Óptima o Ácida según tus parámetros."
        maxWidth="max-w-3xl"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMut.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold block mb-1">Ruta *</label>
              <SearchableSelect
                options={rutas.map((r) => ({ value: r.id, label: r.nombre, sublabel: r.choferHabitual }))}
                value={form.rutaId}
                onChange={(val) => {
                  const found = rutas.find((r) => r.id === Number(val));
                  setForm((p) => ({ ...p, rutaId: Number(val), chofer: found?.choferHabitual || p.chofer }));
                }}
                placeholder="Seleccionar ruta..."
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Chofer</label>
              <input className="input-field" value={form.chofer} onChange={(e) => setField('chofer', e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-semibold block mb-1">Litros *</label>
                <input type="number" step="0.01" required className="input-field" value={form.litros} onChange={(e) => setField('litros', e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">Costo/Lt $</label>
                <input type="number" step="0.001" required className="input-field" value={form.costoLitroUSD} onChange={(e) => setField('costoLitroUSD', e.target.value)} />
              </div>
            </div>
          </div>

          <div className="border-t border-[var(--border-color)] pt-3">
            <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2.5">
              Parámetros de Laboratorio (Lactoscan / Pruebas de Planta)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                ['acidez', 'Acidez (°D)'],
                ['grasa', 'Grasa (%)'],
                ['solidos', 'Sólidos NG (%)'],
                ['densidad', 'Densidad'],
                ['lactosa', 'Lactosa (%)'],
                ['temperatura', 'Temp (°C)'],
                ['puntoCongelacion', 'Pto. Cong.'],
                ['cloruro', 'Cloruro (%)'],
                ['proteina', 'Proteína (%)'],
                ['aguaAdicionada', 'Agua Adic. (%)'],
                ['solidosTotales', 'Sólidos Tot. (%)'],
              ].map(([key, label]) => (
                <div key={key}>
                  <label className="text-xs font-semibold block mb-1">{label}</label>
                  <input
                    type="number"
                    step="0.001"
                    className="input-field"
                    value={form[key as keyof typeof initialForm] as string}
                    onChange={(e) => setField(key as keyof typeof initialForm, e.target.value)}
                  />
                </div>
              ))}
              <div>
                <label className="text-xs font-semibold block mb-1">Prueba Alcohol</label>
                <SearchableSelect
                  options={[
                    { value: 'Negativo', label: 'Negativo' },
                    { value: 'Leve', label: 'Leve' },
                    { value: 'Positivo', label: 'Positivo' },
                  ]}
                  value={form.alcohol}
                  onChange={(v) => setField('alcohol', String(v))}
                  allowClear={false}
                />
              </div>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold block mb-1">Observaciones</label>
            <input className="input-field" value={form.observaciones} onChange={(e) => setField('observaciones', e.target.value)} />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary">Cancelar</button>
            <button type="submit" disabled={createMut.isPending || !form.rutaId} className="btn-primary">
              {createMut.isPending ? 'Evaluando...' : 'Guardar y Evaluar'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
