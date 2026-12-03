import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import type { Rol } from '../../shared/api/types';
import { EmptyState, LoadingBlock } from '../../shared/ui';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from './AuthContext';

/** Ruta privada: exige sesión. Mientras se verifica el token muestra una pantalla de carga. */
export function RequireAuth() {
  const { estado } = useAuth();
  const ubicacion = useLocation();
  if (estado === 'verificando') return <LoadingBlock texto="Verificando tu sesión…" />;
  if (estado === 'anonimo') return <Navigate to="/login" replace state={{ desde: ubicacion.pathname + ubicacion.search }} />;
  return <Outlet />;
}

/** Restringe una sección a ciertos roles (el servidor también lo valida: esto es solo experiencia de usuario). */
export function RequireRole({ roles, children }: { roles: Rol[]; children: ReactNode }) {
  const { tieneRol } = useAuth();
  if (!tieneRol(...roles)) {
    return (
      <EmptyState
        icon={ShieldAlert}
        titulo="No tienes acceso a esta sección"
        descripcion="Tu rol no permite ver esta página. Si crees que es un error, contacta a un administrador."
      />
    );
  }
  return <>{children}</>;
}

/** Si ya hay sesión, el login redirige al panel. */
export function RedirectIfAuthenticated({ children }: { children: ReactNode }) {
  const { estado } = useAuth();
  if (estado === 'autenticado') return <Navigate to="/panel" replace />;
  return <>{children}</>;
}
