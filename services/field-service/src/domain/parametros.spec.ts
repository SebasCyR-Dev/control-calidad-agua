import { ValidacionError } from './errores';
import {
  ClasificacionOxigeno as O,
  ClasificacionPh as P,
  clasificarOxigenoDisuelto,
  clasificarPh,
  validarTemperatura,
} from './parametros';

describe('clasificarPh', () => {
  it.each([
    [0, P.ACIDA],
    [4.2, P.ACIDA],
    [6.49, P.ACIDA],
    [6.5, P.ADECUADA], // límite inferior inclusivo
    [7, P.ADECUADA],
    [8.5, P.ADECUADA], // límite superior inclusivo
    [8.51, P.ALCALINA],
    [14, P.ALCALINA],
  ])('pH %p → %s', (ph, esperado) => expect(clasificarPh(ph)).toBe(esperado));

  it.each([-0.1, 14.1, NaN, Infinity])('rechaza pH %p', (ph) => {
    expect(() => clasificarPh(ph)).toThrow(ValidacionError);
  });
});

describe('clasificarOxigenoDisuelto', () => {
  it.each([
    [0, O.CRITICO],
    [1.99, O.CRITICO],
    [2, O.BAJO],
    [3.9, O.BAJO],
    [4, O.ACEPTABLE],
    [5.99, O.ACEPTABLE],
    [6, O.BUENO],
    [9.5, O.BUENO],
    [25, O.BUENO],
  ])('%p mg/L → %s', (mg, esperado) => expect(clasificarOxigenoDisuelto(mg)).toBe(esperado));

  it.each([-1, 25.1, NaN])('rechaza %p', (mg) => {
    expect(() => clasificarOxigenoDisuelto(mg)).toThrow(ValidacionError);
  });
});

describe('validarTemperatura', () => {
  it('acepta valores razonables, incluidos los extremos', () => {
    expect(validarTemperatura(18.5)).toBe(18.5);
    expect(validarTemperatura(-5)).toBe(-5);
    expect(validarTemperatura(60)).toBe(60);
  });

  it.each([-5.1, 60.1, NaN, -Infinity])('rechaza %p', (c) => {
    expect(() => validarTemperatura(c)).toThrow(ValidacionError);
  });
});
