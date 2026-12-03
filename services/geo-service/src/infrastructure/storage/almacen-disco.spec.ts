import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { AlmacenDisco } from './almacen-disco';

describe('AlmacenDisco', () => {
  let carpeta: string;
  let origen: string;
  let almacen: AlmacenDisco;

  beforeEach(async () => {
    carpeta = await mkdtemp(join(tmpdir(), 'almacen-test-'));
    origen = join(carpeta, 'subida.tmp');
    await writeFile(origen, 'contenido');
    almacen = new AlmacenDisco(join(carpeta, 'media'));
  });

  afterEach(() => rm(carpeta, { recursive: true, force: true }));

  it('mueve el archivo, genera un nombre aleatorio con la extensión dada y devuelve la URL', async () => {
    const url = await almacen.guardar({ rutaTemporal: origen, extension: '.png' });
    expect(url).toMatch(/^\/media\/[0-9a-f-]{36}\.png$/);
    expect(await readFile(join(carpeta, 'media', url.replace('/media/', '')), 'utf8')).toBe('contenido');
    expect(existsSync(origen)).toBe(false); // el temporal se elimina
  });

  it('eliminar borra el archivo y no falla si ya no existe', async () => {
    const url = await almacen.guardar({ rutaTemporal: origen, extension: '.jpg' });
    await almacen.eliminar(url);
    expect(existsSync(join(carpeta, 'media', url.replace('/media/', '')))).toBe(false);
    await expect(almacen.eliminar(url)).resolves.toBeUndefined();
  });

  it('no permite salir de su carpeta con rutas tipo ../', async () => {
    const fuera = join(carpeta, 'secreto.txt');
    await writeFile(fuera, 'x');
    await almacen.eliminar('/media/../secreto.txt');
    expect(existsSync(fuera)).toBe(true);
  });

  it('ignora URLs que no son de su almacén', async () => {
    await expect(almacen.eliminar('https://otro.com/a.jpg')).resolves.toBeUndefined();
  });
});
