import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../shared/api/client';
import type { Rol, Usuario } from '../../shared/api/types';

export const clavesUsuarios = {
  todos: ['usuarios'] as const,
  lista: (filtros: { rol?: Rol; inactivos?: boolean }) => ['usuarios', filtros] as const,
};

export const useUsuarios = (filtros: { rol?: Rol; inactivos?: boolean } = {}) =>
  useQuery({
    queryKey: clavesUsuarios.lista(filtros),
    queryFn: () => api<Usuario[]>('/api/usuarios', { params: { rol: filtros.rol, inactivos: filtros.inactivos || undefined } }),
  });

export interface DatosUsuario {
  nombre: string;
  email: string;
  password?: string;
  rol: Rol;
}

function useMutacionUsuarios<T>(fn: (datos: T) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries({ queryKey: clavesUsuarios.todos }) });
}

export const useCrearUsuario = () =>
  useMutacionUsuarios((d: DatosUsuario) => api<Usuario>('/api/usuarios', { method: 'POST', body: d }));

export const useEditarUsuario = () =>
  useMutacionUsuarios(({ id, ...cambios }: { id: string } & Partial<DatosUsuario> & { activo?: boolean }) =>
    api<Usuario>(`/api/usuarios/${id}`, { method: 'PATCH', body: cambios }),
  );

export const useDarDeBajaUsuario = () =>
  useMutacionUsuarios((id: string) => api<Usuario>(`/api/usuarios/${id}`, { method: 'DELETE' }));
