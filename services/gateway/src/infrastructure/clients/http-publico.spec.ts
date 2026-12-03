import { DependenciaNoDisponibleError } from '../../domain/errores';
import { FieldPublicoHttp, GeoPublicoHttp } from './http-publico';

const respuesta = (cuerpo: unknown, status = 200) =>
  Promise.resolve({
    status,
    headers: { get: () => (cuerpo === null ? null : 'application/json; charset=utf-8') },
    json: async () => cuerpo,
  } as unknown as Response);

describe('adaptadores HTTP de la API pública', () => {
  let fetchMock: jest.SpyInstance;
  beforeEach(() => {
    fetchMock = jest.spyOn(global, 'fetch');
  });
  afterEach(() => fetchMock.mockRestore());

  const geo = new GeoPublicoHttp('http://geo:3002');
  const field = new FieldPublicoHttp('http://field:3003');

  it('geo: lista el catálogo público', async () => {
    fetchMock.mockReturnValue(respuesta([{ id: 'a' }]));
    expect(await geo.listar()).toEqual([{ id: 'a' }]);
    expect(fetchMock.mock.calls[0][0]).toBe('http://geo:3002/public/cuerpos-agua');
  });

  it('geo: 404 → null (no existe o está dado de baja)', async () => {
    fetchMock.mockReturnValue(respuesta({ message: 'no' }, 404));
    expect(await geo.obtener('x')).toBeNull();
  });

  it('un 5xx, un fallo de red o un rechazo inesperado → DependenciaNoDisponibleError', async () => {
    fetchMock.mockReturnValue(respuesta({}, 500));
    await expect(geo.listar()).rejects.toThrow(DependenciaNoDisponibleError);
    fetchMock.mockRejectedValue(new Error('ECONNREFUSED'));
    await expect(field.historial('a')).rejects.toThrow(/field-service no responde/);
    fetchMock.mockReturnValue(respuesta({}, 400));
    await expect(field.estados(['a'])).rejects.toThrow(DependenciaNoDisponibleError);
  });

  it('field: estados en lotes de 200 ids', async () => {
    fetchMock.mockImplementation(() => respuesta([{ cuerpoAguaId: 'x' }]));
    const ids = Array.from({ length: 450 }, (_, i) => `id-${i}`);
    const r = await field.estados(ids);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(r).toHaveLength(3);
    expect(fetchMock.mock.calls[0][0]).toContain('/public/estados?ids=id-0,id-1');
  });

  it('field: historial público de un cuerpo de agua', async () => {
    fetchMock.mockReturnValue(respuesta([{ id: 'r1' }]));
    expect(await field.historial('c1')).toEqual([{ id: 'r1' }]);
    expect(fetchMock.mock.calls[0][0]).toBe('http://field:3003/public/cuerpos-agua/c1/historial');
  });
});
