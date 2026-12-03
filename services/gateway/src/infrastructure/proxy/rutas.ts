import { UrlsServicios } from '../config';

/**
 * Tabla de enrutamiento: ÚNICA fuente de verdad de qué se expone hacia afuera.
 * Todo lo que no esté aquí (p. ej. /internal/*) no se enruta: responde 404.
 */
export interface Ruta {
  servicio: keyof UrlsServicios;
  prefijos: string[];
  /** true: /api/usuarios → /usuarios en el servicio. false: la URL se reenvía tal cual. */
  quitarApi: boolean;
}

export const RUTAS: Ruta[] = [
  { servicio: 'auth', prefijos: ['/api/auth', '/api/usuarios'], quitarApi: true },
  {
    servicio: 'geo',
    prefijos: ['/api/departamentos', '/api/municipios', '/api/comunidades', '/api/cuerpos-agua'],
    quitarApi: true,
  },
  {
    servicio: 'field',
    prefijos: ['/api/salidas-campo', '/api/muestreos', '/api/reportes'],
    quitarApi: true,
  },
  // Archivos subidos: las URLs que guarda la base ya son /media/... y /evidencias/...
  { servicio: 'geo', prefijos: ['/media'], quitarApi: false },
  { servicio: 'field', prefijos: ['/evidencias'], quitarApi: false },
];

/** ¿`ruta` es `prefijo` o está dentro de él? (con límite de segmento: /api/auth no atrapa /api/authx) */
export function coincidePrefijo(ruta: string, prefijo: string): boolean {
  return ruta === prefijo || ruta.startsWith(`${prefijo}/`);
}

export function rutaDe(path: string): Ruta | undefined {
  return RUTAS.find((r) => r.prefijos.some((p) => coincidePrefijo(path, p)));
}

/**
 * Rutas enrutadas que NO exigen token:
 *  - el inicio de sesión
 *  - los archivos de galería/evidencias (se cargan con <img>/<video>, que no envían cabeceras;
 *    sus nombres son UUID aleatorios imposibles de adivinar)
 */
export function esPublica(path: string, metodo: string): boolean {
  if (coincidePrefijo(path, '/api/auth/login') && metodo === 'POST') return true;
  const soloLectura = metodo === 'GET' || metodo === 'HEAD';
  return soloLectura && (coincidePrefijo(path, '/media') || coincidePrefijo(path, '/evidencias'));
}

/** Debe llevar un JWT válido: se enruta y no es pública. (/api/public/* y lo no enrutado quedan fuera.) */
export function requiereAutenticacion(path: string, metodo: string): boolean {
  return rutaDe(path) !== undefined && !esPublica(path, metodo);
}
