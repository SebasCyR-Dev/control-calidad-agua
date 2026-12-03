export enum Rol {
  ADMIN = 'ADMIN',
  TECNICO = 'TECNICO',
}

/** Usuario autenticado que viaja en `request.user` tras validar el JWT. */
export interface UsuarioAutenticado {
  id: string;
  rol: Rol;
  nombre: string;
}

export interface JwtPayload {
  sub: string;
  rol: Rol;
  nombre: string;
}
