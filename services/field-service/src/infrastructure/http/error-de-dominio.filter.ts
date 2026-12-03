import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import {
  ConflictoError,
  DependenciaNoDisponibleError,
  ErrorDeDominio,
  NoAutorizadoError,
  NoEncontradoError,
} from '../../domain/errores';

const ESTADOS = new Map<new (m: string) => ErrorDeDominio, HttpStatus>([
  [NoAutorizadoError, HttpStatus.FORBIDDEN],
  [NoEncontradoError, HttpStatus.NOT_FOUND],
  [ConflictoError, HttpStatus.CONFLICT],
  [DependenciaNoDisponibleError, HttpStatus.SERVICE_UNAVAILABLE],
]);

/** Traduce errores del dominio a respuestas HTTP: el dominio nunca conoce códigos de estado. */
@Catch(ErrorDeDominio)
export class ErrorDeDominioFilter implements ExceptionFilter {
  catch(error: ErrorDeDominio, host: ArgumentsHost) {
    let status = HttpStatus.BAD_REQUEST; // ValidacionError y cualquier otro error de dominio
    for (const [clase, codigo] of ESTADOS) {
      if (error instanceof clase) status = codigo;
    }
    host.switchToHttp().getResponse().status(status).json({
      statusCode: status,
      error: error.name,
      message: error.message,
    });
  }
}
