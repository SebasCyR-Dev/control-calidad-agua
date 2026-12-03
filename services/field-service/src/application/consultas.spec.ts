import { ValidacionError } from '../domain/errores';
import { ClasificacionTurbidez } from '../domain/turbidez';
import {
  GenerarReporteComunidades,
  ObtenerEstadosPublicos,
  ObtenerHistorialPublico,
} from './consultas';
import { ConsultasFalsas, cuerpoRef, GeoEnMemoria } from './testing/en-memoria';

describe('ObtenerEstadosPublicos', () => {
  it('clasifica el último NTU publicado y marca SIN_DATOS a los demás (0 NTU es un dato válido)', async () => {
    const consultas = new ConsultasFalsas();
    consultas.ultimas = [
      { cuerpoAguaId: 'c1', ntu: 25, fecha: new Date('2026-05-01') },
      { cuerpoAguaId: 'c3', ntu: 0, fecha: new Date('2026-05-02') },
    ];
    const r = await new ObtenerEstadosPublicos(consultas).ejecutar(['c1', 'c2', 'c3', 'c1']);
    expect(r.map((e) => [e.cuerpoAguaId, e.estado])).toEqual([
      ['c1', ClasificacionTurbidez.TURBIA],
      ['c2', 'SIN_DATOS'],
      ['c3', ClasificacionTurbidez.MUY_CLARA],
    ]);
    expect(r[1]).toMatchObject({ ntu: null, fecha: null });
  });

  it('limita la cantidad de ids por consulta', async () => {
    const ids = Array.from({ length: 201 }, (_, i) => `id-${i}`);
    await expect(new ObtenerEstadosPublicos(new ConsultasFalsas()).ejecutar(ids)).rejects.toThrow(ValidacionError);
  });
});

describe('ObtenerHistorialPublico', () => {
  it('devuelve lo que publica el puerto de consulta', async () => {
    const consultas = new ConsultasFalsas();
    await expect(new ObtenerHistorialPublico(consultas).ejecutar('c1')).resolves.toEqual([]);
  });
});

describe('GenerarReporteComunidades', () => {
  function preparar() {
    const consultas = new ConsultasFalsas();
    const geo = new GeoEnMemoria([
      cuerpoRef('c1', 'Río Piraí'),
      cuerpoRef('c2', 'Laguna Azul'),
      cuerpoRef('c3', 'Arroyo Seco', {
        activo: false,
        comunidad: { id: 'com-2', nombre: 'Yampupata' },
        municipio: { id: 'mun-2', nombre: 'Copacabana' },
        departamento: { id: 'dep-2', nombre: 'La Paz' },
      }),
    ]);
    consultas.conteos = [
      { cuerpoAguaId: 'c1', turbidez: 2, caudal: 1, otros: 0, publicados: 2, borradores: 1 },
      { cuerpoAguaId: 'c2', turbidez: 1, caudal: 0, otros: 0, publicados: 1, borradores: 0 },
      { cuerpoAguaId: 'c3', turbidez: 0, caudal: 4, otros: 0, publicados: 4, borradores: 0 },
      { cuerpoAguaId: 'huérfano', turbidez: 1, caudal: 0, otros: 0, publicados: 0, borradores: 1 },
    ];
    return { consultas, geo, reporte: new GenerarReporteComunidades(consultas, geo) };
  }

  it('agrupa los análisis por comunidad sumando cuerpos de agua (incluye cuerpos dados de baja)', async () => {
    const r = await preparar().reporte.ejecutar();
    const villa = r.comunidades.find((c) => c.comunidad.nombre === 'Villa Nueva');
    expect(villa).toMatchObject({ totalMuestreos: 4, turbidez: 3, caudal: 1, publicados: 3, borradores: 1 });
    expect(villa?.cuerposAgua.map((c) => c.nombre).sort()).toEqual(['Laguna Azul', 'Río Piraí']);
    const yampupata = r.comunidades.find((c) => c.comunidad.nombre === 'Yampupata');
    expect(yampupata).toMatchObject({ totalMuestreos: 4, caudal: 4 });
  });

  it('ordena por departamento, municipio y comunidad, y suma el total general', async () => {
    const r = await preparar().reporte.ejecutar();
    expect(r.comunidades.map((c) => c.departamento.nombre)).toEqual(['La Paz', 'Santa Cruz', '(sin comunidad)'].sort((a, b) => a.localeCompare(b)));
    expect(r.totalMuestreos).toBe(9);
  });

  it('agrupa aparte lo que no se pudo ubicar en una comunidad', async () => {
    const r = await preparar().reporte.ejecutar();
    expect(r.comunidades.some((c) => c.comunidad.nombre === '(sin comunidad)')).toBe(true);
  });

  it('cuenta también pH, oxígeno disuelto y temperatura en "otros" y en el total', async () => {
    const { consultas, reporte } = preparar();
    consultas.conteos = [{ cuerpoAguaId: 'c1', turbidez: 1, caudal: 0, otros: 3, publicados: 4, borradores: 0 }];
    const r = await reporte.ejecutar();
    expect(r.comunidades[0]).toMatchObject({ turbidez: 1, caudal: 0, otros: 3, totalMuestreos: 4 });
    expect(r.comunidades[0].cuerposAgua[0].totalMuestreos).toBe(4);
    expect(r.totalMuestreos).toBe(4);
  });

  it('valida las fechas del filtro', async () => {
    const { reporte } = preparar();
    await expect(reporte.ejecutar({ desde: 'mal' })).rejects.toThrow(ValidacionError);
    await expect(reporte.ejecutar({ desde: '2026-05-10', hasta: '2026-05-01' })).rejects.toThrow(ValidacionError);
    await expect(reporte.ejecutar({ desde: '2026-05-01', hasta: '2026-05-10' })).resolves.toMatchObject({
      desde: '2026-05-01',
      hasta: '2026-05-10',
    });
  });
});
