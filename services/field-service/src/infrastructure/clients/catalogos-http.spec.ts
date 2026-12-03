import { DependenciaNoDisponibleError } from '../../domain/errores';
import { CatalogoGeograficoHttp, CatalogoUsuariosHttp } from './catalogos-http';
import { porLotes } from './http-interno';

const respuesta = (cuerpo: unknown, status = 200) =>
  Promise.resolve({ ok: status < 400, status, json: async () => cuerpo } as Response);

describe('adaptadores HTTP hacia otros microservicios', () => {
  let fetchMock: jest.SpyInstance;
  beforeEach(() => {
    fetchMock = jest.spyOn(global, 'fetch');
  });
  afterEach(() => fetchMock.mockRestore());

  const geo = new CatalogoGeograficoHttp('http://geo:3002', 'clave-x');
  const usuarios = new CatalogoUsuariosHttp('http://auth:3001', 'clave-x');

  it('geo: envía la clave de servicio y arma la consulta con ids e inactivos', async () => {
    fetchMock.mockReturnValue(respuesta([{ id: 'a' }]));
    const r = await geo.cuerposAgua({ ids: ['a', 'b'], incluirInactivos: true });

    expect(r).toEqual([{ id: 'a' }]);
    const [url, opciones] = fetchMock.mock.calls[0];
    expect(url).toBe('http://geo:3002/internal/cuerpos-agua?ids=a%2Cb&inactivos=true');
    expect(opciones.headers['x-internal-key']).toBe('clave-x');
  });

  it('geo: filtra por departamento sin ids', async () => {
    fetchMock.mockReturnValue(respuesta([]));
    await geo.cuerposAgua({ departamentoId: 'dep-1' });
    expect(fetchMock.mock.calls[0][0]).toBe('http://geo:3002/internal/cuerpos-agua?departamentoId=dep-1');
  });

  it('geo: una lista de ids vacía no hace ninguna petición', async () => {
    expect(await geo.cuerposAgua({ ids: [] })).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('divide en lotes de 200 ids (límite del endpoint interno) y junta los resultados', async () => {
    fetchMock.mockImplementation(() => respuesta([{ id: 'x' }]));
    const ids = Array.from({ length: 450 }, (_, i) => `id-${i}`);
    const r = await usuarios.porIds(ids);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(r).toHaveLength(3);
  });

  it('auth: ids vacíos no hacen petición', async () => {
    expect(await usuarios.porIds([])).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('un error HTTP del otro servicio se traduce a DependenciaNoDisponibleError', async () => {
    fetchMock.mockReturnValue(respuesta({}, 401));
    await expect(usuarios.porIds(['a'])).rejects.toThrow(DependenciaNoDisponibleError);
  });

  it('un fallo de red o timeout también', async () => {
    fetchMock.mockRejectedValue(new Error('ECONNREFUSED'));
    await expect(geo.cuerposAgua({ ids: ['a'] })).rejects.toThrow(/geo-service no responde/);
  });
});

describe('porLotes', () => {
  it('parte una lista en lotes del tamaño pedido', () => {
    expect(porLotes([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(porLotes([], 2)).toEqual([]);
  });
});
