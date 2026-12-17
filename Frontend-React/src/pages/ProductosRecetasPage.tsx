import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Package, Plus, Edit2, ListChecks, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '../api/client';
import { DataTable, type ColumnDef } from '../components/DataTable';
import { Modal } from '../components/Modal';
import { SearchableSelect } from '../components/SearchableSelect';
import type { InsumoDto, ProductoDto, RecetaItemDto } from '../types';

export function ProductosRecetasPage() {
  const [openProd, setOpenProd] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({
    codigo: '', nombre: '', categoria: 'Quesos Frescos', unidadMedida: 'Kg',
    litrosPorUnidadEsperado: '8.5', precioVentaUSD: '6.5', stockMinimo: '25', activo: true,
  });

  const [recetaProd, setRecetaProd] = useState<ProductoDto | null>(null);
  const [newInsumoId, setNewInsumoId] = useState<number | ''>('');
  const [newQty, setNewQty] = useState('');

  const qc = useQueryClient();

  const { data: productos = [], isLoading } = useQuery<ProductoDto[]>({
    queryKey: ['productos'],
    queryFn: async () => (await apiClient.get('/catalogos/productos')).data,
  });

  const { data: insumos = [] } = useQuery<InsumoDto[]>({
    queryKey: ['insumos'],
    queryFn: async () => (await apiClient.get('/catalogos/insumos')).data,
  });

  const { data: receta = [] } = useQuery<RecetaItemDto[]>({
    queryKey: ['receta', recetaProd?.id],
    enabled: !!recetaProd,
    queryFn: async () => (await apiClient.get(`/catalogos/productos/${recetaProd!.id}/receta`)).data,
  });

  const saveProdMut = useMutation({
    mutationFn: async () => {
      const payload = {
        ...form,
        litrosPorUnidadEsperado: Number(form.litrosPorUnidadEsperado),
        precioVentaUSD: Number(form.precioVentaUSD),
        stockMinimo: Number(form.stockMinimo),
      };
      return editId
        ? apiClient.put(`/catalogos/productos/${editId}`, payload)
        : apiClient.post('/catalogos/productos', payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['productos'] });
      setOpenProd(false);
      toast.success('Producto guardado');
    },
  });

  const saveRecetaMut = useMutation({
    mutationFn: async () =>
      apiClient.post('/catalogos/recetas', {
        productoId: recetaProd!.id,
        insumoId: Number(newInsumoId),
        cantidadPorUnidad: Number(newQty),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['receta', recetaProd?.id] });
      setNewInsumoId('');
      setNewQty('');
      toast.success('Insumo agregado a la receta');
    },
  });

  const delRecetaMut = useMutation({
    mutationFn: async (id: number) => apiClient.delete(`/catalogos/recetas/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['receta', recetaProd?.id] });
      toast.success('Insumo eliminado de la receta');
    },
  });

  const openEdit = (p: ProductoDto) => {
    setEditId(p.id);
    setForm({
      codigo: p.codigo,
      nombre: p.nombre,
      categoria: p.categoria,
      unidadMedida: p.unidadMedida,
      litrosPorUnidadEsperado: String(p.litrosPorUnidadEsperado),
      precioVentaUSD: String(p.precioVentaUSD),
      stockMinimo: String(p.stockMinimo),
      activo: p.activo,
    });
    setOpenProd(true);
  };

  const columns: ColumnDef<ProductoDto>[] = [
    { key: 'codigo', header: 'Código', render: (r) => <span className="font-bold">{r.codigo}</span> },
    { key: 'nombre', header: 'Producto', render: (r) => <span className="font-semibold">{r.nombre}</span> },
    {
      key: 'categoria',
      header: 'Categoría',
      render: (r) => (
        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[var(--bg-subtle)] text-[var(--text-main)]">
          {r.categoria}
        </span>
      ),
    },
    { key: 'litrosPorUnidadEsperado', header: 'Rend. Esperado', align: 'right', render: (r) => `${r.litrosPorUnidadEsperado} Lt/${r.unidadMedida}` },
    { key: 'precioVentaUSD', header: 'Precio Venta', align: 'right', render: (r) => <span className="font-semibold">$ {r.precioVentaUSD.toFixed(2)}</span> },
    {
      key: 'stockActual',
      header: 'Stock Actual',
      align: 'right',
      render: (r) => (
        <span className={`font-bold ${r.stockActual > 0 ? 'text-emerald-600' : 'text-[var(--text-muted)]'}`}>
          {r.stockActual} {r.unidadMedida}
        </span>
      ),
    },
    {
      key: 'acciones',
      header: 'Acciones',
      align: 'center',
      render: (r) => (
        <div className="flex items-center justify-center gap-1.5">
          <button type="button" onClick={() => setRecetaProd(r)} className="btn-secondary h-8 px-2.5 text-xs">
            <ListChecks className="w-3.5 h-3.5 text-emerald-600" /> Receta
          </button>
          <button type="button" onClick={() => openEdit(r)} className="btn-secondary h-8 px-2 text-xs" title="Editar producto">
            <Edit2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const conStock = productos.filter((p) => p.stockActual > 0).length;
  const stockTotalKg = productos.reduce((acc, p) => acc + p.stockActual, 0);
  const categoriasCount = new Set(productos.map((p) => p.categoria)).size;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2">
            <Package className="w-6 h-6 text-emerald-600" /> Productos y Recetas de Producción
          </h1>
          <p className="text-sm text-[var(--text-muted)]">Catálogo de quesos/subproductos, rendimiento esperado y fórmula de insumos por unidad.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditId(null);
            setForm({ codigo: '', nombre: '', categoria: 'Quesos Frescos', unidadMedida: 'Kg', litrosPorUnidadEsperado: '8.5', precioVentaUSD: '6.5', stockMinimo: '25', activo: true });
            setOpenProd(true);
          }}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" /> Nuevo Producto
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="kpi-card">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Total Productos</div>
          <div className="text-xl font-extrabold mt-1">{productos.length}</div>
        </div>
        <div className="kpi-card">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Con Existencia</div>
          <div className="text-xl font-extrabold mt-1 text-emerald-600">{conStock}</div>
        </div>
        <div className="kpi-card">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Stock Total</div>
          <div className="text-xl font-extrabold mt-1 text-sky-600">{stockTotalKg.toLocaleString()} Kg</div>
        </div>
        <div className="kpi-card">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Categorías</div>
          <div className="text-xl font-extrabold mt-1">{categoriasCount}</div>
        </div>
      </div>

      <DataTable
        data={productos as unknown as Record<string, unknown>[]}
        columns={columns as unknown as ColumnDef<Record<string, unknown>>[]}
        isLoading={isLoading}
        exportFileName="Productos"
        searchPlaceholder="Buscar por código, producto o categoría..."
      />

      <Modal open={openProd} onClose={() => setOpenProd(false)} title={editId ? 'Editar Producto' : 'Nuevo Producto'}>
        <form onSubmit={(e) => { e.preventDefault(); saveProdMut.mutate(); }} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-xs font-semibold block mb-1">Código *</label><input required className="input-field" value={form.codigo} onChange={(e) => setForm({ ...form, codigo: e.target.value })} /></div>
            <div><label className="text-xs font-semibold block mb-1">Categoría</label><input className="input-field" value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })} /></div>
          </div>
          <div><label className="text-xs font-semibold block mb-1">Nombre *</label><input required className="input-field" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} /></div>
          <div className="grid grid-cols-3 gap-3">
            <div><label className="text-xs font-semibold block mb-1">Lt / Kg Esperado</label><input type="number" step="0.01" required className="input-field" value={form.litrosPorUnidadEsperado} onChange={(e) => setForm({ ...form, litrosPorUnidadEsperado: e.target.value })} /></div>
            <div><label className="text-xs font-semibold block mb-1">Precio Venta ($)</label><input type="number" step="0.01" required className="input-field" value={form.precioVentaUSD} onChange={(e) => setForm({ ...form, precioVentaUSD: e.target.value })} /></div>
            <div><label className="text-xs font-semibold block mb-1">Stock Mínimo</label><input type="number" step="0.01" className="input-field" value={form.stockMinimo} onChange={(e) => setForm({ ...form, stockMinimo: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpenProd(false)} className="btn-secondary">Cancelar</button>
            <button type="submit" className="btn-primary">Guardar</button>
          </div>
        </form>
      </Modal>

      <Modal
        open={!!recetaProd}
        onClose={() => setRecetaProd(null)}
        title={`Receta de Insumos — ${recetaProd?.nombre}`}
        subtitle="Cantidad de cada insumo requerida para fabricar 1 Kg de producto."
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="sm:col-span-2">
              <SearchableSelect
                options={insumos.map((i) => ({ value: i.id, label: `${i.nombre} (${i.unidadMedida})`, sublabel: `$${i.costoUnitarioUSD}/${i.unidadMedida}` }))}
                value={newInsumoId}
                onChange={(v) => setNewInsumoId(Number(v))}
                placeholder="Seleccionar insumo..."
              />
            </div>
            <div className="flex gap-2">
              <input
                type="number"
                step="0.0001"
                placeholder="Cant/Kg"
                className="input-field"
                value={newQty}
                onChange={(e) => setNewQty(e.target.value)}
              />
              <button
                type="button"
                disabled={!newInsumoId || !newQty}
                onClick={() => saveRecetaMut.mutate()}
                className="btn-primary shrink-0"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="border border-[var(--border-color)] rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[var(--bg-table-head)] border-b border-[var(--border-table-head)] text-[var(--text-table-head)] uppercase">
                  <th className="px-3 py-2.5 text-left text-[11px] font-extrabold">Insumo</th>
                  <th className="px-3 py-2.5 text-right text-[11px] font-extrabold">Cant. / Kg</th>
                  <th className="px-3 py-2.5 text-right text-[11px] font-extrabold">Costo / Kg</th>
                  <th className="px-3 py-2.5"></th>
                </tr>
              </thead>
              <tbody>
                {receta.length === 0 ? (
                  <tr><td colSpan={4} className="p-4 text-center text-xs text-[var(--text-muted)]">Sin insumos configurados.</td></tr>
                ) : (
                  receta.map((item) => (
                    <tr key={item.id} className="border-b border-[var(--border-color)] last:border-b-0">
                      <td className="px-3 py-2 font-medium">{item.insumoNombre}</td>
                      <td className="px-3 py-2 text-right">{item.cantidadPorUnidad} {item.unidadMedida}</td>
                      <td className="px-3 py-2 text-right">$ {(item.cantidadPorUnidad * item.costoUnitarioUSD).toFixed(4)}</td>
                      <td className="px-3 py-2 text-right">
                        <button type="button" onClick={() => delRecetaMut.mutate(item.id)} className="text-rose-500 hover:text-rose-700 p-1">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </Modal>
    </div>
  );
}
