import { calcularCaudal } from './caudal';
import { ValidacionError } from './errores';

describe('calcularCaudal', () => {
  it('reproduce el ejemplo del enunciado (5 m × 1.5 m × 0.8 m/s = 6 m³/s)', () => {
    expect(calcularCaudal({ ancho: 5, profundidadMedia: 1.5, velocidad: 0.8 })).toEqual({
      area: 7.5,
      caudal: 6,
    });
  });

  it('permite velocidad 0 (agua estancada): caudal 0', () => {
    expect(calcularCaudal({ ancho: 2, profundidadMedia: 1, velocidad: 0 })).toEqual({
      area: 2,
      caudal: 0,
    });
  });

  it('redondea a 4 decimales', () => {
    const r = calcularCaudal({ ancho: 1.333, profundidadMedia: 1.333, velocidad: 0.333 });
    expect(r.area).toBe(1.7769);
    expect(r.caudal).toBe(0.5917);
  });

  it.each([
    [{ ancho: 0, profundidadMedia: 1, velocidad: 1 }],
    [{ ancho: -1, profundidadMedia: 1, velocidad: 1 }],
    [{ ancho: 1, profundidadMedia: 0, velocidad: 1 }],
    [{ ancho: 1, profundidadMedia: 1, velocidad: -0.1 }],
    [{ ancho: NaN, profundidadMedia: 1, velocidad: 1 }],
  ])('rechaza datos inválidos %j', (datos) => {
    expect(() => calcularCaudal(datos)).toThrow(ValidacionError);
  });
});
