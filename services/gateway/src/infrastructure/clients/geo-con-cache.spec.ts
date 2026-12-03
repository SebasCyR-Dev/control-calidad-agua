import { detalleGeo, GeoFalso } from '../../application/testing/en-memoria';
import { GeoConCache } from './geo-con-cache';

function entorno(ttl = 1_000) {
  const interno = new GeoFalso([detalleGeo('c1', 'Río')]);
  const listar = jest.spyOn(interno, 'listar');
  let reloj = 0;
  const cache = new GeoConCache(interno, ttl, () => reloj);
  return { interno, listar, cache, avanzar: (ms: number) => (reloj += ms) };
}

describe('GeoConCache (decorador)', () => {
  it('reutiliza el listado dentro del TTL y vuelve a consultar al vencer', async () => {
    const { cache, listar, avanzar } = entorno(1_000);
    await cache.listar();
    await cache.listar();
    expect(listar).toHaveBeenCalledTimes(1);
    avanzar(1_001);
    await cache.listar();
    expect(listar).toHaveBeenCalledTimes(2);
  });

  it('las peticiones simultáneas comparten una sola consulta', async () => {
    const { cache, listar } = entorno();
    await Promise.all([cache.listar(), cache.listar(), cache.listar()]);
    expect(listar).toHaveBeenCalledTimes(1);
  });

  it('NO guarda los errores: la siguiente petición reintenta', async () => {
    const { cache, interno, listar } = entorno();
    interno.caido = true;
    await expect(cache.listar()).rejects.toThrow();
    interno.caido = false;
    await expect(cache.listar()).resolves.toHaveLength(1);
    expect(listar).toHaveBeenCalledTimes(2);
  });

  it('el detalle se pide siempre fresco', async () => {
    const { cache, interno } = entorno();
    const obtener = jest.spyOn(interno, 'obtener');
    await cache.obtener('c1');
    await cache.obtener('c1');
    expect(obtener).toHaveBeenCalledTimes(2);
  });
});
