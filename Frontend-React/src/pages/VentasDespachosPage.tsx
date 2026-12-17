import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ShoppingCart, Plus, Users, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '../api/client';
import { DataTable, type ColumnDef } from '../components/DataTable';
import { Modal } from '../components/Modal';
import { SearchableSelect } from '../components/SearchableSelect';
import type { ClienteDto, InventarioProductoDto, VentaDto } from '../types';

export function VentasDespachosPage() {
  const [tab, setTab] = useState<'ventas' | 'clientes'>('ventas');
  const [openVenta, setOpenVenta] = useState(false);
  const [openCliente, setOpenCliente] = useState(false);

  const [clienteId, setClienteId] = useState<number | ''>('');
  const [estadoVenta, setEstadoVenta] = useState('DESPACHADO');
  const [obsVenta, setObsVenta] = useState('');
  const [items, setItems] = useState<{ loteId: number; productoId: number; productoNombre: string; codigoLote: string; cantidadKg: number; precioUnitarioUSD: number; maxStock: number }[]>([]);
  const [selLoteId, setSelLoteId] = useState<number | ''>('');
  const [selQty, setSelQty] = useState('');
  const [selPrice, setSelPrice] = useState('');

  const [cliForm, setCliForm] = useState({ codigo: '', nombre: '', rifDocumento: '', telefono: '', direccion: '', tipoCliente: 'Mayorista', activo: true });

  const qc = useQueryClient();

  const { data: ventas = [], isLoading: loadingVentas } = useQuery<VentaDto[]>({
    queryKey: ['ventas'],
    queryFn: async () => (await apiClient.get('/ventas')).data,
  });

  const { data: clientes = [], isLoading: loadingClientes } = useQuery<ClienteDto[]>({
    queryKey: ['clientes'],
    queryFn: async () => (await apiClient.get('/catalogos/clientes')).data,
  });

  const { data: inventario = [] } = useQuery<InventarioProductoDto[]>({
    queryKey: ['inventario'],
    queryFn: async () => (await apiClient.get('/inventario')).data,
  });

  const lotesDisponibles = inventario.filter((i) => i.aprobado && i.stockDisponible > 0);

  const addItem = () => {
    const inv = lotesDisponibles.find((l) => l.loteId === Number(selLoteId));
    if (!inv || !selQty) return;
    const qty = Number(selQty);
    if (qty <= 0 || qty > inv.stockDisponible) {
      toast.error(`Cantidad inválida. Disponible: ${inv.stockDisponible} Kg`);
      return;
    }
    setItems((prev) => [
      ...prev,
      {
        loteId: inv.loteId,
        productoId: inv.productoId,
        productoNombre: inv.productoNombre,
        codigoLote: inv.codigoLote,
        cantidadKg: qty,
        precioUnitarioUSD: Number(selPrice || inv.precioVentaUSD),
        maxStock: inv.stockDisponible,
      },
    ]);
    setSelLoteId('');
    setSelQty('');
    setSelPrice('');
  };

  const createVentaMut = useMutation({
    mutationFn: async () =>
      (
        await apiClient.post('/ventas', {
          clienteId: Number(clienteId),
          estado: estadoVenta,
          observaciones: obsVenta,
          items: items.map((i) => ({
            productoId: i.productoId,
            loteId: i.loteId,
            cantidadKg: i.cantidadKg,
            precioUnitarioUSD: i.precioUnitarioUSD,
          })),
        })
      ).data,
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['ventas'] });
      qc.invalidateQueries({ queryKey: ['inventario'] });
      qc.invalidateQueries({ queryKey: ['dashboard-resumen'] });
      setOpenVenta(false);
      setItems([]);
      setClienteId('');
      setObsVenta('');
      toast.success(`Despacho ${res.numeroFactura} registrado y stock descontado del lote`);
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Error al registrar venta'),
  });

  const saveClienteMut = useMutation({
    mutationFn: async () => apiClient.post('/catalogos/clientes', cliForm),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['clientes'] });
      setOpenCliente(false);
      setCliForm({ codigo: '', nombre: '', rifDocumento: '', telefono: '', direccion: '', tipoCliente: 'Mayorista', activo: true });
      toast.success('Cliente guardado');
    },
  });

  const estadoMut = useMutation({
    mutationFn: async ({ id, estado }: { id: number; estado: string }) =>
      apiClient.patch(`/ventas/${id}/estado`, { estado }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ventas'] });
      toast.success('Estado actualizado');
    },
  });

  const colsVentas: ColumnDef<VentaDto>[] = [
    { key: 'numeroFactura', header: 'Factura / Despacho', render: (r) => <span className="font-bold text-emerald-600">{r.numeroFactura}</span> },
    { key: 'fecha', header: 'Fecha', render: (r) => new Date(r.fecha).toLocaleDateString() },
    { key: 'clienteNombre', header: 'Cliente', render: (r) => <span className="font-semibold">{r.clienteNombre}</span> },
    {
      key: 'detalles',
      header: 'Lotes Despachados',
      render: (r) => (
        <div className="text-xs space-y-0.5">
          {r.detalles.map((d) => (
            <div key={d.id}>
              {d.productoNombre} ({d.codigoLote || 'S/L'}): <strong>{d.cantidadKg} Kg</strong>
            </div>
          ))}
        </div>
      ),
    },
    { key: 'totalKg', header: 'Total Kg', align: 'right', render: (r) => `${r.totalKg} Kg` },
    { key: 'totalUSD', header: 'Total ($)', align: 'right', render: (r) => <span className="font-bold">$ {r.totalUSD.toFixed(2)}</span> },
    { key: 'margenBrutoUSD', header: 'Margen ($)', align: 'right', render: (r) => <span className="text-emerald-600 font-bold">$ {r.margenBrutoUSD.toFixed(2)}</span> },
    {
      key: 'estado',
      header: 'Estado',
      minWidth: 145,
      render: (r) => (
        <div className="w-36">
          <SearchableSelect
            options={[
              { value: 'PENDIENTE', label: 'PENDIENTE' },
              { value: 'DESPACHADO', label: 'DESPACHADO' },
              { value: 'PAGADO', label: 'PAGADO' },
              { value: 'ANULADO', label: 'ANULADO' },
            ]}
            value={r.estado}
            onChange={(val) => {
              if (val && String(val) !== r.estado) {
                estadoMut.mutate({ id: r.id, estado: String(val) });
              }
            }}
            allowClear={false}
            compact
          />
        </div>
      ),
    },
  ];

  const colsClientes: ColumnDef<ClienteDto>[] = [
    { key: 'codigo', header: 'Código', render: (r) => <span className="font-bold">{r.codigo}</span> },
    { key: 'nombre', header: 'Nombre / Razón Social', render: (r) => <span className="font-semibold">{r.nombre}</span> },
    { key: 'rifDocumento', header: 'RIF / Doc.' },
    { key: 'tipoCliente', header: 'Tipo' },
    { key: 'telefono', header: 'Teléfono' },
    { key: 'direccion', header: 'Dirección' },
  ];

  const totalPreview = items.reduce((acc, i) => acc + i.cantidadKg * i.precioUnitarioUSD, 0);
  const totalKgVendidos = ventas.filter((v) => v.estado !== 'ANULADO').reduce((acc, v) => acc + v.totalKg, 0);
  const totalVentasUSD = ventas.filter((v) => v.estado !== 'ANULADO').reduce((acc, v) => acc + v.totalUSD, 0);
  const totalMargenUSD = ventas.filter((v) => v.estado !== 'ANULADO').reduce((acc, v) => acc + v.margenBrutoUSD, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2">
            <ShoppingCart className="w-6 h-6 text-emerald-600" /> Ventas, Clientes y Despachos
          </h1>
          <p className="text-sm text-[var(--text-muted)]">Despachos trazables por lote con descuento automático de cava y cálculo de margen bruto.</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-[var(--border-table-head)] bg-[var(--bg-card)] overflow-hidden">
            <button type="button" onClick={() => setTab('ventas')} className={`px-3.5 py-2 text-xs font-bold cursor-pointer ${tab === 'ventas' ? 'bg-emerald-600 text-white' : 'text-[var(--text-main)] hover:bg-[var(--bg-subtle)]'}`}>
              Despachos
            </button>
            <button type="button" onClick={() => setTab('clientes')} className={`px-3.5 py-2 text-xs font-bold flex items-center gap-1 cursor-pointer ${tab === 'clientes' ? 'bg-emerald-600 text-white' : 'text-[var(--text-main)] hover:bg-[var(--bg-subtle)]'}`}>
              <Users className="w-3.5 h-3.5" /> Clientes
            </button>
          </div>

          {tab === 'ventas' ? (
            <button type="button" onClick={() => setOpenVenta(true)} className="btn-primary">
              <Plus className="w-4 h-4" /> Nuevo Despacho
            </button>
          ) : (
            <button type="button" onClick={() => setOpenCliente(true)} className="btn-primary">
              <Plus className="w-4 h-4" /> Nuevo Cliente
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="kpi-card">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Despachos</div>
          <div className="text-xl font-extrabold mt-1">{ventas.length}</div>
        </div>
        <div className="kpi-card">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Total Despachado</div>
          <div className="text-xl font-extrabold mt-1 text-sky-600">{totalKgVendidos.toLocaleString()} Kg</div>
        </div>
        <div className="kpi-card">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Facturado ($)</div>
          <div className="text-xl font-extrabold mt-1">$ {totalVentasUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
        </div>
        <div className="kpi-card">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Margen Bruto</div>
          <div className="text-xl font-extrabold mt-1 text-emerald-600">$ {totalMargenUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
        </div>
      </div>

      {tab === 'ventas' ? (
        <DataTable
          data={ventas as unknown as Record<string, unknown>[]}
          columns={colsVentas as unknown as ColumnDef<Record<string, unknown>>[]}
          isLoading={loadingVentas}
          exportFileName="Ventas_Despachos"
          searchPlaceholder="Buscar por factura, cliente o estado..."
        />
      ) : (
        <DataTable
          data={clientes as unknown as Record<string, unknown>[]}
          columns={colsClientes as unknown as ColumnDef<Record<string, unknown>>[]}
          isLoading={loadingClientes}
          exportFileName="Clientes"
          searchPlaceholder="Buscar por código, nombre, RIF o tipo..."
        />
      )}

      {/* Modal Nueva Venta */}
      <Modal open={openVenta} onClose={() => setOpenVenta(false)} title="Registrar Venta / Despacho de Queso" maxWidth="max-w-3xl">
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold block mb-1">Cliente *</label>
              <SearchableSelect
                options={clientes.map((c) => ({ value: c.id, label: c.nombre, sublabel: c.rifDocumento }))}
                value={clienteId}
                onChange={(v) => setClienteId(Number(v))}
                placeholder="Seleccionar cliente..."
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Estado Inicial</label>
              <SearchableSelect
                options={[
                  { value: 'DESPACHADO', label: 'DESPACHADO' },
                  { value: 'PAGADO', label: 'PAGADO' },
                  { value: 'PENDIENTE', label: 'PENDIENTE' },
                ]}
                value={estadoVenta}
                onChange={(v) => setEstadoVenta(String(v))}
                allowClear={false}
              />
            </div>
          </div>

          <div className="p-3.5 rounded-lg border border-[var(--border-color)] space-y-3">
            <div className="text-xs font-bold uppercase text-[var(--text-muted)]">Agregar Producto desde Lote Aprobado</div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <div className="sm:col-span-6">
                <SearchableSelect
                  options={lotesDisponibles.map((l) => ({
                    value: l.loteId,
                    label: `${l.productoNombre} — ${l.codigoLote} (${l.stockDisponible} Kg)`,
                    sublabel: `Precio ref: $${l.precioVentaUSD}/Kg · Costo: $${l.costoPorKgUSD.toFixed(2)}/Kg`,
                  }))}
                  value={selLoteId}
                  onChange={(v) => {
                    const inv = lotesDisponibles.find((l) => l.loteId === Number(v));
                    setSelLoteId(Number(v));
                    if (inv) setSelPrice(String(inv.precioVentaUSD));
                  }}
                  placeholder="Seleccionar lote en cava..."
                />
              </div>
              <div className="sm:col-span-2">
                <input type="number" step="0.01" placeholder="Kg" className="input-field" value={selQty} onChange={(e) => setSelQty(e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <input type="number" step="0.01" placeholder="$/Kg" className="input-field" value={selPrice} onChange={(e) => setSelPrice(e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <button type="button" onClick={addItem} className="btn-secondary w-full">
                  <Plus className="w-4 h-4" /> Añadir
                </button>
              </div>
            </div>

            {items.length > 0 && (
              <div className="border border-[var(--border-color)] rounded-lg overflow-hidden">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-[var(--bg-table-head)] border-b border-[var(--border-table-head)] text-[var(--text-table-head)] uppercase">
                      <th className="px-3 py-2 text-left text-[11px] font-extrabold">Producto / Lote</th>
                      <th className="px-3 py-2 text-right text-[11px] font-extrabold">Kg</th>
                      <th className="px-3 py-2 text-right text-[11px] font-extrabold">Precio</th>
                      <th className="px-3 py-2 text-right text-[11px] font-extrabold">Subtotal</th>
                      <th className="px-3 py-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((it, i) => (
                      <tr key={i} className="border-b border-[var(--border-color)] last:border-b-0">
                        <td className="px-3 py-2 font-medium">{it.productoNombre} ({it.codigoLote})</td>
                        <td className="px-3 py-2 text-right">{it.cantidadKg}</td>
                        <td className="px-3 py-2 text-right">$ {it.precioUnitarioUSD.toFixed(2)}</td>
                        <td className="px-3 py-2 text-right font-bold">$ {(it.cantidadKg * it.precioUnitarioUSD).toFixed(2)}</td>
                        <td className="px-3 py-2 text-right">
                          <button type="button" onClick={() => setItems((prev) => prev.filter((_, idx) => idx !== i))} className="text-rose-500">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/25">
            <span className="text-sm font-semibold">Total Despacho:</span>
            <span className="text-lg font-extrabold text-emerald-600">$ {totalPreview.toFixed(2)}</span>
          </div>

          <div>
            <label className="text-xs font-semibold block mb-1">Observaciones</label>
            <input className="input-field" value={obsVenta} onChange={(e) => setObsVenta(e.target.value)} />
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpenVenta(false)} className="btn-secondary">Cancelar</button>
            <button
              type="button"
              disabled={!clienteId || items.length === 0 || createVentaMut.isPending}
              onClick={() => createVentaMut.mutate()}
              className="btn-primary"
            >
              Confirmar Despacho
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal Nuevo Cliente */}
      <Modal open={openCliente} onClose={() => setOpenCliente(false)} title="Nuevo Cliente" maxWidth="max-w-md">
        <form onSubmit={(e) => { e.preventDefault(); saveClienteMut.mutate(); }} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-xs font-semibold block mb-1">Código *</label><input required className="input-field" value={cliForm.codigo} onChange={(e) => setCliForm({ ...cliForm, codigo: e.target.value })} /></div>
            <div><label className="text-xs font-semibold block mb-1">Tipo</label><input className="input-field" value={cliForm.tipoCliente} onChange={(e) => setCliForm({ ...cliForm, tipoCliente: e.target.value })} /></div>
          </div>
          <div><label className="text-xs font-semibold block mb-1">Nombre *</label><input required className="input-field" value={cliForm.nombre} onChange={(e) => setCliForm({ ...cliForm, nombre: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-xs font-semibold block mb-1">RIF / Doc.</label><input className="input-field" value={cliForm.rifDocumento} onChange={(e) => setCliForm({ ...cliForm, rifDocumento: e.target.value })} /></div>
            <div><label className="text-xs font-semibold block mb-1">Teléfono</label><input className="input-field" value={cliForm.telefono} onChange={(e) => setCliForm({ ...cliForm, telefono: e.target.value })} /></div>
          </div>
          <div><label className="text-xs font-semibold block mb-1">Dirección</label><input className="input-field" value={cliForm.direccion} onChange={(e) => setCliForm({ ...cliForm, direccion: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpenCliente(false)} className="btn-secondary">Cancelar</button>
            <button type="submit" className="btn-primary">Guardar</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
