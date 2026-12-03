import {
  AlertTriangle,
  CircleDashed,
  CloudOff,
  Droplet,
  Droplets,
  FlaskConical,
  Gauge,
  Leaf,
  type LucideIcon,
  Sprout,
  TestTube,
  Thermometer,
  Waves,
  Waypoints,
  Wind,
} from 'lucide-react';
import type {
  Clasificacion,
  ClasificacionOxigeno,
  ClasificacionPh,
  EstadoPublico,
  Rol,
  TipoCuerpoAgua,
  TipoMuestreo,
  TipoParametro,
} from '../api/types';
import { hoyIso } from './format';

/**
 * Configuración del dominio en un solo lugar (patrón Strategy por tabla de datos):
 * los componentes consultan estos mapas en vez de tener `if/else` por tipo o por estado.
 */

// ───── Estado de la calidad del agua (turbidez) ─────
export interface InfoEstado {
  etiqueta: string;
  descripcion: string;
  color: string; // variable CSS
  icono: LucideIcon;
  /** Rango NTU que lo define (de la tabla del enunciado). */
  rango?: string;
  apta?: boolean;
}

export const ESTADOS: Record<EstadoPublico, InfoEstado> = {
  MUY_CLARA: {
    etiqueta: 'Muy clara',
    descripcion: 'Agua casi cristalina, típica de manantial o de un lago muy limpio.',
    color: 'var(--estado-muy-clara)', icono: Droplet, rango: 'menos de 1 NTU', apta: true,
  },
  CLARA: {
    etiqueta: 'Clara',
    descripcion: 'Ideal para consumo humano; es el estándar de calidad del agua potable.',
    color: 'var(--estado-clara)', icono: Droplets, rango: '1 – 5 NTU', apta: true,
  },
  LIGERAMENTE_TURBIA: {
    etiqueta: 'Ligeramente turbia',
    descripcion: 'Puede ser aceptable para consumo, pero con un ligero sabor u olor.',
    color: 'var(--estado-ligeramente-turbia)', icono: Waves, rango: '5 – 10 NTU', apta: true,
  },
  TURBIA: {
    etiqueta: 'Turbia',
    descripcion: 'No se recomienda para consumo directo: puede contener sedimentos y contaminantes.',
    color: 'var(--estado-turbia)', icono: AlertTriangle, rango: '10 – 50 NTU', apta: false,
  },
  MUY_TURBIA: {
    etiqueta: 'Muy turbia',
    descripcion: 'No es apta para consumo humano ni para muchos usos industriales.',
    color: 'var(--estado-muy-turbia)', icono: AlertTriangle, rango: 'más de 50 NTU', apta: false,
  },
  SIN_DATOS: {
    etiqueta: 'Sin datos',
    descripcion: 'Aún no hay un análisis de turbidez publicado para este cuerpo de agua.',
    color: 'var(--estado-sin-datos)', icono: CircleDashed,
  },
  NO_DISPONIBLE: {
    etiqueta: 'No disponible',
    descripcion: 'No se pudo consultar el estado en este momento. Inténtalo más tarde.',
    color: 'var(--estado-no-disponible)', icono: CloudOff,
  },
};

/** Las cinco categorías en orden, para la escala visual. */
export const ESCALA_TURBIDEZ: Clasificacion[] = ['MUY_CLARA', 'CLARA', 'LIGERAMENTE_TURBIA', 'TURBIA', 'MUY_TURBIA'];

/**
 * Misma regla que el backend (límites inclusivos por arriba: 5 → clara, 10 → ligeramente turbia, 50 → turbia).
 * Solo se usa para la vista previa mientras el técnico escribe; el servidor es quien decide.
 */
export function clasificarNtu(ntu: number): Clasificacion {
  if (ntu < 1) return 'MUY_CLARA';
  if (ntu <= 5) return 'CLARA';
  if (ntu <= 10) return 'LIGERAMENTE_TURBIA';
  if (ntu <= 50) return 'TURBIA';
  return 'MUY_TURBIA';
}

/** Q = A × V, con A = ancho × profundidad media (mismo cálculo que el servidor). */
export function calcularCaudal(ancho: number, profundidadMedia: number, velocidad: number) {
  const area = ancho * profundidadMedia;
  return { area, caudal: area * velocidad };
}

// ───── Tipos de cuerpo de agua ─────
export const TIPOS_CUERPO: Record<TipoCuerpoAgua, { etiqueta: string; plural: string; icono: LucideIcon }> = {
  RIO: { etiqueta: 'Río', plural: 'Ríos', icono: Waves },
  ARROYO: { etiqueta: 'Arroyo', plural: 'Arroyos', icono: Waypoints },
  LAGO: { etiqueta: 'Lago / laguna', plural: 'Lagos y lagunas', icono: Droplets },
  HUMEDAL: { etiqueta: 'Humedal', plural: 'Humedales', icono: Sprout },
};
export const LISTA_TIPOS = Object.keys(TIPOS_CUERPO) as TipoCuerpoAgua[];
export const tipoDe = (tipo: string) => TIPOS_CUERPO[tipo as TipoCuerpoAgua] ?? { etiqueta: tipo, plural: tipo, icono: Leaf };

// ───── Tipos de muestreo ─────
export interface InfoTipoMuestreo {
  etiqueta: string;
  unidad: string;
  descripcion: string;
  icono: LucideIcon;
}

export const TIPOS_MUESTREO: Record<TipoMuestreo, InfoTipoMuestreo> = {
  TURBIDEZ: { etiqueta: 'Turbidez', unidad: 'NTU', descripcion: 'Partículas en suspensión', icono: FlaskConical },
  CAUDAL: { etiqueta: 'Caudal', unidad: 'm³/s', descripcion: 'Agua que pasa por la sección', icono: Gauge },
  PH: { etiqueta: 'pH', unidad: '', descripcion: 'Acidez o alcalinidad (0–14)', icono: TestTube },
  OXIGENO_DISUELTO: { etiqueta: 'Oxígeno disuelto', unidad: 'mg/L', descripcion: 'Oxígeno para la vida acuática', icono: Wind },
  TEMPERATURA: { etiqueta: 'Temperatura', unidad: '°C', descripcion: 'Temperatura del agua', icono: Thermometer },
};
export const LISTA_TIPOS_MUESTREO = Object.keys(TIPOS_MUESTREO) as TipoMuestreo[];
export const TIPOS_PARAMETRO: TipoParametro[] = ['PH', 'OXIGENO_DISUELTO', 'TEMPERATURA'];
export const esParametro = (tipo: TipoMuestreo): tipo is TipoParametro => (TIPOS_PARAMETRO as string[]).includes(tipo);

// ───── pH, oxígeno disuelto y temperatura (sección "Investigación") ─────
export interface InfoClase {
  etiqueta: string;
  descripcion: string;
  color: string; // variable CSS
}

export const CLASES_PH: Record<ClasificacionPh, InfoClase> = {
  ACIDA: { etiqueta: 'Ácida', descripcion: 'Menor a 6,5: puede ser corrosiva y liberar metales.', color: 'var(--estado-turbia)' },
  ADECUADA: { etiqueta: 'Adecuada', descripcion: 'Entre 6,5 y 8,5: rango recomendado para consumo y vida acuática.', color: 'var(--estado-clara)' },
  ALCALINA: { etiqueta: 'Alcalina', descripcion: 'Mayor a 8,5: sabor desagradable e incrustaciones.', color: 'var(--estado-ligeramente-turbia)' },
};

export const CLASES_OXIGENO: Record<ClasificacionOxigeno, InfoClase> = {
  CRITICO: { etiqueta: 'Crítico', descripcion: 'Menos de 2 mg/L: hipoxia, la mayoría de los peces no sobrevive.', color: 'var(--estado-muy-turbia)' },
  BAJO: { etiqueta: 'Bajo', descripcion: 'Entre 2 y 4 mg/L: la vida acuática está bajo estrés.', color: 'var(--estado-turbia)' },
  ACEPTABLE: { etiqueta: 'Aceptable', descripcion: 'Entre 4 y 6 mg/L: tolerable para especies resistentes.', color: 'var(--estado-ligeramente-turbia)' },
  BUENO: { etiqueta: 'Bueno', descripcion: '6 mg/L o más: adecuado para la vida acuática.', color: 'var(--estado-clara)' },
};

/** Mismas reglas que el servidor; solo para la vista previa mientras el técnico escribe. */
export function clasificarPh(ph: number): ClasificacionPh {
  if (ph < 6.5) return 'ACIDA';
  if (ph <= 8.5) return 'ADECUADA';
  return 'ALCALINA';
}

export function clasificarOxigeno(mgPorLitro: number): ClasificacionOxigeno {
  if (mgPorLitro < 2) return 'CRITICO';
  if (mgPorLitro < 4) return 'BAJO';
  if (mgPorLitro < 6) return 'ACEPTABLE';
  return 'BUENO';
}

/** Rangos aceptados por el servidor para cada parámetro. */
export const RANGOS_PARAMETRO: Record<TipoParametro, { min: number; max: number; ejemplo: string; ayuda: string }> = {
  PH: { min: 0, max: 14, ejemplo: '7,2', ayuda: 'Entre 0 y 14. Lo recomendado para consumo está entre 6,5 y 8,5.' },
  OXIGENO_DISUELTO: { min: 0, max: 25, ejemplo: '7,5', ayuda: 'En mg/L. Un valor de 6 o más es bueno para la vida acuática.' },
  TEMPERATURA: { min: -5, max: 60, ejemplo: '18,5', ayuda: 'En °C. Solo se registra el valor, no se clasifica.' },
};

/** Información de la clase de un resultado de parámetro (null si el parámetro no se clasifica). */
export function claseDeParametro(tipo: TipoParametro, clasificacion?: string): InfoClase | null {
  if (!clasificacion) return null;
  if (tipo === 'PH') return CLASES_PH[clasificacion as ClasificacionPh] ?? null;
  if (tipo === 'OXIGENO_DISUELTO') return CLASES_OXIGENO[clasificacion as ClasificacionOxigeno] ?? null;
  return null;
}

// ───── Roles ─────
export const ROLES: Record<Rol, string> = { ADMIN: 'Administrador', TECNICO: 'Técnico' };

// ───── Salidas de campo: estado según las fechas ─────
export type EstadoSalida = 'PROGRAMADA' | 'EN_CURSO' | 'FINALIZADA';

export function estadoDeSalida(fechaInicio: string, fechaFin: string, hoy = hoyIso()): EstadoSalida {
  if (hoy < fechaInicio) return 'PROGRAMADA';
  if (hoy > fechaFin) return 'FINALIZADA';
  return 'EN_CURSO';
}

export const ETIQUETA_SALIDA: Record<EstadoSalida, { etiqueta: string; tono: 'info' | 'success' | 'neutral' }> = {
  PROGRAMADA: { etiqueta: 'Programada', tono: 'info' },
  EN_CURSO: { etiqueta: 'En curso', tono: 'success' },
  FINALIZADA: { etiqueta: 'Finalizada', tono: 'neutral' },
};
