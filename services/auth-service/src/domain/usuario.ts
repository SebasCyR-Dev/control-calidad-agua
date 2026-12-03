import { randomUUID } from 'node:crypto';
import { ValidacionError } from './errores';
import { normalizarEmail, normalizarNombre } from './reglas';
import { Rol } from './rol';

export interface UsuarioProps {
  id: string;
  nombre: string;
  email: string;
  passwordHash: string;
  rol: Rol;
  /** false = dado de baja (baja lógica: se conserva el historial). */
  activo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CambiosUsuario {
  nombre?: string;
  email?: string;
  passwordHash?: string;
  rol?: Rol;
  activo?: boolean;
}

function validarRol(rol: string): Rol {
  if (!Object.values(Rol).includes(rol as Rol)) {
    throw new ValidacionError('El rol debe ser ADMIN o TECNICO');
  }
  return rol as Rol;
}

/** Entidad de dominio inmutable: cada cambio devuelve una nueva instancia ya validada. */
export class Usuario {
  private constructor(private readonly props: UsuarioProps) {}

  static crear(datos: { nombre: string; email: string; passwordHash: string; rol: Rol }): Usuario {
    const ahora = new Date();
    return new Usuario({
      id: randomUUID(),
      nombre: normalizarNombre(datos.nombre),
      email: normalizarEmail(datos.email),
      passwordHash: datos.passwordHash,
      rol: validarRol(datos.rol),
      activo: true,
      createdAt: ahora,
      updatedAt: ahora,
    });
  }

  static reconstruir(props: UsuarioProps): Usuario {
    return new Usuario(props);
  }

  editar(cambios: CambiosUsuario): Usuario {
    const p = this.props;
    return new Usuario({
      ...p,
      nombre: cambios.nombre !== undefined ? normalizarNombre(cambios.nombre) : p.nombre,
      email: cambios.email !== undefined ? normalizarEmail(cambios.email) : p.email,
      passwordHash: cambios.passwordHash ?? p.passwordHash,
      rol: cambios.rol !== undefined ? validarRol(cambios.rol) : p.rol,
      activo: cambios.activo ?? p.activo,
      updatedAt: new Date(),
    });
  }

  darDeBaja(): Usuario {
    return this.editar({ activo: false });
  }

  /** ¿Sigue siendo administrador activo después de aplicar estos cambios? */
  seraAdminActivoCon(cambios: CambiosUsuario): boolean {
    return (cambios.rol ?? this.rol) === Rol.ADMIN && (cambios.activo ?? this.activo);
  }

  get esAdminActivo(): boolean {
    return this.rol === Rol.ADMIN && this.activo;
  }

  get id() { return this.props.id; }
  get nombre() { return this.props.nombre; }
  get email() { return this.props.email; }
  get passwordHash() { return this.props.passwordHash; }
  get rol() { return this.props.rol; }
  get activo() { return this.props.activo; }
  get createdAt() { return this.props.createdAt; }
  get updatedAt() { return this.props.updatedAt; }
}
