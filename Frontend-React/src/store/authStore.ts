import { create } from 'zustand';
import type { EmpresaDto, UsuarioSesionDto } from '../types';

interface AuthState {
  token: string | null;
  usuario: UsuarioSesionDto | null;
  empresasDisponibles: EmpresaDto[];
  activeEmpresaId: number | null;
  theme: 'light' | 'dark';
  setSession: (token: string, usuario: UsuarioSesionDto, empresas: EmpresaDto[]) => void;
  switchEmpresa: (empresaId: number) => void;
  toggleTheme: () => void;
  logout: () => void;
  hasPermission: (code: string) => boolean;
}

const savedToken = localStorage.getItem('quesera_token');
const savedUserRaw = localStorage.getItem('quesera_user');
const savedEmpsRaw = localStorage.getItem('quesera_empresas');
const savedTheme = (localStorage.getItem('quesera_theme') as 'light' | 'dark') || 'light';

if (savedTheme === 'dark') {
  document.documentElement.classList.add('dark');
}

const parsedUser: UsuarioSesionDto | null = savedUserRaw ? JSON.parse(savedUserRaw) : null;
const parsedEmps: EmpresaDto[] = savedEmpsRaw ? JSON.parse(savedEmpsRaw) : [];

export const useAuthStore = create<AuthState>((set, get) => ({
  token: savedToken,
  usuario: parsedUser,
  empresasDisponibles: parsedEmps,
  activeEmpresaId: parsedUser?.empresaId ?? null,
  theme: savedTheme,

  setSession: (token, usuario, empresas) => {
    localStorage.setItem('quesera_token', token);
    localStorage.setItem('quesera_user', JSON.stringify(usuario));
    localStorage.setItem('quesera_empresas', JSON.stringify(empresas));
    document.documentElement.style.setProperty('--brand', usuario.colorPrimario || '#059669');
    set({ token, usuario, empresasDisponibles: empresas, activeEmpresaId: usuario.empresaId });
  },

  switchEmpresa: (empresaId) => {
    const { usuario, empresasDisponibles } = get();
    const emp = empresasDisponibles.find((e) => e.id === empresaId);
    if (!usuario || !emp) return;
    const updatedUser: UsuarioSesionDto = {
      ...usuario,
      empresaId: emp.id,
      empresaNombre: emp.nombre,
      empresaCodigo: emp.codigo,
      colorPrimario: emp.colorPrimario,
    };
    localStorage.setItem('quesera_user', JSON.stringify(updatedUser));
    document.documentElement.style.setProperty('--brand', emp.colorPrimario || '#059669');
    set({ usuario: updatedUser, activeEmpresaId: emp.id });
  },

  toggleTheme: () => {
    const next = get().theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('quesera_theme', next);
    document.documentElement.classList.toggle('dark', next === 'dark');
    set({ theme: next });
  },

  logout: () => {
    localStorage.removeItem('quesera_token');
    localStorage.removeItem('quesera_user');
    localStorage.removeItem('quesera_empresas');
    set({ token: null, usuario: null, empresasDisponibles: [], activeEmpresaId: null });
  },

  hasPermission: (code) => {
    const u = get().usuario;
    if (!u) return false;
    if (u.esSuperAdmin || u.rolCodigo === 'SUPERADMIN') return true;
    return u.permisos.includes(code);
  },
}));
