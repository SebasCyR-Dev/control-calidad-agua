import { Rol } from '../domain/rol';
import { Usuario } from '../domain/usuario';

/** Lo que sale hacia afuera: jamás incluye el hash de la contraseña. */
export interface UsuarioVista {
  id: string;
  nombre: string;
  email: string;
  rol: Rol;
  activo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export function aVista(u: Usuario): UsuarioVista {
  return {
    id: u.id,
    nombre: u.nombre,
    email: u.email,
    rol: u.rol,
    activo: u.activo,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
  };
}
