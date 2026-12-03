import { ConflictoError, NoEncontradoError, ValidacionError } from '../domain/errores';
import { Rol } from '../domain/rol';
import { HasheadorFalso, UsuariosEnMemoria } from './testing/en-memoria';
import {
  CrearAdminInicial,
  CrearUsuario,
  DarDeBajaUsuario,
  EditarUsuario,
  ListarUsuarios,
  ObtenerUsuario,
} from './usuarios';

function entorno() {
  const repo = new UsuariosEnMemoria();
  const hasheador = new HasheadorFalso();
  const crear = new CrearUsuario(repo, hasheador);
  return { repo, hasheador, crear, editar: new EditarUsuario(repo, hasheador) };
}

const datos = { nombre: 'Ana', email: 'ana@mail.com', password: 'secreta123', rol: Rol.TECNICO };

describe('CrearUsuario', () => {
  it('guarda con el correo normalizado y la clave hasheada, y no expone el hash', async () => {
    const { crear, repo } = entorno();
    const vista = await crear.ejecutar({ ...datos, email: '  ANA@Mail.com ' });
    expect(vista).not.toHaveProperty('passwordHash');
    const guardado = [...repo.datos.values()][0];
    expect(guardado.email).toBe('ana@mail.com');
    expect(guardado.passwordHash).toBe('hash(secreta123)');
  });

  it('rechaza un correo ya registrado', async () => {
    const { crear } = entorno();
    await crear.ejecutar(datos);
    await expect(crear.ejecutar({ ...datos, email: 'ANA@mail.com' })).rejects.toThrow(ConflictoError);
  });

  it('rechaza contraseña corta, correo inválido y rol inválido sin guardar nada', async () => {
    const { crear, repo } = entorno();
    await expect(crear.ejecutar({ ...datos, password: '123' })).rejects.toThrow(ValidacionError);
    await expect(crear.ejecutar({ ...datos, email: 'x' })).rejects.toThrow(ValidacionError);
    await expect(crear.ejecutar({ ...datos, rol: 'JEFE' as Rol })).rejects.toThrow(ValidacionError);
    expect(repo.datos.size).toBe(0);
  });
});

describe('ListarUsuarios y ObtenerUsuario', () => {
  it('por defecto solo activos; filtra por rol e incluye inactivos si se pide', async () => {
    const { crear, repo } = entorno();
    const a = await crear.ejecutar(datos);
    await crear.ejecutar({ ...datos, email: 'b@mail.com', rol: Rol.ADMIN });
    await new DarDeBajaUsuario(repo).ejecutar(a.id, 'otro');

    const listar = new ListarUsuarios(repo);
    expect(await listar.ejecutar()).toHaveLength(1);
    expect(await listar.ejecutar({ incluirInactivos: true })).toHaveLength(2);
    expect(await listar.ejecutar({ rol: Rol.TECNICO })).toHaveLength(0);
  });

  it('obtener falla si no existe', async () => {
    const { repo } = entorno();
    await expect(new ObtenerUsuario(repo).ejecutar('nope')).rejects.toThrow(NoEncontradoError);
  });
});

describe('EditarUsuario', () => {
  it('actualiza solo lo enviado y vuelve a hashear la clave si se cambia', async () => {
    const { crear, editar, repo } = entorno();
    const u = await crear.ejecutar(datos);
    const vista = await editar.ejecutar(u.id, { nombre: 'Ana María', password: 'otra-clave-123' });
    expect(vista.nombre).toBe('Ana María');
    expect(vista.email).toBe('ana@mail.com');
    expect(repo.datos.get(u.id)?.passwordHash).toBe('hash(otra-clave-123)');
  });

  it('rechaza el correo de otro usuario pero acepta el propio', async () => {
    const { crear, editar } = entorno();
    const a = await crear.ejecutar(datos);
    await crear.ejecutar({ ...datos, email: 'otro@mail.com' });
    await expect(editar.ejecutar(a.id, { email: 'otro@mail.com' })).rejects.toThrow(ConflictoError);
    await expect(editar.ejecutar(a.id, { email: 'ANA@mail.com' })).resolves.toBeDefined();
  });

  it('no deja degradar ni desactivar al último administrador activo', async () => {
    const { crear, editar } = entorno();
    const admin = await crear.ejecutar({ ...datos, rol: Rol.ADMIN });
    await expect(editar.ejecutar(admin.id, { rol: Rol.TECNICO })).rejects.toThrow(ConflictoError);
    await expect(editar.ejecutar(admin.id, { activo: false })).rejects.toThrow(ConflictoError);
  });

  it('permite degradar a un administrador si hay otro activo', async () => {
    const { crear, editar } = entorno();
    const a = await crear.ejecutar({ ...datos, rol: Rol.ADMIN });
    await crear.ejecutar({ ...datos, email: 'b@mail.com', rol: Rol.ADMIN });
    expect((await editar.ejecutar(a.id, { rol: Rol.TECNICO })).rol).toBe(Rol.TECNICO);
  });

  it('permite reactivar a un usuario dado de baja', async () => {
    const { crear, editar, repo } = entorno();
    const u = await crear.ejecutar(datos);
    await new DarDeBajaUsuario(repo).ejecutar(u.id, 'otro');
    expect((await editar.ejecutar(u.id, { activo: true })).activo).toBe(true);
  });

  it('falla si el usuario no existe o la nueva clave es corta', async () => {
    const { crear, editar } = entorno();
    await expect(editar.ejecutar('nope', {})).rejects.toThrow(NoEncontradoError);
    const u = await crear.ejecutar(datos);
    await expect(editar.ejecutar(u.id, { password: '1' })).rejects.toThrow(ValidacionError);
  });
});

describe('DarDeBajaUsuario', () => {
  it('es baja lógica: el usuario sigue existiendo pero inactivo', async () => {
    const { crear, repo } = entorno();
    const u = await crear.ejecutar(datos);
    const vista = await new DarDeBajaUsuario(repo).ejecutar(u.id, 'admin');
    expect(vista.activo).toBe(false);
    expect(repo.datos.get(u.id)?.activo).toBe(false);
  });

  it('no permite darse de baja a uno mismo', async () => {
    const { crear, repo } = entorno();
    const u = await crear.ejecutar(datos);
    await expect(new DarDeBajaUsuario(repo).ejecutar(u.id, u.id)).rejects.toThrow(ValidacionError);
  });

  it('no deja dar de baja al último administrador activo', async () => {
    const { crear, repo } = entorno();
    const admin = await crear.ejecutar({ ...datos, rol: Rol.ADMIN });
    await expect(new DarDeBajaUsuario(repo).ejecutar(admin.id, 'otro')).rejects.toThrow(ConflictoError);
  });
});

describe('CrearAdminInicial', () => {
  it('crea el admin solo si no hay usuarios', async () => {
    const { repo, crear } = entorno();
    const inicial = new CrearAdminInicial(repo, crear);
    expect(await inicial.ejecutar('admin@mail.com', 'clave-larga-1')).toBe(true);
    expect([...repo.datos.values()][0].rol).toBe(Rol.ADMIN);
    expect(await inicial.ejecutar('otro@mail.com', 'clave-larga-1')).toBe(false);
    expect(repo.datos.size).toBe(1);
  });
});
