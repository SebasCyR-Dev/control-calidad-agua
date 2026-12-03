import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Rol } from '../../domain/rol';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';

const contexto = (request: Record<string, unknown>) =>
  ({
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => undefined,
    getClass: () => undefined,
  }) as unknown as ExecutionContext;

describe('JwtAuthGuard', () => {
  const jwt = new JwtService({ secret: 'secreto-de-prueba' });
  const guard = new JwtAuthGuard(jwt);

  it('acepta un token válido y deja el usuario en request.user', async () => {
    const token = await jwt.signAsync({ sub: 'u1', rol: Rol.TECNICO, nombre: 'Ana' });
    const request: Record<string, unknown> = { headers: { authorization: `Bearer ${token}` } };
    await expect(guard.canActivate(contexto(request))).resolves.toBe(true);
    expect(request.user).toEqual({ id: 'u1', rol: Rol.TECNICO, nombre: 'Ana' });
  });

  it('rechaza sin cabecera, con esquema distinto de Bearer o firmado con otro secreto', async () => {
    await expect(guard.canActivate(contexto({ headers: {} }))).rejects.toThrow(UnauthorizedException);
    await expect(guard.canActivate(contexto({ headers: { authorization: 'Basic abc' } }))).rejects.toThrow(
      UnauthorizedException,
    );
    const ajeno = await new JwtService({ secret: 'otro' }).signAsync({ sub: 'u1' });
    await expect(
      guard.canActivate(contexto({ headers: { authorization: `Bearer ${ajeno}` } })),
    ).rejects.toThrow(UnauthorizedException);
  });
});

describe('RolesGuard', () => {
  const conRoles = (roles: Rol[] | undefined) =>
    new RolesGuard({ getAllAndOverride: jest.fn().mockReturnValue(roles) } as unknown as Reflector);

  it('deja pasar si la ruta no exige roles', () => {
    expect(conRoles(undefined).canActivate(contexto({ user: { rol: Rol.TECNICO } }))).toBe(true);
  });

  it('permite el rol requerido y prohíbe otro o ausencia de usuario', () => {
    expect(conRoles([Rol.TECNICO]).canActivate(contexto({ user: { rol: Rol.TECNICO } }))).toBe(true);
    expect(() => conRoles([Rol.ADMIN]).canActivate(contexto({ user: { rol: Rol.TECNICO } }))).toThrow(
      ForbiddenException,
    );
    expect(() => conRoles([Rol.ADMIN]).canActivate(contexto({}))).toThrow(ForbiddenException);
  });
});
