import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import {
  ConflictoError,
  ErrorDeDominio,
  NoAutenticadoError,
  NoEncontradoError,
} from '../../domain/errores';

/** Traduce errores del dominio a respuestas HTTP: el dominio nunca conoce códigos de estado. */
@Catch(ErrorDeDominio)
export class ErrorDeDominioFilter implements ExceptionFilter {
  catch(error: ErrorDeDominio, host: ArgumentsHost) {
    const status =
      error instanceof NoAutenticadoError
        ? HttpStatus.UNAUTHORIZED
        : error instanceof NoEncontradoError
          ? HttpStatus.NOT_FOUND
          : error instanceof ConflictoError
            ? HttpStatus.CONFLICT
            : HttpStatus.BAD_REQUEST;

    host.switchToHttp().getResponse().status(status).json({
      statusCode: status,
      error: error.name,
      message: error.message,
    });
  }
}
