import { NoEncontradoError } from '../domain/errores';
import { Comunidad, Departamento, Municipio } from '../domain/localidades';
import {
  ComunidadRepositorio,
  DepartamentoRepositorio,
  MunicipioRepositorio,
} from '../domain/puertos';

// ───────────────────────── Departamentos ─────────────────────────

export class ListarDepartamentos {
  constructor(private readonly departamentos: DepartamentoRepositorio) {}
  ejecutar(): Promise<Departamento[]> {
    return this.departamentos.listar();
  }
}

export class CrearDepartamento {
  constructor(private readonly departamentos: DepartamentoRepositorio) {}
  async ejecutar(datos: { nombre: string }): Promise<Departamento> {
    const departamento = Departamento.crear(datos.nombre);
    await this.departamentos.guardar(departamento);
    return departamento;
  }
}

export class EditarDepartamento {
  constructor(private readonly departamentos: DepartamentoRepositorio) {}
  async ejecutar(id: string, cambios: { nombre?: string }): Promise<Departamento> {
    const actual = await this.departamentos.buscarPorId(id);
    if (!actual) throw new NoEncontradoError('Departamento no encontrado');
    const nuevo = cambios.nombre !== undefined ? actual.renombrar(cambios.nombre) : actual;
    await this.departamentos.guardar(nuevo);
    return nuevo;
  }
}

export class EliminarDepartamento {
  constructor(private readonly departamentos: DepartamentoRepositorio) {}
  async ejecutar(id: string): Promise<void> {
    if (!(await this.departamentos.buscarPorId(id))) {
      throw new NoEncontradoError('Departamento no encontrado');
    }
    await this.departamentos.eliminar(id);
  }
}

/** Carga inicial: solo si no existe ningún departamento. Devuelve cuántos creó. */
export class SembrarDepartamentos {
  constructor(private readonly departamentos: DepartamentoRepositorio) {}
  async ejecutar(nombres: string[]): Promise<number> {
    if ((await this.departamentos.contar()) > 0) return 0;
    for (const nombre of nombres) {
      await this.departamentos.guardar(Departamento.crear(nombre));
    }
    return nombres.length;
  }
}

// ───────────────────────── Municipios ─────────────────────────

export class ListarMunicipios {
  constructor(private readonly municipios: MunicipioRepositorio) {}
  ejecutar(filtros: { departamentoId?: string } = {}): Promise<Municipio[]> {
    return this.municipios.listar(filtros);
  }
}

export class CrearMunicipio {
  constructor(
    private readonly municipios: MunicipioRepositorio,
    private readonly departamentos: DepartamentoRepositorio,
  ) {}
  async ejecutar(datos: { departamentoId: string; nombre: string }): Promise<Municipio> {
    if (!(await this.departamentos.buscarPorId(datos.departamentoId))) {
      throw new NoEncontradoError('Departamento no encontrado');
    }
    const municipio = Municipio.crear(datos.departamentoId, datos.nombre);
    await this.municipios.guardar(municipio);
    return municipio;
  }
}

export class EditarMunicipio {
  constructor(
    private readonly municipios: MunicipioRepositorio,
    private readonly departamentos: DepartamentoRepositorio,
  ) {}
  async ejecutar(
    id: string,
    cambios: { nombre?: string; departamentoId?: string },
  ): Promise<Municipio> {
    const actual = await this.municipios.buscarPorId(id);
    if (!actual) throw new NoEncontradoError('Municipio no encontrado');
    if (
      cambios.departamentoId !== undefined &&
      !(await this.departamentos.buscarPorId(cambios.departamentoId))
    ) {
      throw new NoEncontradoError('Departamento no encontrado');
    }
    const nuevo = actual.editar(cambios);
    await this.municipios.guardar(nuevo);
    return nuevo;
  }
}

export class EliminarMunicipio {
  constructor(private readonly municipios: MunicipioRepositorio) {}
  async ejecutar(id: string): Promise<void> {
    if (!(await this.municipios.buscarPorId(id))) {
      throw new NoEncontradoError('Municipio no encontrado');
    }
    await this.municipios.eliminar(id);
  }
}

// ───────────────────────── Comunidades ─────────────────────────

export class ListarComunidades {
  constructor(private readonly comunidades: ComunidadRepositorio) {}
  ejecutar(filtros: { municipioId?: string; departamentoId?: string } = {}): Promise<Comunidad[]> {
    return this.comunidades.listar(filtros);
  }
}

export class CrearComunidad {
  constructor(
    private readonly comunidades: ComunidadRepositorio,
    private readonly municipios: MunicipioRepositorio,
  ) {}
  async ejecutar(datos: { municipioId: string; nombre: string }): Promise<Comunidad> {
    if (!(await this.municipios.buscarPorId(datos.municipioId))) {
      throw new NoEncontradoError('Municipio no encontrado');
    }
    const comunidad = Comunidad.crear(datos.municipioId, datos.nombre);
    await this.comunidades.guardar(comunidad);
    return comunidad;
  }
}

export class EditarComunidad {
  constructor(
    private readonly comunidades: ComunidadRepositorio,
    private readonly municipios: MunicipioRepositorio,
  ) {}
  async ejecutar(
    id: string,
    cambios: { nombre?: string; municipioId?: string },
  ): Promise<Comunidad> {
    const actual = await this.comunidades.buscarPorId(id);
    if (!actual) throw new NoEncontradoError('Comunidad no encontrada');
    if (
      cambios.municipioId !== undefined &&
      !(await this.municipios.buscarPorId(cambios.municipioId))
    ) {
      throw new NoEncontradoError('Municipio no encontrado');
    }
    const nueva = actual.editar(cambios);
    await this.comunidades.guardar(nueva);
    return nueva;
  }
}

export class EliminarComunidad {
  constructor(private readonly comunidades: ComunidadRepositorio) {}
  async ejecutar(id: string): Promise<void> {
    if (!(await this.comunidades.buscarPorId(id))) {
      throw new NoEncontradoError('Comunidad no encontrada');
    }
    await this.comunidades.eliminar(id);
  }
}
