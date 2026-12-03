/** Adaptadores en memoria de los puertos, solo para tests (no se compilan en el build). */
import { ConflictoError } from '../../domain/errores';
import {
  DatosToken,
  EmisorTokens,
  HasheadorClaves,
  UsuarioRepositorio,
} from '../../domain/puertos';
import { Rol } from '../../domain/rol';
import { Usuario } from '../../domain/usuario';

export class UsuariosEnMemoria extends UsuarioRepositorio {
  readonly datos = new Map<string, Usuario>();

  async buscarPorId(id: string) { return this.datos.get(id) ?? null; }
  async buscarPorIds(ids: string[]) {
    return ids.map((id) => this.datos.get(id)).filter((u): u is Usuario => !!u);
  }
  async buscarPorEmail(email: string) {
    return [...this.datos.values()].find((u) => u.email === email) ?? null;
  }
  async listar(f: { rol?: Rol; incluirInactivos?: boolean }) {
    return [...this.datos.values()].filter(
      (u) => (!f.rol || u.rol === f.rol) && (f.incluirInactivos || u.activo),
    );
  }
  async guardar(u: Usuario) {
    const otro = await this.buscarPorEmail(u.email);
    if (otro && otro.id !== u.id) throw new ConflictoError('correo duplicado');
    this.datos.set(u.id, u);
  }
  async contar() { return this.datos.size; }
  async contarAdminsActivos() { return [...this.datos.values()].filter((u) => u.esAdminActivo).length; }
}

/** "Hash" reversible y rápido para tests. */
export class HasheadorFalso extends HasheadorClaves {
  async hashear(plano: string) { return `hash(${plano})`; }
  async comparar(plano: string, hash: string) { return hash === `hash(${plano})`; }
}

export class EmisorFalso extends EmisorTokens {
  readonly emitidos: DatosToken[] = [];
  async emitir(datos: DatosToken) {
    this.emitidos.push(datos);
    return `token-de-${datos.sub}`;
  }
}
