import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { JwtPayload, UsuarioAutenticado } from './tipos';

/**
 * Valida el JWT emitido por auth-service (mismo JWT_SECRET) y deja el usuario en `request.user`.
 * Cada microservicio se protege solo: no depende de que el gateway haya filtrado antes.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const [tipo, token] = String(request.headers?.authorization ?? '').split(' ');
    if (tipo !== 'Bearer' || !token) {
      throw new UnauthorizedException('Falta el token de acceso');
    }
    try {
      const payload = await this.jwt.verifyAsync<JwtPayload>(token);
      const usuario: UsuarioAutenticado = {
        id: payload.sub,
        rol: payload.rol,
        nombre: payload.nombre,
      };
      request.user = usuario;
      return true;
    } catch {
      throw new UnauthorizedException('Token inválido o expirado');
    }
  }
}
