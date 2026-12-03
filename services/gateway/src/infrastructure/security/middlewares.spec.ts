import { JwtService } from '@nestjs/jwt';
import { autenticarJwt, Peticion, quitarCabecerasInternas, Respuesta } from './middlewares';

function respuestaFalsa() {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  return { res: { status } as unknown as Respuesta, status, json };
}
const peticion = (method: string, url: string, headers: Peticion['headers'] = {}): Peticion => ({
  method,
  originalUrl: url,
  headers,
});

describe('quitarCabecerasInternas', () => {
  it('elimina x-internal-key de lo que llega de afuera y deja pasar lo demás', () => {
    const req = peticion('GET', '/api/usuarios', { 'x-internal-key': 'robada', authorization: 'Bearer x' });
    const next = jest.fn();
    quitarCabecerasInternas(req, respuestaFalsa().res, next);
    expect(req.headers['x-internal-key']).toBeUndefined();
    expect(req.headers.authorization).toBe('Bearer x');
    expect(next).toHaveBeenCalledWith();
  });
});

describe('autenticarJwt', () => {
  const jwt = new JwtService({ secret: 'secreto-de-prueba' });
  const middleware = autenticarJwt((t) => jwt.verifyAsync(t));

  async function ejecutar(req: Peticion) {
    const { res, status, json } = respuestaFalsa();
    const next = jest.fn();
    await middleware(req, res, next);
    return { next, status, json };
  }

  it('deja pasar un token válido a una ruta protegida', async () => {
    const token = await jwt.signAsync({ sub: 'u1' });
    const { next, status } = await ejecutar(peticion('GET', '/api/usuarios', { authorization: `Bearer ${token}` }));
    expect(next).toHaveBeenCalled();
    expect(status).not.toHaveBeenCalled();
  });

  it.each([
    ['sin cabecera', undefined],
    ['esquema distinto de Bearer', 'Basic abc'],
    ['token basura', 'Bearer no-es-un-jwt'],
  ])('rechaza con 401 en ruta protegida: %s', async (_caso, authorization) => {
    const { next, status, json } = await ejecutar(
      peticion('GET', '/api/cuerpos-agua', authorization ? { authorization } : {}),
    );
    expect(next).not.toHaveBeenCalled();
    expect(status).toHaveBeenCalledWith(401);
    expect(json.mock.calls[0][0]).toMatchObject({ statusCode: 401 });
  });

  it('rechaza un token firmado con otro secreto o vencido', async () => {
    const ajeno = await new JwtService({ secret: 'otro' }).signAsync({ sub: 'u1' });
    const vencido = await jwt.signAsync({ sub: 'u1' }, { expiresIn: -10 });
    for (const token of [ajeno, vencido]) {
      const { status } = await ejecutar(peticion('GET', '/api/usuarios', { authorization: `Bearer ${token}` }));
      expect(status).toHaveBeenCalledWith(401);
    }
  });

  it('no pide token en login, página pública, archivos ni rutas no enrutadas', async () => {
    for (const [metodo, url] of [
      ['POST', '/api/auth/login'],
      ['GET', '/api/public/cuerpos-agua?x=1'],
      ['GET', '/media/a.jpg'],
      ['GET', '/api/internal/usuarios'],
    ]) {
      const { next, status } = await ejecutar(peticion(metodo, url));
      expect(next).toHaveBeenCalled();
      expect(status).not.toHaveBeenCalled();
    }
  });

  it('ignora la query string al decidir (no se puede evadir con ?)', async () => {
    const { status } = await ejecutar(peticion('GET', '/api/usuarios?foo=/api/public'));
    expect(status).toHaveBeenCalledWith(401);
  });
});
