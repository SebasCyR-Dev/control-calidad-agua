import { randomUUID } from 'node:crypto';
import { copyFile, mkdir, rm } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { AlmacenArchivos } from '../../domain/puertos';

export const PREFIJO_URL_EVIDENCIAS = '/evidencias/';

/** Adaptador de almacenamiento en disco local (se monta como volumen en Docker). */
export class AlmacenDisco extends AlmacenArchivos {
  constructor(private readonly directorio: string) {
    super();
  }

  async guardar(archivo: { rutaTemporal: string; extension: string }): Promise<string> {
    await mkdir(this.directorio, { recursive: true });
    const nombre = `${randomUUID()}${archivo.extension}`; // nunca se usa el nombre original
    // copia + borrado en vez de rename: el temporal puede estar en otro volumen
    await copyFile(archivo.rutaTemporal, join(this.directorio, nombre));
    await rm(archivo.rutaTemporal, { force: true });
    return `${PREFIJO_URL_EVIDENCIAS}${nombre}`;
  }

  async eliminar(url: string): Promise<void> {
    if (!url.startsWith(PREFIJO_URL_EVIDENCIAS)) return;
    await rm(join(this.directorio, basename(url)), { force: true }); // basename evita salir de la carpeta
  }
}
