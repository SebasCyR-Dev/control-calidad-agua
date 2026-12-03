import { ValidacionError } from './errores';
import {
  ClasificacionTurbidez as C,
  clasificarTurbidez,
  esAptaParaConsumo,
  estadoDeCuerpoAgua,
} from './turbidez';

describe('clasificarTurbidez', () => {
  it.each([
    [0, C.MUY_CLARA],
    [0.99, C.MUY_CLARA],
    [1, C.CLARA],
    [3, C.CLARA],
    [5, C.CLARA], // límite superior inclusivo
    [5.01, C.LIGERAMENTE_TURBIA],
    [10, C.LIGERAMENTE_TURBIA],
    [10.01, C.TURBIA],
    [50, C.TURBIA],
    [50.01, C.MUY_TURBIA],
    [1000, C.MUY_TURBIA],
  ])('%p NTU → %s', (ntu, esperado) => {
    expect(clasificarTurbidez(ntu)).toBe(esperado);
  });

  it.each([-1, NaN, Infinity])('rechaza valor inválido %p', (ntu) => {
    expect(() => clasificarTurbidez(ntu)).toThrow(ValidacionError);
  });
});

describe('esAptaParaConsumo', () => {
  it('es apta hasta ligeramente turbia', () => {
    expect(esAptaParaConsumo(C.MUY_CLARA)).toBe(true);
    expect(esAptaParaConsumo(C.CLARA)).toBe(true);
    expect(esAptaParaConsumo(C.LIGERAMENTE_TURBIA)).toBe(true);
  });

  it('no es apta si es turbia o muy turbia', () => {
    expect(esAptaParaConsumo(C.TURBIA)).toBe(false);
    expect(esAptaParaConsumo(C.MUY_TURBIA)).toBe(false);
  });
});

describe('estadoDeCuerpoAgua', () => {
  it('devuelve SIN_DATOS si nunca se publicó un muestreo', () => {
    expect(estadoDeCuerpoAgua(undefined)).toBe('SIN_DATOS');
    expect(estadoDeCuerpoAgua(null)).toBe('SIN_DATOS');
  });

  it('usa la clasificación del último muestreo', () => {
    expect(estadoDeCuerpoAgua(0)).toBe(C.MUY_CLARA); // 0 NTU es un dato válido, no "sin datos"
    expect(estadoDeCuerpoAgua(25)).toBe(C.TURBIA);
  });
});
