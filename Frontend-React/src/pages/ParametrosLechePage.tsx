import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { SlidersHorizontal, Save } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '../api/client';
import type { ParametroLecheDto } from '../types';

const campos: [string, keyof ParametroLecheDto, keyof ParametroLecheDto][] = [
  ['Acidez (°Dornic)', 'acidezMin', 'acidezMax'],
  ['Grasa (%)', 'grasaMin', 'grasaMax'],
  ['Sólidos No Grasos (%)', 'solidosMin', 'solidosMax'],
  ['Densidad (g/cm³)', 'densidadMin', 'densidadMax'],
  ['Lactosa (%)', 'lactosaMin', 'lactosaMax'],
  ['Temperatura (°C)', 'temperaturaMin', 'temperaturaMax'],
  ['Punto de Congelación', 'puntoCongelacionMin', 'puntoCongelacionMax'],
  ['Cloruro (%)', 'cloruroMin', 'cloruroMax'],
  ['Proteína (%)', 'proteinaMin', 'proteinaMax'],
  ['Agua Adicionada (%)', 'aguaAdicionadaMin', 'aguaAdicionadaMax'],
  ['Rendimiento Esperado (Lt/Kg)', 'kiloMin', 'kiloMax'],
];

export function ParametrosLechePage() {
  const qc = useQueryClient();
  const { data } = useQuery<ParametroLecheDto | null>({
    queryKey: ['parametros-leche'],
    queryFn: async () => (await apiClient.get('/catalogos/parametros-leche')).data,
  });

  const [form, setForm] = useState<ParametroLecheDto | null>(null);

  useEffect(() => {
    if (data) setForm(data);
  }, [data]);

  const saveMut = useMutation({
    mutationFn: async () => apiClient.put('/catalogos/parametros-leche', form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['parametros-leche'] });
      toast.success('Parámetros de calidad guardados correctamente');
    },
    onError: () => toast.error('Error al guardar parámetros'),
  });

  if (!form) return <div className="p-8 text-center text-[var(--text-muted)]">Cargando parámetros...</div>;

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2">
            <SlidersHorizontal className="w-6 h-6 text-emerald-600" /> Parámetros de Calidad de Leche
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Define los rangos aceptables (mínimo y máximo) para clasificar automáticamente cada recepción.
          </p>
        </div>
        <button type="button" onClick={() => saveMut.mutate()} disabled={saveMut.isPending} className="btn-primary">
          <Save className="w-4 h-4" /> Guardar Cambios
        </button>
      </div>

      <div className="card-surface p-5 space-y-4">
        <div>
          <label className="text-xs font-semibold block mb-1">Nombre del Estándar</label>
          <input
            className="input-field max-w-md"
            value={form.nombre}
            onChange={(e) => setForm({ ...form, nombre: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
          {campos.map(([label, minKey, maxKey]) => (
            <div key={label} className="p-3 rounded-lg border border-[var(--border-color)] flex items-center justify-between gap-3">
              <span className="text-sm font-semibold">{label}</span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="0.001"
                  placeholder="Min"
                  className="input-field w-24 text-right"
                  value={(form[minKey] as number | null) ?? ''}
                  onChange={(e) => setForm({ ...form, [minKey]: e.target.value === '' ? null : Number(e.target.value) })}
                />
                <span className="text-xs text-[var(--text-muted)]">a</span>
                <input
                  type="number"
                  step="0.001"
                  placeholder="Max"
                  className="input-field w-24 text-right"
                  value={(form[maxKey] as number | null) ?? ''}
                  onChange={(e) => setForm({ ...form, [maxKey]: e.target.value === '' ? null : Number(e.target.value) })}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
