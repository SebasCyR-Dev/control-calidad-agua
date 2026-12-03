import { NoAutenticadoError } from '../domain/errores';
import { EmisorTokens, HasheadorClaves, UsuarioRepositorio } from '../domain/puertos';
import { normalizarEmail } from '../domain/reglas';
import { aVista, UsuarioVista } from './vista';

export class IniciarSesion {
  // Hash de relleno: se compara aunque el correo no exista, para que el tiempo de
  // respuesta no revele qué correos están registrados.
  private hashDeRelleno?: Promise<string>;

  constructor(
    private readonly usuarios: UsuarioRepositorio,
    private readonly hasheador: HasheadorClaves,
    private readonly emisor: EmisorTokens,
  ) {}

  async ejecutar(
    email: string,
    password: string,
  ): Promise<{ accessToken: string; usuario: UsuarioVista }> {
    let correo: string | null = null;
    try {
      correo = normalizarEmail(email);
    } catch {
      /* un correo con formato inválido es simplemente "credenciales inválidas" */
    }
    const usuario = correo ? await this.usuarios.buscarPorEmail(correo) : null;

    this.hashDeRelleno ??= this.hasheador.hashear('relleno-sin-uso');
    const coincide = await this.hasheador.comparar(
      password,
      usuario?.passwordHash ?? (await this.hashDeRelleno),
    );

    // Mismo mensaje para correo inexistente, clave errónea o usuario dado de baja.
    if (!usuario || !usuario.activo || !coincide) {
      throw new NoAutenticadoError('Credenciales inválidas');
    }

    const accessToken = await this.emisor.emitir({
      sub: usuario.id,
      rol: usuario.rol,
      nombre: usuario.nombre,
    });
    return { accessToken, usuario: aVista(usuario) };
  }
}

/** Datos frescos del usuario del token; falla si lo dieron de baja después de iniciar sesión. */
export class ObtenerPerfil {
  constructor(private readonly usuarios: UsuarioRepositorio) {}

  async ejecutar(id: string): Promise<UsuarioVista> {
    const usuario = await this.usuarios.buscarPorId(id);
    if (!usuario || !usuario.activo) throw new NoAutenticadoError('Sesión no válida');
    return aVista(usuario);
  }
}
