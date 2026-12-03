import { ConflictoError, ValidacionError } from './errores';
import { clasificarMedio, TAMANO_MAXIMO_MEDIO, TipoMedio } from './medio';
import { EstadoMuestreo, Muestreo, TipoMuestreo } from './muestreo';
import { ClasificacionTurbidez } from './turbidez';

const base = { salidaId: 's1', cuerpoAguaId: 'c1', tecnicoId: 't1' };

describe('Muestreo de turbidez', () => {
  it('nace como borrador y se clasifica según la tabla del enunciado', () => {
    const m = Muestreo.turbidez({ ...base, ntu: 7.5, observaciones: '  agua con sedimentos ' });
    expect(m.estado).toBe(EstadoMuestreo.BORRADOR);
    expect(m.tipo).toBe(TipoMuestreo.TURBIDEZ);
    expect(m.resultado).toMatchObject({ ntu: 7.5, clasificacion: ClasificacionTurbidez.LIGERAMENTE_TURBIA });
    expect(m.observaciones).toBe('agua con sedimentos');
  });

  it('redondea a 2 decimales ANTES de clasificar (coincide con lo almacenado)', () => {
    // 5.004 se guardaría como 5.00 → CLARA, no LIGERAMENTE_TURBIA
    const m = Muestreo.turbidez({ ...base, ntu: 5.004 });
    expect(m.resultado).toMatchObject({ ntu: 5, clasificacion: ClasificacionTurbidez.CLARA });
  });

  it('rechaza valores inválidos', () => {
    expect(() => Muestreo.turbidez({ ...base, ntu: -1 })).toThrow(ValidacionError);
    expect(() => Muestreo.turbidez({ ...base, ntu: NaN })).toThrow(ValidacionError);
  });

  it('rechaza observaciones demasiado largas y guarda vacías como null', () => {
    expect(() => Muestreo.turbidez({ ...base, ntu: 1, observaciones: 'x'.repeat(1001) })).toThrow(ValidacionError);
    expect(Muestreo.turbidez({ ...base, ntu: 1, observaciones: '  ' }).observaciones).toBeNull();
  });
});

describe('Muestreo de caudal', () => {
  it('reproduce el ejemplo del enunciado: 5 m × 1.5 m × 0.8 m/s = 6 m³/s', () => {
    const m = Muestreo.caudal({ ...base, ancho: 5, profundidadMedia: 1.5, velocidad: 0.8 });
    expect(m.resultado).toMatchObject({ area: 7.5, caudal: 6 });
  });

  it('usa los valores redondeados a la precisión almacenada (2, 2 y 3 decimales)', () => {
    const m = Muestreo.caudal({ ...base, ancho: 1.333, profundidadMedia: 2.004, velocidad: 0.3336 });
    expect(m.resultado).toMatchObject({ ancho: 1.33, profundidadMedia: 2, velocidad: 0.334 });
  });

  it('rechaza ancho o profundidad en cero (incluso tras redondear) y velocidad negativa', () => {
    expect(() => Muestreo.caudal({ ...base, ancho: 0.004, profundidadMedia: 1, velocidad: 1 })).toThrow(ValidacionError);
    expect(() => Muestreo.caudal({ ...base, ancho: 1, profundidadMedia: 0, velocidad: 1 })).toThrow(ValidacionError);
    expect(() => Muestreo.caudal({ ...base, ancho: 1, profundidadMedia: 1, velocidad: -1 })).toThrow(ValidacionError);
  });
});

describe('Parámetros fisicoquímicos (pH, oxígeno disuelto, temperatura)', () => {
  it('pH: se redondea a 2 decimales antes de clasificar', () => {
    const m = Muestreo.ph({ ...base, valor: 6.496 }); // 6.50 → ADECUADA, no ÁCIDA
    expect(m.resultado).toMatchObject({ tipo: TipoMuestreo.PH, valor: 6.5, clasificacion: 'ADECUADA' });
    expect(Muestreo.ph({ ...base, valor: 4.2 }).resultado).toMatchObject({ clasificacion: 'ACIDA' });
    expect(Muestreo.ph({ ...base, valor: 9 }).resultado).toMatchObject({ clasificacion: 'ALCALINA' });
  });

  it('oxígeno disuelto: clasifica según mg/L', () => {
    expect(Muestreo.oxigenoDisuelto({ ...base, valor: 7.4 }).resultado).toMatchObject({
      tipo: TipoMuestreo.OXIGENO_DISUELTO,
      valor: 7.4,
      clasificacion: 'BUENO',
    });
    expect(Muestreo.oxigenoDisuelto({ ...base, valor: 1.5 }).resultado).toMatchObject({ clasificacion: 'CRITICO' });
  });

  it('temperatura: solo registra el valor (sin clasificación), admite negativos', () => {
    const m = Muestreo.temperatura({ ...base, valor: -2.5 });
    expect(m.resultado).toEqual({ tipo: TipoMuestreo.TEMPERATURA, valor: -2.5 });
    expect(m.tipo).toBe(TipoMuestreo.TEMPERATURA);
  });

  it('nacen como borrador y rechazan valores fuera de rango', () => {
    expect(Muestreo.ph({ ...base, valor: 7 }).esBorrador).toBe(true);
    expect(() => Muestreo.ph({ ...base, valor: 15 })).toThrow(ValidacionError);
    expect(() => Muestreo.oxigenoDisuelto({ ...base, valor: -1 })).toThrow(ValidacionError);
    expect(() => Muestreo.temperatura({ ...base, valor: 100 })).toThrow(ValidacionError);
    expect(() => Muestreo.ph({ ...base, valor: NaN })).toThrow(ValidacionError);
  });
});

describe('Publicación', () => {
  it('publicar devuelve una instancia nueva con quién y cuándo', () => {
    const borrador = Muestreo.turbidez({ ...base, ntu: 2 });
    const publicado = borrador.publicar('a1');
    expect(publicado.estado).toBe(EstadoMuestreo.PUBLICADO);
    expect(publicado.publicadoPor).toBe('a1');
    expect(publicado.publicadoEn).toBeInstanceOf(Date);
    expect(borrador.esBorrador).toBe(true);
  });

  it('no se puede publicar dos veces', () => {
    const publicado = Muestreo.turbidez({ ...base, ntu: 2 }).publicar('a1');
    expect(() => publicado.publicar('a1')).toThrow(ConflictoError);
  });

  it('perteneceA identifica al técnico que lo registró', () => {
    const m = Muestreo.turbidez({ ...base, ntu: 2 });
    expect(m.perteneceA('t1')).toBe(true);
    expect(m.perteneceA('t2')).toBe(false);
  });
});

describe('clasificarMedio', () => {
  it('acepta imágenes y videos permitidos', () => {
    expect(clasificarMedio('image/png', 10)).toEqual({ tipo: TipoMedio.IMAGEN, extension: '.png' });
    expect(clasificarMedio('video/mp4', 10)).toEqual({ tipo: TipoMedio.VIDEO, extension: '.mp4' });
  });
  it.each(['application/pdf', 'image/svg+xml', 'text/html', ''])('rechaza %p', (mime) => {
    expect(() => clasificarMedio(mime, 10)).toThrow(ValidacionError);
  });
  it('rechaza vacíos y mayores a 50 MB', () => {
    expect(() => clasificarMedio('image/png', 0)).toThrow(ValidacionError);
    expect(() => clasificarMedio('image/png', TAMANO_MAXIMO_MEDIO + 1)).toThrow(ValidacionError);
  });
});
