import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

/**
 * Test de arquitectura: hace cumplir la REGLA DE DEPENDENCIA de la arquitectura limpia/hexagonal.
 *   domain  ←  application  ←  infrastructure
 * Las capas internas no pueden importar de las externas ni de frameworks.
 */

const RAIZ = resolve(__dirname);

function archivos(dir: string): string[] {
  return readdirSync(dir).flatMap((nombre) => {
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) return archivos(ruta);
    return ruta.endsWith('.ts') && !ruta.endsWith('.spec.ts') ? [ruta] : [];
  });
}

function importsDe(archivo: string): string[] {
  const codigo = readFileSync(archivo, 'utf8');
  return [...codigo.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
}

const FRAMEWORKS = [/^@nestjs\//, /^typeorm/, /^multer/, /^express/, /^class-validator/, /^class-transformer/, /^pg$/];

describe('Arquitectura hexagonal', () => {
  describe('domain', () => {
    const lista = archivos(join(RAIZ, 'domain'));

    it('tiene archivos que revisar', () => expect(lista.length).toBeGreaterThan(0));

    it.each(lista.map((f) => [f.replace(RAIZ, 'src')]))('%s no depende de frameworks ni de otras capas', (rel) => {
      const archivo = join(RAIZ, '..', rel);
      for (const origen of importsDe(archivo)) {
        expect(FRAMEWORKS.some((f) => f.test(origen))).toBe(false);
        expect(origen).not.toMatch(/application|infrastructure/);
      }
    });
  });

  describe('application', () => {
    const lista = archivos(join(RAIZ, 'application')).filter((f) => !f.includes('testing'));

    it('tiene archivos que revisar', () => expect(lista.length).toBeGreaterThan(0));

    it.each(lista.map((f) => [f.replace(RAIZ, 'src')]))('%s solo depende del dominio', (rel) => {
      const archivo = join(RAIZ, '..', rel);
      for (const origen of importsDe(archivo)) {
        expect(FRAMEWORKS.some((f) => f.test(origen))).toBe(false);
        expect(origen).not.toMatch(/infrastructure/);
      }
    });
  });
});
