import { randomUUID } from 'node:crypto';
import { mkdir, copyFile, rm } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { AlmacenArchivos } from '../../domain/puertos';

export const PREFIJO_URL_MEDIOS = '/media/';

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
    return `${PREFIJO_URL_MEDIOS}${nombre}`;
  }

  async eliminar(url: string): Promise<void> {
    if (!url.startsWith(PREFIJO_URL_MEDIOS)) return;
    const nombre = basename(url); // basename evita salir del directorio (../)
    await rm(join(this.directorio, nombre), { force: true });
  }
}
