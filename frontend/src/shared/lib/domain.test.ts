import { describe, expect, it } from 'vitest';
import {
  calcularCaudal,
  claseDeParametro,
  clasificarNtu,
  clasificarOxigeno,
  clasificarPh,
  ESCALA_TURBIDEZ,
  ESTADOS,
  esParametro,
  estadoDeSalida,
  TIPOS_MUESTREO,
} from './domain';

describe('clasificarNtu (misma tabla del enunciado y del servidor)', () => {
  it.each([
    [0.5, 'MUY_CLARA'],
    [1, 'CLARA'],
    [5, 'CLARA'], // límite superior inclusivo
    [5.01, 'LIGERAMENTE_TURBIA'],
    [10, 'LIGERAMENTE_TURBIA'],
    [10.01, 'TURBIA'],
    [50, 'TURBIA'],
    [50.01, 'MUY_TURBIA'],
  ])('%p NTU → %s', (ntu, esperado) => expect(clasificarNtu(ntu)).toBe(esperado));
});

describe('calcularCaudal', () => {
  it('reproduce el ejemplo del enunciado: 5 × 1,5 × 0,8 = 6 m³/s', () => {
    expect(calcularCaudal(5, 1.5, 0.8)).toEqual({ area: 7.5, caudal: 6 });
  });
});

describe('pH y oxígeno disuelto', () => {
  it.each([
    [6.49, 'ACIDA'],
    [6.5, 'ADECUADA'],
    [8.5, 'ADECUADA'],
    [8.51, 'ALCALINA'],
  ])('pH %p → %s', (ph, esperado) => expect(clasificarPh(ph)).toBe(esperado));

  it.each([
    [1.9, 'CRITICO'],
    [2, 'BAJO'],
    [4, 'ACEPTABLE'],
    [6, 'BUENO'],
  ])('%p mg/L → %s', (mg, esperado) => expect(clasificarOxigeno(mg)).toBe(esperado));

  it('claseDeParametro devuelve la clase, o null si el parámetro no se clasifica', () => {
    expect(claseDeParametro('PH', 'ADECUADA')?.etiqueta).toBe('Adecuada');
    expect(claseDeParametro('OXIGENO_DISUELTO', 'CRITICO')?.etiqueta).toBe('Crítico');
    expect(claseDeParametro('TEMPERATURA')).toBeNull();
    expect(claseDeParametro('PH', 'DESCONOCIDA')).toBeNull();
  });

  it('esParametro distingue los tipos de un solo valor', () => {
    expect(esParametro('PH')).toBe(true);
    expect(esParametro('TEMPERATURA')).toBe(true);
    expect(esParametro('TURBIDEZ')).toBe(false);
    expect(esParametro('CAUDAL')).toBe(false);
  });
});

describe('configuración de dominio', () => {
  it('todo estado de la escala tiene etiqueta, color y rango', () => {
    for (const c of ESCALA_TURBIDEZ) {
      expect(ESTADOS[c].etiqueta).toBeTruthy();
      expect(ESTADOS[c].color).toMatch(/^var\(--estado-/);
      expect(ESTADOS[c].rango).toBeTruthy();
    }
  });

  it('el agua turbia y muy turbia no se marcan como aptas', () => {
    expect(ESTADOS.TURBIA.apta).toBe(false);
    expect(ESTADOS.MUY_TURBIA.apta).toBe(false);
    expect(ESTADOS.CLARA.apta).toBe(true);
  });

  it('cada tipo de muestreo declara su unidad e icono', () => {
    for (const t of Object.values(TIPOS_MUESTREO)) {
      expect(t.etiqueta).toBeTruthy();
      expect(t.icono).toBeDefined();
    }
    expect(TIPOS_MUESTREO.TEMPERATURA.unidad).toBe('°C');
    expect(TIPOS_MUESTREO.OXIGENO_DISUELTO.unidad).toBe('mg/L');
  });
});

describe('estadoDeSalida', () => {
  it('se calcula con las fechas', () => {
    expect(estadoDeSalida('2026-05-10', '2026-05-12', '2026-05-09')).toBe('PROGRAMADA');
    expect(estadoDeSalida('2026-05-10', '2026-05-12', '2026-05-10')).toBe('EN_CURSO');
    expect(estadoDeSalida('2026-05-10', '2026-05-12', '2026-05-12')).toBe('EN_CURSO');
    expect(estadoDeSalida('2026-05-10', '2026-05-12', '2026-05-13')).toBe('FINALIZADA');
  });
});
