import { useQuery } from '@tanstack/react-query';
import { api } from '../../shared/api/client';
import type { CuerpoAguaPublico, DetalleCuerpoAguaPublico } from '../../shared/api/types';

export const clavesPublico = {
  lista: ['publico', 'cuerpos'] as const,
  detalle: (id: string) => ['publico', 'cuerpos', id] as const,
};

export const useCuerposPublicos = () =>
  useQuery({
    queryKey: clavesPublico.lista,
    queryFn: () => api<CuerpoAguaPublico[]>('/api/public/cuerpos-agua'),
    staleTime: 30_000,
  });

export const useCuerpoPublico = (id: string) =>
  useQuery({
    queryKey: clavesPublico.detalle(id),
    queryFn: () => api<DetalleCuerpoAguaPublico>(`/api/public/cuerpos-agua/${id}`),
  });
