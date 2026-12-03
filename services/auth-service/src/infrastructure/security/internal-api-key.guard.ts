import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';

/**
 * Protege los endpoints /internal/* (solo para otros microservicios).
 * Compara la cabecera `x-internal-key` con INTERNAL_API_KEY en tiempo constante.
 * Si la variable no está definida, TODO se rechaza (falla cerrado).
 */
@Injectable()
export class InternalApiKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const esperada = process.env.INTERNAL_API_KEY;
    const recibida = context.switchToHttp().getRequest().headers?.['x-internal-key'];
    if (!esperada || typeof recibida !== 'string') {
      throw new UnauthorizedException('Clave de servicio requerida');
    }
    const a = Buffer.from(esperada);
    const b = Buffer.from(recibida);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new UnauthorizedException('Clave de servicio inválida');
    }
    return true;
  }
}
