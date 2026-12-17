import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Truck, Plus, Edit2 } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '../api/client';
import { DataTable, type ColumnDef } from '../components/DataTable';
import { Modal } from '../components/Modal';
import type { RutaDto } from '../types';

export function RutasPage() {
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({ codigo: '', nombre: '', choferHabitual: '', zona: '', activo: true });
  const qc = useQueryClient();

  const { data: rutas = [], isLoading } = useQuery<RutaDto[]>({
    queryKey: ['rutas'],
    queryFn: async () => (await apiClient.get('/catalogos/rutas')).data,
  });

  const saveMut = useMutation({
    mutationFn: async () =>
      editId ? apiClient.put(`/catalogos/rutas/${editId}`, form) : apiClient.post('/catalogos/rutas', form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['rutas'] });
      setOpen(false);
      toast.success('Ruta guardada');
    },
  });

  const columns: ColumnDef<RutaDto>[] = [
    { key: 'codigo', header: 'Código', render: (r) => <span className="font-bold">{r.codigo}</span> },
    { key: 'nombre', header: 'Nombre de Ruta', render: (r) => <span className="font-semibold">{r.nombre}</span> },
    { key: 'choferHabitual', header: 'Chofer Habitual', render: (r) => r.choferHabitual || '—' },
    { key: 'zona', header: 'Zona', render: (r) => r.zona || '—' },
    {
      key: 'acciones',
      header: 'Editar',
      align: 'center',
      render: (r) => (
        <button
          type="button"
          onClick={() => {
            setEditId(r.id);
            setForm({ codigo: r.codigo, nombre: r.nombre, choferHabitual: r.choferHabitual || '', zona: r.zona || '', activo: r.activo });
            setOpen(true);
          }}
          className="btn-secondary h-8 px-2 text-xs"
          title="Editar ruta"
        >
          <Edit2 className="w-3.5 h-3.5" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2">
            <Truck className="w-6 h-6 text-emerald-600" /> Rutas de Recolección de Leche
          </h1>
          <p className="text-sm text-[var(--text-muted)]">Origen de la leche cruda que ingresa a análisis y producción.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditId(null);
            setForm({ codigo: '', nombre: '', choferHabitual: '', zona: '', activo: true });
            setOpen(true);
          }}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" /> Nueva Ruta
        </button>
      </div>

      <DataTable
        data={rutas as unknown as Record<string, unknown>[]}
        columns={columns as unknown as ColumnDef<Record<string, unknown>>[]}
        isLoading={isLoading}
        exportFileName="Rutas"
        searchPlaceholder="Buscar por código, ruta, chofer o zona..."
      />

      <Modal open={open} onClose={() => setOpen(false)} title={editId ? 'Editar Ruta' : 'Nueva Ruta'} maxWidth="max-w-md">
        <form onSubmit={(e) => { e.preventDefault(); saveMut.mutate(); }} className="space-y-3">
          <div><label className="text-xs font-semibold block mb-1">Código *</label><input required className="input-field" value={form.codigo} onChange={(e) => setForm({ ...form, codigo: e.target.value })} /></div>
          <div><label className="text-xs font-semibold block mb-1">Nombre *</label><input required className="input-field" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} /></div>
          <div><label className="text-xs font-semibold block mb-1">Chofer Habitual</label><input className="input-field" value={form.choferHabitual} onChange={(e) => setForm({ ...form, choferHabitual: e.target.value })} /></div>
          <div><label className="text-xs font-semibold block mb-1">Zona</label><input className="input-field" value={form.zona} onChange={(e) => setForm({ ...form, zona: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary">Cancelar</button>
            <button type="submit" className="btn-primary">Guardar</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
