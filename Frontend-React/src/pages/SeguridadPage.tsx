import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ShieldCheck, Users, Building2, KeyRound, Plus, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '../api/client';
import { useAuthStore } from '../store/authStore';
import { DataTable, type ColumnDef } from '../components/DataTable';
import { Modal } from '../components/Modal';
import type { EmpresaDto, PermisoDto, RolDto, UsuarioListDto } from '../types';

export function SeguridadPage() {
  const [tab, setTab] = useState<'usuarios' | 'permisos' | 'empresas'>('usuarios');
  const [permSearch, setPermSearch] = useState('');
  const [openEmp, setOpenEmp] = useState(false);
  const [empForm, setEmpForm] = useState({ codigo: '', nombre: '', rif: '', direccion: '', telefono: '', colorPrimario: '#059669' });
  const usuario = useAuthStore((s) => s.usuario);
  const qc = useQueryClient();

  const { data: usuarios = [], isLoading: loadingUsuarios } = useQuery<UsuarioListDto[]>({
    queryKey: ['seg-usuarios'],
    queryFn: async () => (await apiClient.get('/seguridad/usuarios')).data,
  });

  const { data: matriz } = useQuery<{ roles: RolDto[]; permisos: PermisoDto[] }>({
    queryKey: ['seg-matriz'],
    queryFn: async () => (await apiClient.get('/seguridad/permisos/matriz')).data,
  });

  const { data: empresas = [] } = useQuery<EmpresaDto[]>({
    queryKey: ['seg-empresas'],
    queryFn: async () => (await apiClient.get('/seguridad/empresas')).data,
  });

  const togglePermMut = useMutation({
    mutationFn: async (payload: { rolId: number; permisoId: number; asignar: boolean }) =>
      apiClient.post('/seguridad/permisos/toggle', payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['seg-matriz'] });
      toast.success('Permiso actualizado');
    },
  });

  const createEmpMut = useMutation({
    mutationFn: async () => apiClient.post('/seguridad/empresas', empForm),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['seg-empresas'] });
      setOpenEmp(false);
      setEmpForm({ codigo: '', nombre: '', rif: '', direccion: '', telefono: '', colorPrimario: '#059669' });
      toast.success('Nueva quesera (tenant) creada con roles y parámetros base');
    },
  });

  const colsUsuarios: ColumnDef<UsuarioListDto>[] = [
    { key: 'nombre', header: 'Nombre', render: (u) => <span className="font-semibold">{u.nombre}</span> },
    { key: 'email', header: 'Email' },
    { key: 'empresaNombre', header: 'Empresa' },
    {
      key: 'rolNombre',
      header: 'Rol',
      render: (u) => (
        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
          {u.rolNombre}
        </span>
      ),
    },
    {
      key: 'activo',
      header: 'Estado',
      render: (u) => (
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${u.activo ? 'bg-emerald-500/15 text-emerald-600' : 'bg-rose-500/15 text-rose-600'}`}>
          {u.activo ? 'Activo' : 'Inactivo'}
        </span>
      ),
    },
  ];

  const permisosFiltrados = (matriz?.permisos ?? []).filter((p) => {
    if (!permSearch.trim()) return true;
    const q = permSearch.toLowerCase();
    return p.codigo.toLowerCase().includes(q) || (p.descripcion ?? '').toLowerCase().includes(q);
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-600" /> Seguridad, Permisos RBAC y Multi-Tenant
          </h1>
          <p className="text-sm text-[var(--text-muted)]">Administra usuarios, matriz dinámica de permisos por rol y empresas queseras.</p>
        </div>

        <div className="flex rounded-lg border border-[var(--border-table-head)] bg-[var(--bg-card)] overflow-hidden">
          <button type="button" onClick={() => setTab('usuarios')} className={`px-3.5 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer ${tab === 'usuarios' ? 'bg-emerald-600 text-white' : 'text-[var(--text-main)] hover:bg-[var(--bg-subtle)]'}`}>
            <Users className="w-3.5 h-3.5" /> Usuarios
          </button>
          <button type="button" onClick={() => setTab('permisos')} className={`px-3.5 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer ${tab === 'permisos' ? 'bg-emerald-600 text-white' : 'text-[var(--text-main)] hover:bg-[var(--bg-subtle)]'}`}>
            <KeyRound className="w-3.5 h-3.5" /> Matriz RBAC
          </button>
          <button type="button" onClick={() => setTab('empresas')} className={`px-3.5 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer ${tab === 'empresas' ? 'bg-emerald-600 text-white' : 'text-[var(--text-main)] hover:bg-[var(--bg-subtle)]'}`}>
            <Building2 className="w-3.5 h-3.5" /> Empresas
          </button>
        </div>
      </div>

      {tab === 'usuarios' && (
        <DataTable
          data={usuarios as unknown as Record<string, unknown>[]}
          columns={colsUsuarios as unknown as ColumnDef<Record<string, unknown>>[]}
          isLoading={loadingUsuarios}
          exportFileName="Usuarios_Quesera"
          searchPlaceholder="Buscar por nombre, correo, empresa o rol..."
        />
      )}

      {tab === 'permisos' && matriz && (
        <div className="card-surface p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
              <input
                type="text"
                value={permSearch}
                onChange={(e) => setPermSearch(e.target.value)}
                placeholder="Buscar permiso o módulo..."
                className="input-field"
                style={{ paddingLeft: '36px', paddingRight: permSearch ? '32px' : '12px' }}
              />
              {permSearch && (
                <button
                  type="button"
                  onClick={() => setPermSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <span className="text-xs text-[var(--text-muted)]">
              Mostrando <strong className="text-[var(--text-main)]">{permisosFiltrados.length}</strong> de {matriz.permisos.length} permisos
            </span>
          </div>

          <div className="overflow-x-auto rounded-lg border border-[var(--border-color)]">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b-2 border-[var(--border-table-head)] bg-[var(--bg-table-head)] text-[var(--text-table-head)]">
                  <th className="px-4 py-3 text-left font-extrabold uppercase tracking-wider">Módulo / Permiso</th>
                  {matriz.roles.map((r) => (
                    <th key={r.id} className="px-4 py-3 text-center font-extrabold uppercase tracking-wider whitespace-nowrap">{r.nombre}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {permisosFiltrados.map((p) => (
                  <tr key={p.id} className="border-b border-[var(--border-color)] last:border-b-0 hover:bg-[var(--bg-table-hover)] transition-colors">
                    <td className="px-4 py-3">
                      <span className="font-bold text-[var(--text-main)]">{p.codigo}</span>
                      <span className="text-[var(--text-muted)] ml-2">{p.descripcion}</span>
                    </td>
                    {matriz.roles.map((r) => {
                      const checked = r.permisoIds.includes(p.id);
                      return (
                        <td key={r.id} className="px-4 py-3 text-center">
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={r.codigo === 'SUPERADMIN'}
                            onChange={(e) => togglePermMut.mutate({ rolId: r.id, permisoId: p.id, asignar: e.target.checked })}
                            className="w-4 h-4 accent-emerald-600 cursor-pointer disabled:cursor-not-allowed"
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'empresas' && (
        <div className="space-y-4">
          {usuario?.esSuperAdmin && (
            <div className="flex justify-end">
              <button type="button" onClick={() => setOpenEmp(true)} className="btn-primary">
                <Plus className="w-4 h-4" /> Nueva Quesera (Tenant)
              </button>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {empresas.map((e) => (
              <div key={e.id} className="card-surface p-5 flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: e.colorPrimario }} />
                    <h3 className="font-bold text-base">{e.nombre}</h3>
                  </div>
                  <div className="text-xs text-[var(--text-muted)] mt-1">
                    Código: <strong>{e.codigo}</strong> · RIF: {e.rif || '—'}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] mt-0.5">{e.direccion || 'Sin dirección'}</div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-600">
                  {e.activo ? 'Activa' : 'Inactiva'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal open={openEmp} onClose={() => setOpenEmp(false)} title="Crear Nueva Quesera (Tenant)" maxWidth="max-w-md">
        <form onSubmit={(e) => { e.preventDefault(); createEmpMut.mutate(); }} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-xs font-semibold block mb-1">Código *</label><input required placeholder="EMP-003" className="input-field" value={empForm.codigo} onChange={(e) => setEmpForm({ ...empForm, codigo: e.target.value })} /></div>
            <div><label className="text-xs font-semibold block mb-1">Color Marca</label><input type="color" className="input-field h-9 p-1" value={empForm.colorPrimario} onChange={(e) => setEmpForm({ ...empForm, colorPrimario: e.target.value })} /></div>
          </div>
          <div><label className="text-xs font-semibold block mb-1">Nombre *</label><input required className="input-field" value={empForm.nombre} onChange={(e) => setEmpForm({ ...empForm, nombre: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-xs font-semibold block mb-1">RIF</label><input className="input-field" value={empForm.rif} onChange={(e) => setEmpForm({ ...empForm, rif: e.target.value })} /></div>
            <div><label className="text-xs font-semibold block mb-1">Teléfono</label><input className="input-field" value={empForm.telefono} onChange={(e) => setEmpForm({ ...empForm, telefono: e.target.value })} /></div>
          </div>
          <div><label className="text-xs font-semibold block mb-1">Dirección</label><input className="input-field" value={empForm.direccion} onChange={(e) => setEmpForm({ ...empForm, direccion: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpenEmp(false)} className="btn-secondary">Cancelar</button>
            <button type="submit" className="btn-primary">Crear Quesera</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
