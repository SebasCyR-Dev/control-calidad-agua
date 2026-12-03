import { randomUUID } from 'node:crypto';
import { calcularCaudal } from './caudal';
import { ConflictoError, ValidacionError } from './errores';
import {
  ClasificacionOxigeno,
  ClasificacionPh,
  clasificarOxigenoDisuelto,
  clasificarPh,
  validarTemperatura,
} from './parametros';
import { ClasificacionTurbidez, clasificarTurbidez } from './turbidez';

export enum TipoMuestreo {
  TURBIDEZ = 'TURBIDEZ',
  CAUDAL = 'CAUDAL',
  PH = 'PH',
  OXIGENO_DISUELTO = 'OXIGENO_DISUELTO',
  TEMPERATURA = 'TEMPERATURA',
}

/** Tipos que guardan un único valor numérico (más su clasificación, si la tienen). */
export const TIPOS_PARAMETRO = [TipoMuestreo.PH, TipoMuestreo.OXIGENO_DISUELTO, TipoMuestreo.TEMPERATURA] as const;

export enum EstadoMuestreo {
  /** Registrado por el técnico, pendiente de revisión. No es visible al público. */
  BORRADOR = 'BORRADOR',
  /** Revisado y publicado por un administrador. */
  PUBLICADO = 'PUBLICADO',
}

export interface ResultadoTurbidez {
  tipo: TipoMuestreo.TURBIDEZ;
  ntu: number;
  clasificacion: ClasificacionTurbidez;
}

export interface ResultadoCaudal {
  tipo: TipoMuestreo.CAUDAL;
  ancho: number;
  profundidadMedia: number;
  velocidad: number;
  area: number;
  caudal: number;
}

export interface ResultadoPh {
  tipo: TipoMuestreo.PH;
  valor: number;
  clasificacion: ClasificacionPh;
}

/** mg/L */
export interface ResultadoOxigeno {
  tipo: TipoMuestreo.OXIGENO_DISUELTO;
  valor: number;
  clasificacion: ClasificacionOxigeno;
}

/** °C: solo se registra el valor. */
export interface ResultadoTemperatura {
  tipo: TipoMuestreo.TEMPERATURA;
  valor: number;
}

export type ResultadoParametro = ResultadoPh | ResultadoOxigeno | ResultadoTemperatura;
export type Resultado = ResultadoTurbidez | ResultadoCaudal | ResultadoParametro;

export interface MuestreoProps {
  id: string;
  salidaId: string;
  cuerpoAguaId: string;
  tecnicoId: string;
  fecha: Date;
  estado: EstadoMuestreo;
  observaciones: string | null;
  resultado: Resultado;
  publicadoPor: string | null;
  publicadoEn: Date | null;
}

interface DatosBase {
  salidaId: string;
  cuerpoAguaId: string;
  tecnicoId: string;
  observaciones?: string | null;
}

const OBSERVACIONES_MAX = 1_000;

/**
 * Los valores se redondean a la precisión con que se guardan (NTU y medidas a 2 decimales,
 * velocidad a 3) ANTES de clasificar o calcular, para que lo almacenado sea reproducible.
 */
const redondear = (n: number, decimales: number) => {
  if (!Number.isFinite(n)) throw new ValidacionError('Todos los valores deben ser números válidos');
  return Number(n.toFixed(decimales));
};

function observaciones(valor?: string | null): string | null {
  const texto = (valor ?? '').trim();
  if (texto.length > OBSERVACIONES_MAX) {
    throw new ValidacionError(`Las observaciones no pueden superar ${OBSERVACIONES_MAX} caracteres`);
  }
  return texto || null;
}

/** Un análisis de campo (turbidez o caudal) registrado por un técnico sobre un cuerpo de agua. */
export class Muestreo {
  private constructor(private readonly props: MuestreoProps) {}

  static turbidez(datos: DatosBase & { ntu: number }): Muestreo {
    const ntu = redondear(datos.ntu, 2);
    return new Muestreo({
      ...Muestreo.base(datos),
      resultado: { tipo: TipoMuestreo.TURBIDEZ, ntu, clasificacion: clasificarTurbidez(ntu) },
    });
  }

  static caudal(
    datos: DatosBase & { ancho: number; profundidadMedia: number; velocidad: number },
  ): Muestreo {
    const ancho = redondear(datos.ancho, 2);
    const profundidadMedia = redondear(datos.profundidadMedia, 2);
    const velocidad = redondear(datos.velocidad, 3);
    const { area, caudal } = calcularCaudal({ ancho, profundidadMedia, velocidad });
    return new Muestreo({
      ...Muestreo.base(datos),
      resultado: { tipo: TipoMuestreo.CAUDAL, ancho, profundidadMedia, velocidad, area, caudal },
    });
  }

  /** pH adimensional (0–14), a 2 decimales. */
  static ph(datos: DatosBase & { valor: number }): Muestreo {
    const valor = redondear(datos.valor, 2);
    return new Muestreo({
      ...Muestreo.base(datos),
      resultado: { tipo: TipoMuestreo.PH, valor, clasificacion: clasificarPh(valor) },
    });
  }

  /** Oxígeno disuelto en mg/L, a 2 decimales. */
  static oxigenoDisuelto(datos: DatosBase & { valor: number }): Muestreo {
    const valor = redondear(datos.valor, 2);
    return new Muestreo({
      ...Muestreo.base(datos),
      resultado: {
        tipo: TipoMuestreo.OXIGENO_DISUELTO,
        valor,
        clasificacion: clasificarOxigenoDisuelto(valor),
      },
    });
  }

  /** Temperatura en °C, a 2 decimales. */
  static temperatura(datos: DatosBase & { valor: number }): Muestreo {
    const valor = validarTemperatura(redondear(datos.valor, 2));
    return new Muestreo({
      ...Muestreo.base(datos),
      resultado: { tipo: TipoMuestreo.TEMPERATURA, valor },
    });
  }

  private static base(datos: DatosBase) {
    return {
      id: randomUUID(),
      salidaId: datos.salidaId,
      cuerpoAguaId: datos.cuerpoAguaId,
      tecnicoId: datos.tecnicoId,
      fecha: new Date(),
      estado: EstadoMuestreo.BORRADOR,
      observaciones: observaciones(datos.observaciones),
      publicadoPor: null,
      publicadoEn: null,
    };
  }

  static reconstruir(props: MuestreoProps): Muestreo {
    return new Muestreo(props);
  }

  /** El administrador revisa y publica. Un muestreo publicado ya no se modifica. */
  publicar(administradorId: string): Muestreo {
    if (!this.esBorrador) throw new ConflictoError('El muestreo ya está publicado');
    return new Muestreo({
      ...this.props,
      estado: EstadoMuestreo.PUBLICADO,
      publicadoPor: administradorId,
      publicadoEn: new Date(),
    });
  }

  perteneceA(tecnicoId: string): boolean {
    return this.props.tecnicoId === tecnicoId;
  }

  get esBorrador(): boolean { return this.props.estado === EstadoMuestreo.BORRADOR; }
  get tipo(): TipoMuestreo { return this.props.resultado.tipo; }

  get id() { return this.props.id; }
  get salidaId() { return this.props.salidaId; }
  get cuerpoAguaId() { return this.props.cuerpoAguaId; }
  get tecnicoId() { return this.props.tecnicoId; }
  get fecha() { return this.props.fecha; }
  get estado() { return this.props.estado; }
  get observaciones() { return this.props.observaciones; }
  get resultado() { return this.props.resultado; }
  get publicadoPor() { return this.props.publicadoPor; }
  get publicadoEn() { return this.props.publicadoEn; }
}
