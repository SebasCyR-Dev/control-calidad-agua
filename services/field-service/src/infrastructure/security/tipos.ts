import { Rol } from '../../domain/rol';

/** Contenido del JWT emitido por auth-service. */
export interface JwtPayload {
  sub: string;
  rol: Rol;
  nombre: string;
}

/** Usuario autenticado que viaja en `request.user` tras validar el JWT. */
export interface UsuarioAutenticado {
  id: string;
  rol: Rol;
  nombre: string;
}
