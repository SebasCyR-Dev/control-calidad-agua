import { NoAutenticadoError } from '../domain/errores';
import { Rol } from '../domain/rol';
import { IniciarSesion, ObtenerPerfil } from './sesion';
import { DarDeBajaUsuario, CrearUsuario } from './usuarios';
import { EmisorFalso, HasheadorFalso, UsuariosEnMemoria } from './testing/en-memoria';

async function entorno() {
  const repo = new UsuariosEnMemoria();
  const hasheador = new HasheadorFalso();
  const emisor = new EmisorFalso();
  const usuario = await new CrearUsuario(repo, hasheador).ejecutar({
    nombre: 'Ana',
    email: 'ana@mail.com',
    password: 'clave-correcta',
    rol: Rol.TECNICO,
  });
  return { repo, emisor, usuario, login: new IniciarSesion(repo, hasheador, emisor) };
}

describe('IniciarSesion', () => {
  it('devuelve token con id, rol y nombre, y no expone el hash', async () => {
    const { login, emisor, usuario } = await entorno();
    const r = await login.ejecutar('ana@mail.com', 'clave-correcta');
    expect(r.accessToken).toBe(`token-de-${usuario.id}`);
    expect(emisor.emitidos[0]).toEqual({ sub: usuario.id, rol: Rol.TECNICO, nombre: 'Ana' });
    expect(r.usuario).not.toHaveProperty('passwordHash');
  });

  it('acepta el correo con otras mayúsculas', async () => {
    const { login } = await entorno();
    await expect(login.ejecutar('  ANA@Mail.com ', 'clave-correcta')).resolves.toBeDefined();
  });

  it.each([
    ['clave incorrecta', 'ana@mail.com', 'mala'],
    ['correo inexistente', 'nadie@mail.com', 'clave-correcta'],
    ['correo con formato inválido', 'esto-no-es-correo', 'clave-correcta'],
  ])('rechaza con el mismo mensaje: %s', async (_caso, email, password) => {
    const { login, emisor } = await entorno();
    await expect(login.ejecutar(email, password)).rejects.toThrow(
      new NoAutenticadoError('Credenciales inválidas'),
    );
    expect(emisor.emitidos).toHaveLength(0);
  });

  it('rechaza a un usuario dado de baja aunque la clave sea correcta', async () => {
    const { login, repo, usuario, emisor } = await entorno();
    await new DarDeBajaUsuario(repo).ejecutar(usuario.id, 'admin');
    await expect(login.ejecutar('ana@mail.com', 'clave-correcta')).rejects.toThrow(NoAutenticadoError);
    expect(emisor.emitidos).toHaveLength(0);
  });
});

describe('ObtenerPerfil', () => {
  it('devuelve el usuario activo', async () => {
    const { repo, usuario } = await entorno();
    expect((await new ObtenerPerfil(repo).ejecutar(usuario.id)).email).toBe('ana@mail.com');
  });

  it('falla si el usuario fue dado de baja o no existe', async () => {
    const { repo, usuario } = await entorno();
    const perfil = new ObtenerPerfil(repo);
    await expect(perfil.ejecutar('nope')).rejects.toThrow(NoAutenticadoError);
    await new DarDeBajaUsuario(repo).ejecutar(usuario.id, 'admin');
    await expect(perfil.ejecutar(usuario.id)).rejects.toThrow(NoAutenticadoError);
  });
});
