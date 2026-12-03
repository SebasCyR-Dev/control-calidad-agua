import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { DependenciaNoDisponibleError, ErrorDeDominio, NoEncontradoError } from '../../domain/errores';

/** Traduce errores del dominio a respuestas HTTP: el dominio nunca conoce códigos de estado. */
@Catch(ErrorDeDominio)
export class ErrorDeDominioFilter implements ExceptionFilter {
  catch(error: ErrorDeDominio, host: ArgumentsHost) {
    const status =
      error instanceof NoEncontradoError
        ? HttpStatus.NOT_FOUND
        : error instanceof DependenciaNoDisponibleError
          ? HttpStatus.SERVICE_UNAVAILABLE
          : HttpStatus.INTERNAL_SERVER_ERROR;

    host.switchToHttp().getResponse().status(status).json({
      statusCode: status,
      error: error.name,
      message: error.message,
    });
  }
}
