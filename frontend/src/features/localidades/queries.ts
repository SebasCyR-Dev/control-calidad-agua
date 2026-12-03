import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../shared/api/client';
import type { Comunidad, Departamento, Municipio } from '../../shared/api/types';

export const clavesGeo = {
  departamentos: ['geo', 'departamentos'] as const,
  municipios: (departamentoId?: string) => ['geo', 'municipios', departamentoId ?? 'todos'] as const,
  comunidades: (municipioId?: string, departamentoId?: string) => ['geo', 'comunidades', municipioId ?? 'todas', departamentoId ?? 'todos'] as const,
  todo: ['geo'] as const,
};

export const useDepartamentos = () =>
  useQuery({ queryKey: clavesGeo.departamentos, queryFn: () => api<Departamento[]>('/api/departamentos'), staleTime: 60_000 });

export const useMunicipios = (departamentoId?: string, habilitado = true) =>
  useQuery({
    queryKey: clavesGeo.municipios(departamentoId),
    queryFn: () => api<Municipio[]>('/api/municipios', { params: { departamentoId } }),
    enabled: habilitado,
    staleTime: 60_000,
  });

export const useComunidades = (filtros: { municipioId?: string; departamentoId?: string } = {}, habilitado = true) =>
  useQuery({
    queryKey: clavesGeo.comunidades(filtros.municipioId, filtros.departamentoId),
    queryFn: () => api<Comunidad[]>('/api/comunidades', { params: filtros }),
    enabled: habilitado,
    staleTime: 60_000,
  });

type Recurso = 'departamentos' | 'municipios' | 'comunidades';

/** Crear / editar / eliminar para cualquiera de los tres niveles (misma forma de API). */
export function useCrudLocalidad(recurso: Recurso) {
  const qc = useQueryClient();
  const alTerminar = () => qc.invalidateQueries({ queryKey: clavesGeo.todo });
  return {
    crear: useMutation({
      mutationFn: (datos: Record<string, string>) => api(`/api/${recurso}`, { method: 'POST', body: datos }),
      onSuccess: alTerminar,
    }),
    editar: useMutation({
      mutationFn: ({ id, ...datos }: { id: string } & Record<string, string>) => api(`/api/${recurso}/${id}`, { method: 'PATCH', body: datos }),
      onSuccess: alTerminar,
    }),
    eliminar: useMutation({
      mutationFn: (id: string) => api(`/api/${recurso}/${id}`, { method: 'DELETE' }),
      onSuccess: alTerminar,
    }),
  };
}
