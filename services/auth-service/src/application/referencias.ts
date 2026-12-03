import { UsuarioRepositorio } from '../domain/puertos';
import { Rol } from '../domain/rol';

/** Datos mínimos de un usuario para otros servicios (nunca correo ni hash). */
export interface UsuarioReferencia {
  id: string;
  nombre: string;
  rol: Rol;
  activo: boolean;
}

/** Consulta interna entre microservicios: resuelve ids a nombre/rol/estado (incluye dados de baja). */
export class ObtenerUsuariosPorIds {
  constructor(private readonly usuarios: UsuarioRepositorio) {}

  async ejecutar(ids: string[]): Promise<UsuarioReferencia[]> {
    const unicos = [...new Set(ids)];
    return (await this.usuarios.buscarPorIds(unicos)).map((u) => ({
      id: u.id,
      nombre: u.nombre,
      rol: u.rol,
      activo: u.activo,
    }));
  }
}
