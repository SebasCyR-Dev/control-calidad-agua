import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

/**
 * Test de arquitectura: hace cumplir la REGLA DE DEPENDENCIA de la arquitectura limpia/hexagonal.
 *   domain  ←  application  ←  infrastructure
 * Las capas internas no pueden importar de las externas ni de frameworks/librerías de infraestructura.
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

const PROHIBIDOS = [
  /^@nestjs\//,
  /^typeorm/,
  /^express/,
  /^bcrypt/,
  /^jsonwebtoken/,
  /^class-validator/,
  /^class-transformer/,
  /^pg$/,
];

const revisar = (capa: string, extraProhibido: RegExp, filtro = (_f: string) => true) => {
  const lista = archivos(join(RAIZ, capa)).filter(filtro);
  describe(capa, () => {
    it('tiene archivos que revisar', () => expect(lista.length).toBeGreaterThan(0));
    it.each(lista.map((f) => [f.slice(RAIZ.length + 1)]))('%s respeta la regla de dependencia', (rel) => {
      for (const origen of importsDe(join(RAIZ, rel))) {
        expect(PROHIBIDOS.some((p) => p.test(origen))).toBe(false);
        expect(origen).not.toMatch(extraProhibido);
      }
    });
  });
};

describe('Arquitectura hexagonal', () => {
  revisar('domain', /application|infrastructure/);
  revisar('application', /infrastructure/, (f) => !f.includes('testing'));
});
