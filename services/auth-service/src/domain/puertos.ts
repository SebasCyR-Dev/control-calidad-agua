/**
 * Puertos (hexagonal): lo que el dominio y los casos de uso necesitan del exterior.
 * Clases abstractas = tipo + token de inyección, sin importar ningún framework.
 */
import { Rol } from './rol';
import { Usuario } from './usuario';

export abstract class UsuarioRepositorio {
  abstract buscarPorId(id: string): Promise<Usuario | null>;
  abstract buscarPorIds(ids: string[]): Promise<Usuario[]>;
  /** El correo ya viene normalizado (minúsculas, sin espacios). */
  abstract buscarPorEmail(email: string): Promise<Usuario | null>;
  abstract listar(filtros: { rol?: Rol; incluirInactivos?: boolean }): Promise<Usuario[]>;
  /** Inserta o actualiza. @throws ConflictoError si el correo ya existe */
  abstract guardar(usuario: Usuario): Promise<void>;
  abstract contar(): Promise<number>;
  abstract contarAdminsActivos(): Promise<number>;
}

/** Hash de contraseñas (bcrypt hoy; argon2 mañana sin tocar los casos de uso). */
export abstract class HasheadorClaves {
  abstract hashear(plano: string): Promise<string>;
  abstract comparar(plano: string, hash: string): Promise<boolean>;
}

export interface DatosToken {
  sub: string;
  rol: Rol;
  nombre: string;
}

/** Emisión de tokens de acceso (JWT hoy). */
export abstract class EmisorTokens {
  abstract emitir(datos: DatosToken): Promise<string>;
}
