import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  LayoutDashboard, FlaskConical, SlidersHorizontal, Factory, Boxes, Package,
  Beaker, Truck, ShoppingCart, DollarSign, ShieldCheck, LogOut, Sun, Moon,
  ChevronLeft, ChevronRight, Building2, Menu, X
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { SearchableSelect } from '../components/SearchableSelect';

const SIDEBAR_KEY = 'quesera_sidebar_collapsed';

const navGroups = [
  {
    label: 'Operación Diaria',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, perm: 'DASHBOARD.VER' },
      { to: '/analisis-leche', label: 'Análisis de Leche', icon: FlaskConical, perm: 'ANALISIS.VER' },
      { to: '/produccion', label: 'Lotes y Producción', icon: Factory, perm: 'PRODUCCION.VER' },
      { to: '/inventario', label: 'Inventario & Kardex', icon: Boxes, perm: 'INVENTARIO.VER' },
    ],
  },
  {
    label: 'Comercial y Finanzas',
    items: [
      { to: '/ventas', label: 'Ventas y Despachos', icon: ShoppingCart, perm: 'VENTAS.VER' },
      { to: '/costos', label: 'Costos y Rentabilidad', icon: DollarSign, perm: 'COSTOS.VER' },
    ],
  },
  {
    label: 'Catálogos y Calidad',
    items: [
      { to: '/productos', label: 'Productos y Recetas', icon: Package, perm: 'CATALOGOS.VER' },
      { to: '/insumos', label: 'Insumos de Planta', icon: Beaker, perm: 'CATALOGOS.VER' },
      { to: '/rutas', label: 'Rutas de Leche', icon: Truck, perm: 'CATALOGOS.VER' },
      { to: '/parametros', label: 'Parámetros Leche', icon: SlidersHorizontal, perm: 'PARAMETROS.VER' },
    ],
  },
  {
    label: 'Sistema',
    items: [
      { to: '/seguridad', label: 'Seguridad & Tenants', icon: ShieldCheck, perm: 'SEGURIDAD.VER' },
    ],
  },
];

export function AppLayout() {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);

  const { usuario, empresasDisponibles, activeEmpresaId, switchEmpresa, theme, toggleTheme, logout, hasPermission } = useAuthStore();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleTenantChange = (empId: number) => {
    switchEmpresa(empId);
    qc.invalidateQueries();
  };

  const handleLogout = () => {
    logout();
    qc.clear();
    navigate('/login');
  };

  const isCompact = collapsed && !mobileOpen;

  const visibleGroups = navGroups
    .map((g) => ({ ...g, items: g.items.filter((i) => hasPermission(i.perm)) }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="min-h-screen flex bg-[var(--bg-app)] text-[var(--text-main)]">
      {/* Backdrop móvil */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs md:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-50 md:z-30 h-screen shrink-0 bg-[var(--bg-sidebar)] text-slate-200 flex flex-col border-r border-slate-800/90 transition-[width,transform] duration-200 ease-out ${
          mobileOpen ? 'translate-x-0 w-64' : '-translate-x-full md:translate-x-0'
        } ${isCompact ? 'md:w-[76px]' : 'md:w-64'}`}
      >
        {/* Botón flotante para colapsar / expandir en escritorio */}
        <button
          type="button"
          onClick={toggleCollapsed}
          title={collapsed ? 'Expandir menú' : 'Colapsar menú'}
          aria-label={collapsed ? 'Expandir menú' : 'Colapsar menú'}
          className="hidden md:flex items-center justify-center w-6 h-6 rounded-full bg-slate-800 border border-slate-700 text-slate-300 hover:bg-emerald-600 hover:border-emerald-500 hover:text-white shadow-md transition-colors absolute -right-3 top-5 z-40 cursor-pointer"
        >
          {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
        </button>

        {/* Cabecera de Marca */}
        <div
          className={`h-16 border-b border-slate-800/90 flex items-center shrink-0 ${
            isCompact ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <div className={`flex items-center gap-2.5 min-w-0 ${isCompact ? 'justify-center' : ''}`}>
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-base text-white shrink-0 shadow-md ring-1 ring-white/15"
              style={{ backgroundColor: usuario?.colorPrimario || '#059669' }}
            >
              Q
            </div>
            {!isCompact && (
              <div className="leading-tight min-w-0">
                <div className="font-extrabold text-[15px] text-white tracking-tight truncate">QueseraPro</div>
                <div className="text-[11px] text-slate-400 truncate">{usuario?.empresaNombre}</div>
              </div>
            )}
          </div>

          {mobileOpen && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              aria-label="Cerrar menú"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navegación */}
        <nav
          className={`flex-1 py-4 ${
            isCompact ? 'px-2 overflow-visible space-y-2' : 'px-3 overflow-y-auto space-y-5'
          }`}
        >
          {visibleGroups.map((g, gIdx) => (
            <div key={g.label}>
              {!isCompact ? (
                <div className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                  {g.label}
                </div>
              ) : (
                gIdx > 0 && <div className="w-7 h-px bg-slate-800 mx-auto my-2.5" />
              )}

              <div className={isCompact ? 'space-y-1.5 flex flex-col items-center' : 'space-y-1'}>
                {g.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/'}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        isCompact
                          ? `group relative w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-150 ${
                              isActive
                                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950/50'
                                : 'text-slate-400 hover:bg-slate-800/90 hover:text-white'
                            }`
                          : `group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium transition-all duration-150 ${
                              isActive
                                ? 'bg-emerald-600 text-white font-semibold shadow-sm shadow-emerald-950/40'
                                : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                            }`
                      }
                    >
                      <Icon className={isCompact ? 'w-[19px] h-[19px] shrink-0' : 'w-[18px] h-[18px] shrink-0'} />
                      {!isCompact && <span className="truncate">{item.label}</span>}

                      {/* Tooltip flotante cuando el menú está colapsado */}
                      {isCompact && (
                        <span className="pointer-events-none opacity-0 group-hover:opacity-100 translate-x-1 group-hover:translate-x-0 transition-all duration-150 absolute left-full ml-3 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-semibold whitespace-nowrap shadow-xl z-50">
                          {item.label}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Pie: Cerrar Sesión */}
        <div className={`p-3 border-t border-slate-800/90 shrink-0 ${isCompact ? 'flex justify-center' : ''}`}>
          <button
            type="button"
            onClick={handleLogout}
            className={
              isCompact
                ? 'group relative w-11 h-11 rounded-xl flex items-center justify-center text-rose-400 hover:bg-rose-500/15 hover:text-rose-300 transition-colors cursor-pointer'
                : 'w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13.5px] font-medium text-rose-300 hover:bg-rose-500/15 transition-colors cursor-pointer'
            }
          >
            <LogOut className="w-[18px] h-[18px] shrink-0" />
            {!isCompact && <span>Cerrar Sesión</span>}
            {isCompact && (
              <span className="pointer-events-none opacity-0 group-hover:opacity-100 translate-x-1 group-hover:translate-x-0 transition-all duration-150 absolute left-full ml-3 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-rose-300 text-xs font-semibold whitespace-nowrap shadow-xl z-50">
                Cerrar Sesión
              </span>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-4 sm:px-6 bg-[var(--bg-card)] border-b border-[var(--border-color)] flex items-center justify-between gap-4 shrink-0 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 rounded-lg border border-[var(--border-color)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              aria-label="Abrir menú"
            >
              <Menu className="w-4 h-4" />
            </button>
            <Building2 className="w-4 h-4 text-emerald-600 shrink-0" />
            {usuario?.esSuperAdmin && empresasDisponibles.length > 1 ? (
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-semibold text-[var(--text-muted)] hidden sm:inline whitespace-nowrap">Quesera Activa:</span>
                <div className="w-56 sm:w-72">
                  <SearchableSelect
                    options={empresasDisponibles.map((emp) => ({
                      value: emp.id,
                      label: `${emp.nombre} (${emp.codigo})`,
                    }))}
                    value={activeEmpresaId ?? ''}
                    onChange={(v) => {
                      if (v !== '') handleTenantChange(Number(v));
                    }}
                    allowClear={false}
                    compact
                    placeholder="Seleccionar quesera..."
                  />
                </div>
              </div>
            ) : (
              <span className="text-sm font-bold truncate">{usuario?.empresaNombre}</span>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-[var(--border-color)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
              title={theme === 'light' ? 'Modo Oscuro (Torre de Control)' : 'Modo Claro (Glass SaaS)'}
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-amber-400" />}
            </button>

            <div className="flex items-center gap-2.5 pl-3 border-l border-[var(--border-color)]">
              <div className="text-right hidden sm:block leading-tight">
                <div className="text-xs font-bold">{usuario?.nombre}</div>
                <div className="text-[11px] text-[var(--text-muted)]">{usuario?.rolNombre}</div>
              </div>
              <div className="w-8 h-8 rounded-full bg-emerald-600/15 text-emerald-600 dark:text-emerald-400 font-bold text-xs flex items-center justify-center">
                {usuario?.nombre?.slice(0, 2).toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-6 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
