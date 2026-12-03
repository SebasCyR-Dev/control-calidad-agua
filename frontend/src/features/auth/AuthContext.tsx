import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, configurarApi } from '../../shared/api/client';
import type { Rol, Sesion, Usuario } from '../../shared/api/types';
import { almacen } from '../../shared/hooks/hooks';

const CLAVE_TOKEN = 'aquacontrol.token';

type Estado = 'verificando' | 'autenticado' | 'anonimo';

interface ContextoAuth {
  estado: Estado;
  usuario: Usuario | null;
  esAdmin: boolean;
  esTecnico: boolean;
  tieneRol: (...roles: Rol[]) => boolean;
  iniciarSesion: (email: string, password: string) => Promise<Usuario>;
  cerrarSesion: () => void;
}

const AuthContext = createContext<ContextoAuth | null>(null);

/**
 * Provee la sesión a toda la app (patrón Context + Provider).
 * El token vive en localStorage; al abrir la app se verifica con /auth/me para refrescar los datos
 * del usuario y detectar que fue dado de baja o que el token venció.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const tokenRef = useRef<string | null>(almacen.leer(CLAVE_TOKEN));
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [estado, setEstado] = useState<Estado>(tokenRef.current ? 'verificando' : 'anonimo');
  const queryClient = useQueryClient();

  const cerrarSesion = useCallback(() => {
    tokenRef.current = null;
    almacen.borrar(CLAVE_TOKEN);
    setUsuario(null);
    setEstado('anonimo');
    queryClient.clear(); // no dejar datos de la sesión anterior en memoria
  }, [queryClient]);

  // El cliente HTTP lee el token de aquí y avisa cuando el servidor lo rechaza.
  configurarApi({ obtenerToken: () => tokenRef.current, alExpirarSesion: cerrarSesion });

  useEffect(() => {
    if (!tokenRef.current) return;
    let activo = true;
    api<Usuario>('/api/auth/me')
      .then((u) => {
        if (!activo) return;
        setUsuario(u);
        setEstado('autenticado');
      })
      .catch(() => activo && cerrarSesion());
    return () => {
      activo = false;
    };
  }, [cerrarSesion]);

  const iniciarSesion = useCallback(async (email: string, password: string) => {
    const sesion = await api<Sesion>('/api/auth/login', { method: 'POST', body: { email: email.trim(), password } });
    tokenRef.current = sesion.accessToken;
    almacen.guardar(CLAVE_TOKEN, sesion.accessToken);
    setUsuario(sesion.usuario);
    setEstado('autenticado');
    return sesion.usuario;
  }, []);

  const valor = useMemo<ContextoAuth>(
    () => ({
      estado,
      usuario,
      esAdmin: usuario?.rol === 'ADMIN',
      esTecnico: usuario?.rol === 'TECNICO',
      tieneRol: (...roles) => !!usuario && roles.includes(usuario.rol),
      iniciarSesion,
      cerrarSesion,
    }),
    [estado, usuario, iniciarSesion, cerrarSesion],
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth(): ContextoAuth {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}
