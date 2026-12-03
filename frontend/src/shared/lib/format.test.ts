import { describe, expect, it } from 'vitest';
import { aFecha, formatearNumero, formatearRango, haceCuanto, iniciales, normalizar, plural } from './format';

describe('aFecha', () => {
  it('interpreta YYYY-MM-DD en hora local (sin desfase de un día)', () => {
    const f = aFecha('2026-05-01');
    expect([f.getFullYear(), f.getMonth(), f.getDate()]).toEqual([2026, 4, 1]);
  });
});

describe('formatearRango', () => {
  it('muestra una sola fecha si inicio y fin coinciden', () => {
    expect(formatearRango('2026-05-01', '2026-05-01')).not.toContain('–');
    expect(formatearRango('2026-05-01', '2026-05-03')).toContain('–');
  });
});

describe('formatearNumero', () => {
  it('usa coma decimal y tolera valores vacíos', () => {
    expect(formatearNumero(12.5)).toBe('12,5');
    expect(formatearNumero(6, 3)).toBe('6');
    expect(formatearNumero(null)).toBe('—');
    expect(formatearNumero(undefined)).toBe('—');
    expect(formatearNumero(NaN)).toBe('—');
  });
});

describe('haceCuanto', () => {
  const hoy = new Date(2026, 10, 15, 12);
  it.each([
    ['2026-11-15', 'hoy'],
    ['2026-11-14', 'ayer'],
    ['2026-11-10', 'hace 5 días'],
    ['2026-09-15', 'hace 2 meses'],
    ['2024-01-01', 'hace más de un año'],
  ])('%s → %s', (fecha, esperado) => expect(haceCuanto(fecha, hoy)).toBe(esperado));

  it('sin fecha dice "sin registros"', () => expect(haceCuanto(null)).toBe('sin registros'));
});

describe('normalizar (búsquedas tolerantes)', () => {
  it('ignora tildes y mayúsculas', () => {
    expect(normalizar('  Río Piraí ')).toBe('rio pirai');
    expect(normalizar('Chiñata').includes(normalizar('ñ'))).toBe(true);
  });
});

describe('iniciales y plural', () => {
  it('toma la primera y la última palabra', () => {
    expect(iniciales('Carlos Mamani')).toBe('CM');
    expect(iniciales('Ana')).toBe('A');
    expect(iniciales('María del Carmen Rojas')).toBe('MR');
  });
  it('concuerda en número', () => {
    expect(plural(1, 'análisis', 'análisis')).toBe('1 análisis');
    expect(plural(3, 'salida', 'salidas')).toBe('3 salidas');
  });
});
