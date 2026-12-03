import { randomUUID } from 'node:crypto';
import { ValidacionError } from './errores';

export enum TipoMedio {
  IMAGEN = 'IMAGEN',
  VIDEO = 'VIDEO',
}

export const TAMANO_MAXIMO_MEDIO = 50 * 1024 * 1024; // 50 MB

const FORMATOS_PERMITIDOS: Record<string, { tipo: TipoMedio; extension: string }> = {
  'image/jpeg': { tipo: TipoMedio.IMAGEN, extension: '.jpg' },
  'image/png': { tipo: TipoMedio.IMAGEN, extension: '.png' },
  'image/webp': { tipo: TipoMedio.IMAGEN, extension: '.webp' },
  'image/gif': { tipo: TipoMedio.IMAGEN, extension: '.gif' },
  'video/mp4': { tipo: TipoMedio.VIDEO, extension: '.mp4' },
  'video/webm': { tipo: TipoMedio.VIDEO, extension: '.webm' },
};

/** Regla de negocio: qué archivos admite la evidencia de un muestreo. La extensión sale del tipo, nunca del nombre. */
export function clasificarMedio(
  mimetype: string,
  tamanoBytes: number,
): { tipo: TipoMedio; extension: string } {
  const formato = FORMATOS_PERMITIDOS[mimetype];
  if (!formato) {
    throw new ValidacionError('Formato no permitido. Usa JPG, PNG, WEBP, GIF, MP4 o WEBM');
  }
  if (tamanoBytes <= 0) throw new ValidacionError('El archivo está vacío');
  if (tamanoBytes > TAMANO_MAXIMO_MEDIO) {
    throw new ValidacionError('El archivo supera el máximo de 50 MB');
  }
  return formato;
}

/** Imagen o video de evidencia de un muestreo. */
export class MedioMuestreo {
  private constructor(
    readonly id: string,
    readonly muestreoId: string,
    readonly tipo: TipoMedio,
    readonly url: string,
  ) {}

  static crear(muestreoId: string, tipo: TipoMedio, url: string): MedioMuestreo {
    return new MedioMuestreo(randomUUID(), muestreoId, tipo, url);
  }

  static reconstruir(id: string, muestreoId: string, tipo: TipoMedio, url: string): MedioMuestreo {
    return new MedioMuestreo(id, muestreoId, tipo, url);
  }
}
