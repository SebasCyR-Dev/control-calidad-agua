import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Rol } from '../../domain/rol';
import { JwtAuthGuard } from './jwt-auth.guard';
import { JwtEmisorTokens } from './jwt-emisor-tokens';
import { RolesGuard } from './roles.guard';

const contexto = (request: Record<string, unknown>) =>
  ({
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => undefined,
    getClass: () => undefined,
  }) as unknown as ExecutionContext;

describe('JwtEmisorTokens + JwtAuthGuard (ida y vuelta)', () => {
  const jwt = new JwtService({ secret: 'secreto-de-prueba', signOptions: { expiresIn: '8h' } });
  const guard = new JwtAuthGuard(jwt);

  it('un token emitido por el adaptador es aceptado por el guard', async () => {
    const token = await new JwtEmisorTokens(jwt).emitir({ sub: 'u1', rol: Rol.ADMIN, nombre: 'Ana' });
    const request: Record<string, unknown> = { headers: { authorization: `Bearer ${token}` } };
    await expect(guard.canActivate(contexto(request))).resolves.toBe(true);
    expect(request.user).toEqual({ id: 'u1', rol: Rol.ADMIN, nombre: 'Ana' });
  });

  it('rechaza sin cabecera Authorization', async () => {
    await expect(guard.canActivate(contexto({ headers: {} }))).rejects.toThrow(UnauthorizedException);
  });

  it('rechaza un esquema distinto de Bearer', async () => {
    const request = { headers: { authorization: 'Basic abc' } };
    await expect(guard.canActivate(contexto(request))).rejects.toThrow(UnauthorizedException);
  });

  it('rechaza un token firmado con otro secreto', async () => {
    const ajeno = await new JwtService({ secret: 'otro' }).signAsync({ sub: 'u1' });
    const request = { headers: { authorization: `Bearer ${ajeno}` } };
    await expect(guard.canActivate(contexto(request))).rejects.toThrow(UnauthorizedException);
  });

  it('rechaza un token expirado', async () => {
    const vencido = await jwt.signAsync({ sub: 'u1' }, { expiresIn: -10 });
    const request = { headers: { authorization: `Bearer ${vencido}` } };
    await expect(guard.canActivate(contexto(request))).rejects.toThrow(UnauthorizedException);
  });
});

describe('RolesGuard', () => {
  const conRoles = (roles: Rol[] | undefined) =>
    new RolesGuard({ getAllAndOverride: jest.fn().mockReturnValue(roles) } as unknown as Reflector);

  it('deja pasar si la ruta no exige roles', () => {
    expect(conRoles(undefined).canActivate(contexto({ user: { rol: Rol.TECNICO } }))).toBe(true);
  });

  it('permite el rol requerido y prohíbe otro', () => {
    expect(conRoles([Rol.ADMIN]).canActivate(contexto({ user: { rol: Rol.ADMIN } }))).toBe(true);
    expect(() => conRoles([Rol.ADMIN]).canActivate(contexto({ user: { rol: Rol.TECNICO } }))).toThrow(
      ForbiddenException,
    );
  });

  it('prohíbe si no hay usuario autenticado', () => {
    expect(() => conRoles([Rol.ADMIN]).canActivate(contexto({}))).toThrow(ForbiddenException);
  });
});
