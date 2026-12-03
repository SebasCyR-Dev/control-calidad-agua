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
    carpeta = await mkdtemp(join(tmpdir(), 'almacen-field-test-'));
    origen = join(carpeta, 'subida.tmp');
    await writeFile(origen, 'contenido');
    almacen = new AlmacenDisco(join(carpeta, 'evidencias'));
  });

  afterEach(() => rm(carpeta, { recursive: true, force: true }));

  it('mueve el archivo con un nombre aleatorio y devuelve la URL pública', async () => {
    const url = await almacen.guardar({ rutaTemporal: origen, extension: '.png' });
    expect(url).toMatch(/^\/evidencias\/[0-9a-f-]{36}\.png$/);
    expect(await readFile(join(carpeta, 'evidencias', url.replace('/evidencias/', '')), 'utf8')).toBe('contenido');
    expect(existsSync(origen)).toBe(false);
  });

  it('eliminar borra el archivo y no falla si ya no existe', async () => {
    const url = await almacen.guardar({ rutaTemporal: origen, extension: '.jpg' });
    await almacen.eliminar(url);
    expect(existsSync(join(carpeta, 'evidencias', url.replace('/evidencias/', '')))).toBe(false);
    await expect(almacen.eliminar(url)).resolves.toBeUndefined();
  });

  it('no permite salir de su carpeta con rutas tipo ../ ni borrar URLs ajenas', async () => {
    const fuera = join(carpeta, 'secreto.txt');
    await writeFile(fuera, 'x');
    await almacen.eliminar('/evidencias/../secreto.txt');
    await almacen.eliminar('https://otro.com/a.jpg');
    expect(existsSync(fuera)).toBe(true);
  });
});
