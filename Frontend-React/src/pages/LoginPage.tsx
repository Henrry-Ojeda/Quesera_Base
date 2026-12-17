import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Factory, Lock, Mail, Building2 } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '../api/client';
import { useAuthStore } from '../store/authStore';
import { SearchableSelect } from '../components/SearchableSelect';
import type { EmpresaDto, LoginResponse } from '../types';

export function LoginPage() {
  const [empresas, setEmpresas] = useState<EmpresaDto[]>([]);
  const [empresaId, setEmpresaId] = useState<number | ''>('');
  const [email, setEmail] = useState('admin@quesera.com');
  const [password, setPassword] = useState('Admin123*');
  const [loading, setLoading] = useState(false);

  const setSession = useAuthStore((s) => s.setSession);
  const navigate = useNavigate();

  useEffect(() => {
    apiClient.get<EmpresaDto[]>('/auth/empresas').then((res) => {
      setEmpresas(res.data);
      if (res.data.length > 0) setEmpresaId(res.data[0].id);
    }).catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await apiClient.post<LoginResponse>('/auth/login', {
        email,
        password,
        empresaId: empresaId === '' ? null : Number(empresaId),
      });
      setSession(data.token, data.usuario, data.empresasDisponibles);
      toast.success(`Bienvenido, ${data.usuario.nombre}`);
      navigate('/');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Error al iniciar sesión');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(5,150,105,0.22),transparent_50%),radial-gradient(circle_at_bottom_left,rgba(37,99,235,0.16),transparent_50%)]" />
      <div className="relative z-10 w-full max-w-md bg-slate-900/90 border border-slate-800 rounded-2xl p-8 shadow-2xl text-slate-100">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-xl bg-emerald-600 flex items-center justify-center shadow-lg">
            <Factory className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">QueseraPro ERP</h1>
            <p className="text-xs text-slate-400">Gestión Multi-Tenant de Producción Láctea</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {empresas.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-emerald-400" /> Quesera / Empresa
              </label>
              <SearchableSelect
                options={empresas.map((emp) => ({ value: emp.id, label: emp.nombre, sublabel: emp.codigo }))}
                value={empresaId}
                onChange={(v) => setEmpresaId(v === '' ? '' : Number(v))}
                allowClear={false}
                darkSurface
                placeholder="Seleccionar quesera..."
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Correo Electrónico</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Contraseña</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5 text-sm">
            {loading ? 'Ingresando...' : 'Iniciar Sesión'}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-slate-800 text-xs text-slate-400 space-y-1">
          <div className="font-semibold text-slate-300">Acceso Demo Inicial:</div>
          <div>SuperAdmin: <code className="text-emerald-400">admin@quesera.com</code> / <code className="text-emerald-400">Admin123*</code></div>
          <div>Planta Campo Verde: <code className="text-emerald-400">planta@campoverde.com</code></div>
        </div>
      </div>
    </div>
  );
}
