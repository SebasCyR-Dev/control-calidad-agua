import { randomUUID } from 'node:crypto';
import { normalizarNombre } from './texto';

/** Departamento: nivel más alto de la jerarquía geográfica. */
export class Departamento {
  private constructor(
    readonly id: string,
    readonly nombre: string,
  ) {}

  static crear(nombre: string): Departamento {
    return new Departamento(randomUUID(), normalizarNombre(nombre));
  }

  static reconstruir(id: string, nombre: string): Departamento {
    return new Departamento(id, nombre);
  }

  renombrar(nombre: string): Departamento {
    return new Departamento(this.id, normalizarNombre(nombre));
  }
}

export class Municipio {
  private constructor(
    readonly id: string,
    readonly departamentoId: string,
    readonly nombre: string,
  ) {}

  static crear(departamentoId: string, nombre: string): Municipio {
    return new Municipio(randomUUID(), departamentoId, normalizarNombre(nombre));
  }

  static reconstruir(id: string, departamentoId: string, nombre: string): Municipio {
    return new Municipio(id, departamentoId, nombre);
  }

  editar(cambios: { nombre?: string; departamentoId?: string }): Municipio {
    return new Municipio(
      this.id,
      cambios.departamentoId ?? this.departamentoId,
      cambios.nombre !== undefined ? normalizarNombre(cambios.nombre) : this.nombre,
    );
  }
}

export class Comunidad {
  private constructor(
    readonly id: string,
    readonly municipioId: string,
    readonly nombre: string,
  ) {}

  static crear(municipioId: string, nombre: string): Comunidad {
    return new Comunidad(randomUUID(), municipioId, normalizarNombre(nombre));
  }

  static reconstruir(id: string, municipioId: string, nombre: string): Comunidad {
    return new Comunidad(id, municipioId, nombre);
  }

  editar(cambios: { nombre?: string; municipioId?: string }): Comunidad {
    return new Comunidad(
      this.id,
      cambios.municipioId ?? this.municipioId,
      cambios.nombre !== undefined ? normalizarNombre(cambios.nombre) : this.nombre,
    );
  }
}
