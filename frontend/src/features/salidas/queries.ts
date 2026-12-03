import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../shared/api/client';
import type {
  DatosMuestreo,
  DatosSalida,
  Medio,
  MuestreoPendienteVista,
  MuestreoVista,
  ReporteComunidades,
  SalidaDetalleVista,
  SalidaVista,
} from '../../shared/api/types';

export interface FiltrosSalidas {
  departamentoId?: string;
  cuerpoAguaId?: string;
  tecnicoId?: string;
  desde?: string;
  hasta?: string;
}

export const clavesCampo = {
  todo: ['campo'] as const,
  salidas: (f: FiltrosSalidas) => ['campo', 'salidas', f] as const,
  salida: (id: string) => ['campo', 'salida', id] as const,
  pendientes: ['campo', 'pendientes'] as const,
  reporte: (desde?: string, hasta?: string) => ['campo', 'reporte', desde ?? '', hasta ?? ''] as const,
};

export const useSalidas = (filtros: FiltrosSalidas = {}) =>
  useQuery({ queryKey: clavesCampo.salidas(filtros), queryFn: () => api<SalidaVista[]>('/api/salidas-campo', { params: { ...filtros } }) });

export const useSalida = (id?: string) =>
  useQuery({ queryKey: clavesCampo.salida(id ?? ''), queryFn: () => api<SalidaDetalleVista>(`/api/salidas-campo/${id}`), enabled: !!id });

export const useMuestreosPendientes = (habilitado = true) =>
  useQuery({ queryKey: clavesCampo.pendientes, queryFn: () => api<MuestreoPendienteVista[]>('/api/muestreos/pendientes'), enabled: habilitado });

export const useReporteComunidades = (desde?: string, hasta?: string) =>
  useQuery({
    queryKey: clavesCampo.reporte(desde, hasta),
    queryFn: () => api<ReporteComunidades>('/api/reportes/comunidades', { params: { desde, hasta } }),
  });

/** Casi todo lo de campo se relaciona: tras cualquier cambio se refresca todo (y la página pública si se publicó algo). */
function useInvalidarCampo() {
  const qc = useQueryClient();
  return (publico = false) => {
    qc.invalidateQueries({ queryKey: clavesCampo.todo });
    if (publico) qc.invalidateQueries({ queryKey: ['publico'] });
  };
}

export const useCrearSalida = () => {
  const invalidar = useInvalidarCampo();
  return useMutation({ mutationFn: (d: DatosSalida) => api<SalidaVista>('/api/salidas-campo', { method: 'POST', body: d }), onSuccess: () => invalidar() });
};

export const useEditarSalida = () => {
  const invalidar = useInvalidarCampo();
  return useMutation({
    mutationFn: ({ id, ...cambios }: { id: string } & Partial<DatosSalida>) => api<SalidaVista>(`/api/salidas-campo/${id}`, { method: 'PATCH', body: cambios }),
    onSuccess: () => invalidar(),
  });
};

export const useEliminarSalida = () => {
  const invalidar = useInvalidarCampo();
  return useMutation({ mutationFn: (id: string) => api(`/api/salidas-campo/${id}`, { method: 'DELETE' }), onSuccess: () => invalidar() });
};

export const useRegistrarMuestreo = (salidaId: string) => {
  const invalidar = useInvalidarCampo();
  return useMutation({
    mutationFn: (d: DatosMuestreo) => api<MuestreoVista>(`/api/salidas-campo/${salidaId}/muestreos`, { method: 'POST', body: d }),
    onSuccess: () => invalidar(),
  });
};

export const usePublicarMuestreo = () => {
  const invalidar = useInvalidarCampo();
  return useMutation({ mutationFn: (id: string) => api<MuestreoVista>(`/api/muestreos/${id}/publicar`, { method: 'PATCH' }), onSuccess: () => invalidar(true) });
};

export const useEliminarMuestreo = () => {
  const invalidar = useInvalidarCampo();
  return useMutation({ mutationFn: (id: string) => api(`/api/muestreos/${id}`, { method: 'DELETE' }), onSuccess: () => invalidar() });
};

export const useSubirMedioMuestreo = (muestreoId: string) => {
  const invalidar = useInvalidarCampo();
  return useMutation({
    mutationFn: (archivo: File) => {
      const formulario = new FormData();
      formulario.append('archivo', archivo);
      return api<Medio>(`/api/muestreos/${muestreoId}/medios`, { method: 'POST', body: formulario });
    },
    onSuccess: () => invalidar(),
  });
};

export const useQuitarMedioMuestreo = (muestreoId: string) => {
  const invalidar = useInvalidarCampo();
  return useMutation({
    mutationFn: (medioId: string) => api(`/api/muestreos/${muestreoId}/medios/${medioId}`, { method: 'DELETE' }),
    onSuccess: () => invalidar(),
  });
};
