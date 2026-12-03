import { ConflictoError, NoEncontradoError, ValidacionError } from '../domain/errores';
import { HasheadorClaves, UsuarioRepositorio } from '../domain/puertos';
import { normalizarEmail, validarPassword } from '../domain/reglas';
import { Rol } from '../domain/rol';
import { CambiosUsuario, Usuario } from '../domain/usuario';
import { aVista, UsuarioVista } from './vista';

async function asegurarOtroAdminActivo(usuarios: UsuarioRepositorio) {
  if ((await usuarios.contarAdminsActivos()) <= 1) {
    throw new ConflictoError('Debe quedar al menos un administrador activo');
  }
}

async function buscarOFallar(usuarios: UsuarioRepositorio, id: string): Promise<Usuario> {
  const usuario = await usuarios.buscarPorId(id);
  if (!usuario) throw new NoEncontradoError('Usuario no encontrado');
  return usuario;
}

async function asegurarEmailLibre(usuarios: UsuarioRepositorio, email: string) {
  if (await usuarios.buscarPorEmail(email)) {
    throw new ConflictoError('Ya existe un usuario con ese correo');
  }
}

export class CrearUsuario {
  constructor(
    private readonly usuarios: UsuarioRepositorio,
    private readonly hasheador: HasheadorClaves,
  ) {}

  async ejecutar(datos: {
    nombre: string;
    email: string;
    password: string;
    rol: Rol;
  }): Promise<UsuarioVista> {
    const email = normalizarEmail(datos.email);
    validarPassword(datos.password);
    await asegurarEmailLibre(this.usuarios, email);

    const usuario = Usuario.crear({
      nombre: datos.nombre,
      email,
      passwordHash: await this.hasheador.hashear(datos.password),
      rol: datos.rol,
    });
    await this.usuarios.guardar(usuario);
    return aVista(usuario);
  }
}

export class ListarUsuarios {
  constructor(private readonly usuarios: UsuarioRepositorio) {}
  async ejecutar(filtros: { rol?: Rol; incluirInactivos?: boolean } = {}): Promise<UsuarioVista[]> {
    return (await this.usuarios.listar(filtros)).map(aVista);
  }
}

export class ObtenerUsuario {
  constructor(private readonly usuarios: UsuarioRepositorio) {}
  async ejecutar(id: string): Promise<UsuarioVista> {
    return aVista(await buscarOFallar(this.usuarios, id));
  }
}

export interface CambiosUsuarioInput {
  nombre?: string;
  email?: string;
  password?: string;
  rol?: Rol;
  /** false = dar de baja, true = reactivar */
  activo?: boolean;
}

export class EditarUsuario {
  constructor(
    private readonly usuarios: UsuarioRepositorio,
    private readonly hasheador: HasheadorClaves,
  ) {}

  async ejecutar(id: string, cambios: CambiosUsuarioInput): Promise<UsuarioVista> {
    const actual = await buscarOFallar(this.usuarios, id);

    // Regla: nunca puede quedar el sistema sin un administrador activo.
    const dominio: CambiosUsuario = {
      nombre: cambios.nombre,
      email: cambios.email,
      rol: cambios.rol,
      activo: cambios.activo,
    };
    if (actual.esAdminActivo && !actual.seraAdminActivoCon(dominio)) {
      await asegurarOtroAdminActivo(this.usuarios);
    }

    if (cambios.email !== undefined) {
      const email = normalizarEmail(cambios.email);
      if (email !== actual.email) await asegurarEmailLibre(this.usuarios, email);
    }
    if (cambios.password !== undefined) {
      validarPassword(cambios.password);
      dominio.passwordHash = await this.hasheador.hashear(cambios.password);
    }

    const nuevo = actual.editar(dominio);
    await this.usuarios.guardar(nuevo);
    return aVista(nuevo);
  }
}

/** Baja lógica: ya no puede iniciar sesión, pero se conserva su historial. */
export class DarDeBajaUsuario {
  constructor(private readonly usuarios: UsuarioRepositorio) {}

  async ejecutar(id: string, solicitanteId: string): Promise<UsuarioVista> {
    if (id === solicitanteId) throw new ValidacionError('No puedes darte de baja a ti mismo');
    const actual = await buscarOFallar(this.usuarios, id);
    if (!actual.activo) return aVista(actual);
    if (actual.esAdminActivo) await asegurarOtroAdminActivo(this.usuarios);
    const baja = actual.darDeBaja();
    await this.usuarios.guardar(baja);
    return aVista(baja);
  }
}

/** Crea el primer administrador solo si no existe ningún usuario. */
export class CrearAdminInicial {
  constructor(
    private readonly usuarios: UsuarioRepositorio,
    private readonly crearUsuario: CrearUsuario,
  ) {}

  async ejecutar(email: string, password: string): Promise<boolean> {
    if ((await this.usuarios.contar()) > 0) return false;
    await this.crearUsuario.ejecutar({ nombre: 'Administrador', email, password, rol: Rol.ADMIN });
    return true;
  }
}
