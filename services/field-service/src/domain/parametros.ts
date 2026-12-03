import { ValidacionError } from './errores';

/**
 * Parámetros fisicoquímicos adicionales (sección "Investigación" del enunciado).
 * Los rangos se basan en las guías de la OMS y en las clases de calidad del Reglamento en
 * Materia de Contaminación Hídrica de Bolivia (Ley 1333); son una referencia orientativa.
 */

// ───────────── pH ─────────────
export enum ClasificacionPh {
  /** pH < 6,5: agua ácida (corrosiva, puede liberar metales). */
  ACIDA = 'ACIDA',
  /** 6,5 ≤ pH ≤ 8,5: rango recomendado para agua de consumo y vida acuática. */
  ADECUADA = 'ADECUADA',
  /** pH > 8,5: agua alcalina (sabor desagradable, incrustaciones). */
  ALCALINA = 'ALCALINA',
}

export const PH_MIN = 0;
export const PH_MAX = 14;

export function clasificarPh(ph: number): ClasificacionPh {
  if (!Number.isFinite(ph) || ph < PH_MIN || ph > PH_MAX) {
    throw new ValidacionError(`El pH debe estar entre ${PH_MIN} y ${PH_MAX}`);
  }
  if (ph < 6.5) return ClasificacionPh.ACIDA;
  if (ph <= 8.5) return ClasificacionPh.ADECUADA;
  return ClasificacionPh.ALCALINA;
}

// ───────────── Oxígeno disuelto (mg/L) ─────────────
export enum ClasificacionOxigeno {
  /** < 2 mg/L: hipoxia; la mayoría de los peces no sobrevive. */
  CRITICO = 'CRITICO',
  /** 2 – 4 mg/L: vida acuática bajo estrés. */
  BAJO = 'BAJO',
  /** 4 – 6 mg/L: aceptable para especies tolerantes. */
  ACEPTABLE = 'ACEPTABLE',
  /** ≥ 6 mg/L: bueno (equivale a la Clase A de la Ley 1333). */
  BUENO = 'BUENO',
}

export const OXIGENO_MAX = 25; // mg/L (muy por encima de la saturación natural)

export function clasificarOxigenoDisuelto(mgPorLitro: number): ClasificacionOxigeno {
  if (!Number.isFinite(mgPorLitro) || mgPorLitro < 0 || mgPorLitro > OXIGENO_MAX) {
    throw new ValidacionError(`El oxígeno disuelto debe estar entre 0 y ${OXIGENO_MAX} mg/L`);
  }
  if (mgPorLitro < 2) return ClasificacionOxigeno.CRITICO;
  if (mgPorLitro < 4) return ClasificacionOxigeno.BAJO;
  if (mgPorLitro < 6) return ClasificacionOxigeno.ACEPTABLE;
  return ClasificacionOxigeno.BUENO;
}

// ───────────── Temperatura (°C) ─────────────
export const TEMPERATURA_MIN = -5;
export const TEMPERATURA_MAX = 60;

/** La temperatura solo se registra (no se clasifica: depende del clima y la altitud de cada sitio). */
export function validarTemperatura(celsius: number): number {
  if (!Number.isFinite(celsius) || celsius < TEMPERATURA_MIN || celsius > TEMPERATURA_MAX) {
    throw new ValidacionError(`La temperatura debe estar entre ${TEMPERATURA_MIN} y ${TEMPERATURA_MAX} °C`);
  }
  return celsius;
}
