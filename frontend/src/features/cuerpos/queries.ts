import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../shared/api/client';
import type { CuerpoAguaDetalle, CuerpoAguaResumen, DatosCuerpoAgua, Medio, TipoCuerpoAgua } from '../../shared/api/types';
import { clavesPublico } from '../publico/queries';

export interface FiltrosCuerpos {
  departamentoId?: string;
  tipo?: TipoCuerpoAgua;
  inactivos?: boolean;
}

export const clavesCuerpos = {
  todos: ['cuerpos'] as const,
  lista: (f: FiltrosCuerpos) => ['cuerpos', 'lista', f] as const,
  detalle: (id: string) => ['cuerpos', 'detalle', id] as const,
};

export const useCuerpos = (filtros: FiltrosCuerpos = {}) =>
  useQuery({
    queryKey: clavesCuerpos.lista(filtros),
    queryFn: () => api<CuerpoAguaResumen[]>('/api/cuerpos-agua', { params: { ...filtros, inactivos: filtros.inactivos || undefined } }),
  });

export const useCuerpo = (id?: string) =>
  useQuery({
    queryKey: clavesCuerpos.detalle(id ?? ''),
    queryFn: () => api<CuerpoAguaDetalle>(`/api/cuerpos-agua/${id}`),
    enabled: !!id,
  });

/** Lo que cambia en un cuerpo de agua cambia también la página pública. */
function useInvalidar() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: clavesCuerpos.todos });
    qc.invalidateQueries({ queryKey: ['publico'] });
    qc.invalidateQueries({ queryKey: clavesPublico.lista });
  };
}

export const useCrearCuerpo = () => {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: (d: DatosCuerpoAgua) => api<CuerpoAguaDetalle>('/api/cuerpos-agua', { method: 'POST', body: d }),
    onSuccess: invalidar,
  });
};

export const useEditarCuerpo = () => {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: ({ id, ...cambios }: { id: string } & Partial<DatosCuerpoAgua> & { activo?: boolean }) =>
      api<CuerpoAguaDetalle>(`/api/cuerpos-agua/${id}`, { method: 'PATCH', body: cambios }),
    onSuccess: invalidar,
  });
};

export const useSubirMedioCuerpo = (cuerpoId: string) => {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: (archivo: File) => {
      const formulario = new FormData();
      formulario.append('archivo', archivo);
      return api<Medio>(`/api/cuerpos-agua/${cuerpoId}/medios`, { method: 'POST', body: formulario });
    },
    onSuccess: invalidar,
  });
};

export const useQuitarMedioCuerpo = (cuerpoId: string) => {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: (medioId: string) => api(`/api/cuerpos-agua/${cuerpoId}/medios/${medioId}`, { method: 'DELETE' }),
    onSuccess: invalidar,
  });
};
