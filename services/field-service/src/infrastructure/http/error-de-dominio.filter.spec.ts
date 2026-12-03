import { ArgumentsHost } from '@nestjs/common';
import {
  ConflictoError,
  DependenciaNoDisponibleError,
  NoAutorizadoError,
  NoEncontradoError,
  ValidacionError,
} from '../../domain/errores';
import { ErrorDeDominioFilter } from './error-de-dominio.filter';

function ejecutar(error: Error) {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const host = { switchToHttp: () => ({ getResponse: () => ({ status }) }) } as unknown as ArgumentsHost;
  new ErrorDeDominioFilter().catch(error as never, host);
  return { codigo: status.mock.calls[0][0], cuerpo: json.mock.calls[0][0] };
}

describe('ErrorDeDominioFilter', () => {
  it.each([
    [new ValidacionError('inválido'), 400],
    [new NoAutorizadoError('no puedes'), 403],
    [new NoEncontradoError('no está'), 404],
    [new ConflictoError('duplicado'), 409],
    [new DependenciaNoDisponibleError('auth caído'), 503],
  ])('%s → HTTP %s', (error, codigo) => {
    const r = ejecutar(error);
    expect(r.codigo).toBe(codigo);
    expect(r.cuerpo).toMatchObject({ message: error.message, error: error.constructor.name });
  });
});
