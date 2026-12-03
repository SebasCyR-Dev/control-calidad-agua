import { ValidacionError } from './errores';

export enum ClasificacionTurbidez {
  MUY_CLARA = 'MUY_CLARA', //               NTU < 1
  CLARA = 'CLARA', //                       1 <= NTU <= 5
  LIGERAMENTE_TURBIA = 'LIGERAMENTE_TURBIA', // 5 < NTU <= 10
  TURBIA = 'TURBIA', //                     10 < NTU <= 50
  MUY_TURBIA = 'MUY_TURBIA', //             NTU > 50
}

/** Estado de un cuerpo de agua: su última clasificación publicada, o sin datos. */
export type EstadoCuerpoAgua = ClasificacionTurbidez | 'SIN_DATOS';

/**
 * Clasifica una medición de turbidez según la tabla del enunciado.
 * Los límites son inclusivos por arriba: 5 → CLARA, 10 → LIGERAMENTE_TURBIA, 50 → TURBIA.
 */
export function clasificarTurbidez(ntu: number): ClasificacionTurbidez {
  if (!Number.isFinite(ntu) || ntu < 0) {
    throw new ValidacionError('La turbidez (NTU) debe ser un número mayor o igual a 0');
  }
  if (ntu < 1) return ClasificacionTurbidez.MUY_CLARA;
  if (ntu <= 5) return ClasificacionTurbidez.CLARA;
  if (ntu <= 10) return ClasificacionTurbidez.LIGERAMENTE_TURBIA;
  if (ntu <= 50) return ClasificacionTurbidez.TURBIA;
  return ClasificacionTurbidez.MUY_TURBIA;
}

/** Apta para consumo humano directo: hasta 10 NTU (el enunciado no la recomienda por encima). */
export function esAptaParaConsumo(clasificacion: ClasificacionTurbidez): boolean {
  return (
    clasificacion === ClasificacionTurbidez.MUY_CLARA ||
    clasificacion === ClasificacionTurbidez.CLARA ||
    clasificacion === ClasificacionTurbidez.LIGERAMENTE_TURBIA
  );
}

/** Estado público de un cuerpo de agua según su último muestreo de turbidez publicado. */
export function estadoDeCuerpoAgua(ultimoNtuPublicado?: number | null): EstadoCuerpoAgua {
  if (ultimoNtuPublicado === undefined || ultimoNtuPublicado === null) return 'SIN_DATOS';
  return clasificarTurbidez(ultimoNtuPublicado);
}
