import { QueryFailedError } from 'typeorm';
import { ConflictoError } from '../../domain/errores';

const UNIQUE_VIOLATION = '23505';
const FOREIGN_KEY_VIOLATION = '23503';

/**
 * Traduce restricciones de PostgreSQL a errores del dominio (los adaptadores
 * no deben filtrar detalles del motor hacia arriba). Otros errores se relanzan.
 */
export function traducirErrorDb(
  error: unknown,
  mensajes: { duplicado?: string; enUso?: string },
): never {
  if (error instanceof QueryFailedError) {
    const code = (error.driverError as { code?: string } | undefined)?.code;
    if (code === UNIQUE_VIOLATION) {
      throw new ConflictoError(mensajes.duplicado ?? 'Ya existe un registro con esos datos');
    }
    if (code === FOREIGN_KEY_VIOLATION) {
      throw new ConflictoError(mensajes.enUso ?? 'El registro está relacionado con otros datos');
    }
  }
  throw error;
}
