import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Beaker, Plus, ArrowUpDown, Edit2 } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '../api/client';
import { DataTable, type ColumnDef } from '../components/DataTable';
import { Modal } from '../components/Modal';
import { SearchableSelect } from '../components/SearchableSelect';
import type { InsumoDto } from '../types';

export function InsumosPage() {
  const [open, setOpen] = useState(false);
  const [soloStockBajo, setSoloStockBajo] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({ codigo: '', nombre: '', unidadMedida: 'Kg', stockActual: '0', stockMinimo: '10', costoUnitarioUSD: '1', activo: true });

  const [movInsumo, setMovInsumo] = useState<InsumoDto | null>(null);
  const [movForm, setMovForm] = useState({ tipoMovimiento: 'ENTRADA', cantidad: '', costoUnitarioUSD: '', observaciones: '' });

  const qc = useQueryClient();

  const { data: insumos = [], isLoading } = useQuery<InsumoDto[]>({
    queryKey: ['insumos'],
    queryFn: async () => (await apiClient.get('/catalogos/insumos')).data,
  });

  const saveMut = useMutation({
    mutationFn: async () => {
      const payload = {
        ...form,
        stockActual: Number(form.stockActual),
        stockMinimo: Number(form.stockMinimo),
        costoUnitarioUSD: Number(form.costoUnitarioUSD),
      };
      return editId ? apiClient.put(`/catalogos/insumos/${editId}`, payload) : apiClient.post('/catalogos/insumos', payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['insumos'] });
      setOpen(false);
      toast.success('Insumo guardado');
    },
  });

  const movMut = useMutation({
    mutationFn: async () =>
      apiClient.post('/catalogos/insumos/movimiento', {
        insumoId: movInsumo!.id,
        tipoMovimiento: movForm.tipoMovimiento,
        cantidad: Number(movForm.cantidad),
        costoUnitarioUSD: movForm.costoUnitarioUSD ? Number(movForm.costoUnitarioUSD) : null,
        observaciones: movForm.observaciones,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['insumos'] });
      qc.invalidateQueries({ queryKey: ['kardex-insumos'] });
      setMovInsumo(null);
      toast.success('Movimiento registrado en Kardex');
    },
  });

  const columns: ColumnDef<InsumoDto>[] = [
    { key: 'codigo', header: 'Código', render: (r) => <span className="font-bold">{r.codigo}</span> },
    { key: 'nombre', header: 'Insumo', render: (r) => <span className="font-semibold">{r.nombre}</span> },
    { key: 'unidadMedida', header: 'Unidad' },
    {
      key: 'stockActual',
      header: 'Stock Actual',
      align: 'right',
      render: (r) => (
        <span className={`font-bold ${r.stockActual <= r.stockMinimo ? 'text-rose-600' : 'text-emerald-600'}`}>
          {r.stockActual} {r.unidadMedida}
        </span>
      ),
    },
    { key: 'stockMinimo', header: 'Mínimo', align: 'right' },
    { key: 'costoUnitarioUSD', header: 'Costo Unit.', align: 'right', render: (r) => `$ ${r.costoUnitarioUSD.toFixed(4)}` },
    {
      key: 'acciones',
      header: 'Acciones',
      align: 'center',
      render: (r) => (
        <div className="flex items-center justify-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setMovInsumo(r);
              setMovForm({ tipoMovimiento: 'ENTRADA', cantidad: '', costoUnitarioUSD: String(r.costoUnitarioUSD), observaciones: '' });
            }}
            className="btn-secondary h-8 px-2.5 text-xs"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-emerald-600" /> Stock
          </button>
          <button
            type="button"
            onClick={() => {
              setEditId(r.id);
              setForm({
                codigo: r.codigo, nombre: r.nombre, unidadMedida: r.unidadMedida,
                stockActual: String(r.stockActual), stockMinimo: String(r.stockMinimo),
                costoUnitarioUSD: String(r.costoUnitarioUSD), activo: r.activo,
              });
              setOpen(true);
            }}
            className="btn-secondary h-8 px-2 text-xs"
            title="Editar insumo"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const stockBajoCount = insumos.filter((i) => i.stockActual <= i.stockMinimo).length;
  const valorTotal = insumos.reduce((acc, i) => acc + i.stockActual * i.costoUnitarioUSD, 0);
  const visibleInsumos = soloStockBajo ? insumos.filter((i) => i.stockActual <= i.stockMinimo) : insumos;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2">
            <Beaker className="w-6 h-6 text-emerald-600" /> Insumos de Planta
          </h1>
          <p className="text-sm text-[var(--text-muted)]">Cuajo, sal, cultivos, empaques y control de costos unitarios.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditId(null);
            setForm({ codigo: '', nombre: '', unidadMedida: 'Kg', stockActual: '0', stockMinimo: '10', costoUnitarioUSD: '1', activo: true });
            setOpen(true);
          }}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" /> Nuevo Insumo
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div
          onClick={() => setSoloStockBajo(false)}
          className={`kpi-card kpi-card-clickable ${!soloStockBajo ? 'ring-2 ring-emerald-500/30 border-emerald-500' : ''}`}
        >
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Total Insumos</div>
          <div className="text-xl font-extrabold mt-1">{insumos.length}</div>
        </div>
        <div
          onClick={() => setSoloStockBajo((v) => !v)}
          className={`kpi-card kpi-card-clickable ${soloStockBajo ? 'ring-2 ring-rose-500/35 border-rose-500' : ''}`}
        >
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Stock Bajo / Crítico</div>
          <div className={`text-xl font-extrabold mt-1 ${stockBajoCount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
            {stockBajoCount}
          </div>
        </div>
        <div className="kpi-card">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Valor Inventario Insumos</div>
          <div className="text-xl font-extrabold mt-1 text-sky-600">
            $ {valorTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      <DataTable
        data={visibleInsumos as unknown as Record<string, unknown>[]}
        columns={columns as unknown as ColumnDef<Record<string, unknown>>[]}
        isLoading={isLoading}
        exportFileName="Insumos"
        searchPlaceholder="Buscar por código, insumo o unidad..."
        headerActions={
          soloStockBajo ? (
            <button type="button" onClick={() => setSoloStockBajo(false)} className="btn-secondary text-xs">
              Mostrar todos
            </button>
          ) : undefined
        }
      />

      <Modal open={open} onClose={() => setOpen(false)} title={editId ? 'Editar Insumo' : 'Nuevo Insumo'}>
        <form onSubmit={(e) => { e.preventDefault(); saveMut.mutate(); }} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-xs font-semibold block mb-1">Código *</label><input required className="input-field" value={form.codigo} onChange={(e) => setForm({ ...form, codigo: e.target.value })} /></div>
            <div><label className="text-xs font-semibold block mb-1">Unidad *</label><input required className="input-field" value={form.unidadMedida} onChange={(e) => setForm({ ...form, unidadMedida: e.target.value })} /></div>
          </div>
          <div><label className="text-xs font-semibold block mb-1">Nombre *</label><input required className="input-field" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} /></div>
          <div className="grid grid-cols-3 gap-3">
            <div><label className="text-xs font-semibold block mb-1">Stock Actual</label><input type="number" step="0.001" className="input-field" value={form.stockActual} onChange={(e) => setForm({ ...form, stockActual: e.target.value })} /></div>
            <div><label className="text-xs font-semibold block mb-1">Stock Mínimo</label><input type="number" step="0.001" className="input-field" value={form.stockMinimo} onChange={(e) => setForm({ ...form, stockMinimo: e.target.value })} /></div>
            <div><label className="text-xs font-semibold block mb-1">Costo Unit. ($)</label><input type="number" step="0.0001" className="input-field" value={form.costoUnitarioUSD} onChange={(e) => setForm({ ...form, costoUnitarioUSD: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary">Cancelar</button>
            <button type="submit" className="btn-primary">Guardar</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!movInsumo} onClose={() => setMovInsumo(null)} title={`Movimiento de Stock — ${movInsumo?.nombre}`} maxWidth="max-w-md">
        <form onSubmit={(e) => { e.preventDefault(); movMut.mutate(); }} className="space-y-3">
          <div>
            <label className="text-xs font-semibold block mb-1">Tipo</label>
            <SearchableSelect
              options={[
                { value: 'ENTRADA', label: 'ENTRADA (Compra / Ingreso)' },
                { value: 'SALIDA', label: 'SALIDA (Merma / Retiro)' },
                { value: 'AJUSTE', label: 'AJUSTE (+/-)' },
              ]}
              value={movForm.tipoMovimiento}
              onChange={(v) => setMovForm({ ...movForm, tipoMovimiento: String(v) })}
              allowClear={false}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-xs font-semibold block mb-1">Cantidad *</label><input type="number" step="0.001" required className="input-field" value={movForm.cantidad} onChange={(e) => setMovForm({ ...movForm, cantidad: e.target.value })} /></div>
            <div><label className="text-xs font-semibold block mb-1">Costo Unit. ($)</label><input type="number" step="0.0001" className="input-field" value={movForm.costoUnitarioUSD} onChange={(e) => setMovForm({ ...movForm, costoUnitarioUSD: e.target.value })} /></div>
          </div>
          <div><label className="text-xs font-semibold block mb-1">Observaciones</label><input className="input-field" value={movForm.observaciones} onChange={(e) => setMovForm({ ...movForm, observaciones: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setMovInsumo(null)} className="btn-secondary">Cancelar</button>
            <button type="submit" className="btn-primary">Registrar</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
