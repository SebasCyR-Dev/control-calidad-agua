/**
 * Adaptadores en memoria de los puertos, solo para tests (no se compilan en el build).
 * Permiten probar los casos de uso sin base de datos ni disco.
 */
import { CuerpoAgua } from '../../domain/cuerpo-agua';
import { ConflictoError } from '../../domain/errores';
import { Comunidad, Departamento, Municipio } from '../../domain/localidades';
import { Medio } from '../../domain/medio';
import {
  AlmacenArchivos,
  ComunidadRepositorio,
  CuerpoAguaConsultas,
  CuerpoAguaDetalle,
  CuerpoAguaRepositorio,
  DepartamentoRepositorio,
  MedioRepositorio,
  MunicipioRepositorio,
} from '../../domain/puertos';

export class DepartamentosEnMemoria extends DepartamentoRepositorio {
  readonly datos = new Map<string, Departamento>();
  hijos = false; // simula "tiene municipios"

  async listar() { return [...this.datos.values()]; }
  async buscarPorId(id: string) { return this.datos.get(id) ?? null; }
  async guardar(d: Departamento) { this.datos.set(d.id, d); }
  async eliminar(id: string) {
    if (this.hijos) throw new ConflictoError('tiene municipios');
    this.datos.delete(id);
  }
  async contar() { return this.datos.size; }
}

export class MunicipiosEnMemoria extends MunicipioRepositorio {
  readonly datos = new Map<string, Municipio>();
  async listar(f: { departamentoId?: string }) {
    return [...this.datos.values()].filter((m) => !f.departamentoId || m.departamentoId === f.departamentoId);
  }
  async buscarPorId(id: string) { return this.datos.get(id) ?? null; }
  async guardar(m: Municipio) { this.datos.set(m.id, m); }
  async eliminar(id: string) { this.datos.delete(id); }
}

export class ComunidadesEnMemoria extends ComunidadRepositorio {
  readonly datos = new Map<string, Comunidad>();
  async listar(f: { municipioId?: string }) {
    return [...this.datos.values()].filter((c) => !f.municipioId || c.municipioId === f.municipioId);
  }
  async buscarPorId(id: string) { return this.datos.get(id) ?? null; }
  async guardar(c: Comunidad) { this.datos.set(c.id, c); }
  async eliminar(id: string) { this.datos.delete(id); }
}

export class CuerposAguaEnMemoria extends CuerpoAguaRepositorio {
  readonly datos = new Map<string, CuerpoAgua>();
  async buscarPorId(id: string) { return this.datos.get(id) ?? null; }
  async guardar(c: CuerpoAgua) { this.datos.set(c.id, c); }
}

export class MediosEnMemoria extends MedioRepositorio {
  readonly datos = new Map<string, Medio>();
  fallarAlGuardar = false;
  async buscarPorId(id: string) { return this.datos.get(id) ?? null; }
  async guardar(m: Medio) {
    if (this.fallarAlGuardar) throw new Error('fallo de base de datos');
    this.datos.set(m.id, m);
  }
  async eliminar(id: string) { this.datos.delete(id); }
}

export class AlmacenEnMemoria extends AlmacenArchivos {
  readonly guardados: string[] = [];
  readonly eliminados: string[] = [];
  async guardar(a: { rutaTemporal: string; extension: string }) {
    const url = `/media/archivo-${this.guardados.length + 1}${a.extension}`;
    this.guardados.push(url);
    return url;
  }
  async eliminar(url: string) { this.eliminados.push(url); }
}

/** Modelo de lectura armado desde los repos en memoria (con jerarquía ficticia). */
export class ConsultasEnMemoria extends CuerpoAguaConsultas {
  constructor(
    private readonly cuerpos: CuerposAguaEnMemoria,
    private readonly medios: MediosEnMemoria,
  ) {
    super();
  }

  async obtener(id: string): Promise<CuerpoAguaDetalle | null> {
    const c = this.cuerpos.datos.get(id);
    if (!c) return null;
    const medios = [...this.medios.datos.values()].filter((m) => m.cuerpoAguaId === id);
    return {
      id: c.id,
      nombre: c.nombre,
      tipo: c.tipo,
      activo: c.activo,
      latitud: c.ubicacion.latitud,
      longitud: c.ubicacion.longitud,
      imagenPrincipal: medios.find((m) => m.tipo === 'IMAGEN')?.url ?? null,
      comunidad: { id: c.comunidadId, nombre: 'Comunidad' },
      municipio: { id: 'm', nombre: 'Municipio' },
      departamento: { id: 'd', nombre: 'Departamento' },
      descripcion: c.descripcion,
      articulo: c.articulo,
      medios: medios.map((m) => ({ id: m.id, tipo: m.tipo, url: m.url })),
    };
  }

  async listar(f: { incluirInactivos?: boolean }) {
    const todos = await Promise.all([...this.cuerpos.datos.keys()].map((id) => this.obtener(id)));
    return todos.filter((d): d is CuerpoAguaDetalle => !!d && (f.incluirInactivos || d.activo));
  }
}
