import { ValidacionError } from './errores';

export interface DatosCaudal {
  /** Ancho del cuerpo de agua (m) */
  ancho: number;
  /** Profundidad media (m) */
  profundidadMedia: number;
  /** Velocidad media del agua (m/s) */
  velocidad: number;
}

export interface ResultadoCaudal {
  /** Área de la sección transversal (m²) */
  area: number;
  /** Caudal (m³/s) */
  caudal: number;
}

const DECIMALES = 4;
const redondear = (n: number) => Number(n.toFixed(DECIMALES));

/**
 * A = ancho × profundidad media
 * Q = A × V
 * Ejemplo: 5 m × 1.5 m = 7.5 m²; 7.5 m² × 0.8 m/s = 6 m³/s
 */
export function calcularCaudal({ ancho, profundidadMedia, velocidad }: DatosCaudal): ResultadoCaudal {
  if (!Number.isFinite(ancho) || ancho <= 0) {
    throw new ValidacionError('El ancho debe ser mayor a 0');
  }
  if (!Number.isFinite(profundidadMedia) || profundidadMedia <= 0) {
    throw new ValidacionError('La profundidad media debe ser mayor a 0');
  }
  if (!Number.isFinite(velocidad) || velocidad < 0) {
    throw new ValidacionError('La velocidad debe ser mayor o igual a 0');
  }
  const area = ancho * profundidadMedia;
  return { area: redondear(area), caudal: redondear(area * velocidad) };
}
