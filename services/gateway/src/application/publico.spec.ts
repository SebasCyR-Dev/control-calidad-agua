import { NoEncontradoError } from '../domain/errores';
import { ListarCuerposAguaPublicos, ObtenerCuerpoAguaPublico } from './publico';
import { detalleGeo, GeoFalso, ResultadosFalsos } from './testing/en-memoria';

function entorno() {
  const geo = new GeoFalso([detalleGeo('c1', 'Río Piraí'), detalleGeo('c2', 'Laguna Azul', { tipo: 'LAGO' })]);
  const resultados = new ResultadosFalsos();
  return {
    geo,
    resultados,
    listar: new ListarCuerposAguaPublicos(geo, resultados),
    obtener: new ObtenerCuerpoAguaPublico(geo, resultados),
  };
}

describe('ListarCuerposAguaPublicos', () => {
  it('une el catálogo (geo) con el estado (field): imagen, nombre, tipo y estado', async () => {
    const { listar, resultados } = entorno();
    resultados.estadosGuardados = [{ cuerpoAguaId: 'c1', estado: 'TURBIA', ntu: 25.5, fecha: '2026-05-01T10:00:00Z' }];

    const lista = await listar.ejecutar();

    expect(lista).toHaveLength(2);
    expect(lista[0]).toMatchObject({
      id: 'c1',
      nombre: 'Río Piraí',
      tipo: 'RIO',
      estado: 'TURBIA',
      ntu: 25.5,
      ultimaMedicion: '2026-05-01T10:00:00Z',
      ubicacion: { latitud: -17.7, longitud: -63.1 },
      departamento: { nombre: 'Santa Cruz' },
    });
    expect(lista[1]).toMatchObject({ id: 'c2', estado: 'SIN_DATOS', ntu: null, ultimaMedicion: null });
  });

  it('no incluye el artículo ni la galería completa en el listado', async () => {
    const lista = await entorno().listar.ejecutar();
    expect(lista[0]).not.toHaveProperty('articulo');
    expect(lista[0]).not.toHaveProperty('medios');
  });

  it('con catálogo vacío no consulta field-service', async () => {
    const { listar, geo, resultados } = entorno();
    geo.detalles.length = 0;
    expect(await listar.ejecutar()).toEqual([]);
    expect(resultados.llamadasEstados).toBe(0);
  });

  it('si field-service cae, igual lista los cuerpos con estado NO_DISPONIBLE', async () => {
    const { listar, resultados } = entorno();
    resultados.caido = true;
    const lista = await listar.ejecutar();
    expect(lista).toHaveLength(2);
    expect(lista.every((c) => c.estado === 'NO_DISPONIBLE')).toBe(true);
  });

  it('si geo-service cae, el error se propaga (sin catálogo no hay página)', async () => {
    const { listar, geo } = entorno();
    geo.caido = true;
    await expect(listar.ejecutar()).rejects.toThrow('geo caído');
  });
});

describe('ObtenerCuerpoAguaPublico', () => {
  it('devuelve galería, artículo, estado e historial', async () => {
    const { obtener, resultados } = entorno();
    resultados.estadosGuardados = [{ cuerpoAguaId: 'c1', estado: 'CLARA', ntu: 3, fecha: '2026-05-01T10:00:00Z' }];
    resultados.historialGuardado = [
      { id: 'r1', tipo: 'TURBIDEZ', fecha: '2026-05-01T10:00:00Z', resultado: { ntu: 3 } },
    ];

    const d = await obtener.ejecutar('c1');

    expect(d).toMatchObject({
      nombre: 'Río Piraí',
      estado: 'CLARA',
      articulo: 'Artículo informativo',
      medios: [{ url: '/media/a.jpg' }],
      historialDisponible: true,
    });
    expect(d.historial).toHaveLength(1);
  });

  it('404 si no existe o está dado de baja', async () => {
    await expect(entorno().obtener.ejecutar('nope')).rejects.toThrow(NoEncontradoError);
  });

  it('si field-service cae: estado NO_DISPONIBLE e historialDisponible=false (no un historial vacío engañoso)', async () => {
    const { obtener, resultados } = entorno();
    resultados.caido = true;
    const d = await obtener.ejecutar('c1');
    expect(d.estado).toBe('NO_DISPONIBLE');
    expect(d.historialDisponible).toBe(false);
    expect(d.historial).toEqual([]);
    expect(d.articulo).toBe('Artículo informativo'); // lo de geo sigue disponible
  });
});
