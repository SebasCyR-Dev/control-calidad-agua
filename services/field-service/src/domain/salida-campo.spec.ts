import { ValidacionError } from './errores';
import {
  puedeEditarOEliminarSalida,
  SalidaCampo,
  validarFechaIso,
  validarRangoFechas,
} from './salida-campo';

const datos = {
  descripcion: '  Monitoreo de la cuenca  ',
  fechaInicio: '2026-05-01',
  fechaFin: '2026-05-03',
  tecnicoIds: ['t1'],
  cuerpoAguaIds: ['c1'],
  creadoPor: 'a1',
};

describe('validarFechaIso', () => {
  it('acepta fechas reales', () => expect(validarFechaIso('2026-02-28')).toBe('2026-02-28'));
  it.each(['2026-02-31', '2026-13-01', '01/05/2026', '2026-5-1', '', 'hoy'])('rechaza %p', (f) =>
    expect(() => validarFechaIso(f)).toThrow(ValidacionError),
  );
});

describe('validarRangoFechas', () => {
  it('acepta fin posterior o igual al inicio', () => {
    expect(() => validarRangoFechas('2026-05-01', '2026-05-03')).not.toThrow();
    expect(() => validarRangoFechas('2026-05-01', '2026-05-01')).not.toThrow();
  });
  it('rechaza fin anterior al inicio', () => {
    expect(() => validarRangoFechas('2026-05-03', '2026-05-01')).toThrow(ValidacionError);
  });
});

describe('puedeEditarOEliminarSalida', () => {
  it('solo si no tiene muestreos', () => {
    expect(puedeEditarOEliminarSalida(0)).toBe(true);
    expect(puedeEditarOEliminarSalida(1)).toBe(false);
  });
});

describe('SalidaCampo', () => {
  it('se crea con descripción normalizada y asignaciones sin duplicados', () => {
    const s = SalidaCampo.crear({ ...datos, tecnicoIds: ['t1', 't1', 't2'] });
    expect(s.descripcion).toBe('Monitoreo de la cuenca');
    expect(s.tecnicoIds).toEqual(['t1', 't2']);
    expect(s.id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('exige al menos un técnico y un cuerpo de agua', () => {
    expect(() => SalidaCampo.crear({ ...datos, tecnicoIds: [] })).toThrow(ValidacionError);
    expect(() => SalidaCampo.crear({ ...datos, cuerpoAguaIds: [] })).toThrow(ValidacionError);
  });

  it('rechaza descripción vacía o rango de fechas inválido', () => {
    expect(() => SalidaCampo.crear({ ...datos, descripcion: ' ' })).toThrow(ValidacionError);
    expect(() => SalidaCampo.crear({ ...datos, fechaFin: '2026-04-01' })).toThrow(ValidacionError);
  });

  it('editar es inmutable y valida el rango con las fechas resultantes', () => {
    const s = SalidaCampo.crear(datos);
    const e = s.editar({ fechaFin: '2026-05-10' });
    expect(e.fechaFin).toBe('2026-05-10');
    expect(s.fechaFin).toBe('2026-05-03');
    expect(() => s.editar({ fechaInicio: '2026-06-01' })).toThrow(ValidacionError);
  });

  it('sabe qué técnicos y cuerpos de agua incluye', () => {
    const s = SalidaCampo.crear(datos);
    expect(s.tecnicoEstaAsignado('t1')).toBe(true);
    expect(s.tecnicoEstaAsignado('t9')).toBe(false);
    expect(s.incluyeCuerpoAgua('c1')).toBe(true);
    expect(s.incluyeCuerpoAgua('c9')).toBe(false);
  });
});
