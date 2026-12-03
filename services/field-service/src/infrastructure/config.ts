import { join } from 'node:path';

/** Carpeta donde se guardan las evidencias (imágenes/videos) de los muestreos. */
export const directorioEvidencias = () => process.env.UPLOADS_DIR ?? join(process.cwd(), 'uploads');

export function requerirEntorno(nombre: string): string {
  const valor = process.env[nombre];
  if (!valor) throw new Error(`Falta la variable de entorno ${nombre}`);
  return valor;
}
