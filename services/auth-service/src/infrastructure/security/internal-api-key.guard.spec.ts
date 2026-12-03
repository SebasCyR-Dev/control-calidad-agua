import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { InternalApiKeyGuard } from './internal-api-key.guard';

const contexto = (headers: Record<string, unknown>) =>
  ({ switchToHttp: () => ({ getRequest: () => ({ headers }) }) }) as unknown as ExecutionContext;

describe('InternalApiKeyGuard', () => {
  const guard = new InternalApiKeyGuard();
  const original = process.env.INTERNAL_API_KEY;
  afterEach(() => {
    if (original === undefined) delete process.env.INTERNAL_API_KEY;
    else process.env.INTERNAL_API_KEY = original;
  });

  it('acepta la clave correcta', () => {
    process.env.INTERNAL_API_KEY = 'clave-interna-larga';
    expect(guard.canActivate(contexto({ 'x-internal-key': 'clave-interna-larga' }))).toBe(true);
  });

  it.each([
    ['sin cabecera', {}],
    ['clave distinta', { 'x-internal-key': 'otra-clave' }],
    ['misma longitud, distinta', { 'x-internal-key': 'clave-interna-larhs' }],
  ])('rechaza: %s', (_n, headers) => {
    process.env.INTERNAL_API_KEY = 'clave-interna-larga';
    expect(() => guard.canActivate(contexto(headers))).toThrow(UnauthorizedException);
  });

  it('falla cerrado si INTERNAL_API_KEY no está definida', () => {
    delete process.env.INTERNAL_API_KEY;
    expect(() => guard.canActivate(contexto({ 'x-internal-key': '' }))).toThrow(UnauthorizedException);
    expect(() => guard.canActivate(contexto({ 'x-internal-key': 'x' }))).toThrow(UnauthorizedException);
  });
});
