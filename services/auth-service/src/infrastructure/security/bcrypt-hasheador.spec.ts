import { BcryptHasheador } from './bcrypt-hasheador';

describe('BcryptHasheador', () => {
  const hasheador = new BcryptHasheador(4); // pocas rondas: más rápido en tests

  it('hashea de forma no reversible y verifica la clave correcta', async () => {
    const hash = await hasheador.hashear('mi-clave-secreta');
    expect(hash).not.toContain('mi-clave-secreta');
    expect(await hasheador.comparar('mi-clave-secreta', hash)).toBe(true);
    expect(await hasheador.comparar('otra-clave', hash)).toBe(false);
  });

  it('dos hashes de la misma clave son distintos (sal aleatoria)', async () => {
    expect(await hasheador.hashear('igual-igual')).not.toBe(await hasheador.hashear('igual-igual'));
  });
});
