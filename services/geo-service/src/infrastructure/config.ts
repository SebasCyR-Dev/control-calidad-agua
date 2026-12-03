import { join } from 'node:path';

/** Carpeta donde se guardan las imágenes y videos subidos (en Docker es un volumen). */
export const directorioMedios = () => process.env.UPLOADS_DIR ?? join(process.cwd(), 'uploads');
