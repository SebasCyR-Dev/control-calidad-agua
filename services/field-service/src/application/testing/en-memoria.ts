/** Adaptadores en memoria de los puertos, solo para tests (no se compilan en el build). */
import { MedioMuestreo } from '../../domain/medio';
import { Muestreo } from '../../domain/muestreo';
import {
  AlmacenArchivos,
  CatalogoGeografico,
  CatalogoUsuarios,
  ConteoCuerpoAgua,
  CuerpoAguaRef,
  EstadoPublicado,
  FiltrosSalidas,
  MedioMuestreoRepositorio,
  MuestreoConsultas,
  MuestreoRepositorio,
  RegistroPublico,
  SalidaCampoRepositorio,
  UsuarioRef,
} from '../../domain/puertos';
import { SalidaCampo } from '../../domain/salida-campo';
import { ArmadorVistas } from '../vistas';

export class SalidasEnMemoria extends SalidaCampoRepositorio {
  readonly datos = new Map<string, SalidaCampo>();
  filtrosRecibidos?: FiltrosSalidas;

  async buscarPorId(id: string) { return this.datos.get(id) ?? null; }
  async buscarPorIds(ids: string[]) {
    return ids.map((id) => this.datos.get(id)).filter((s): s is SalidaCampo => !!s);
  }
  async listar(f: FiltrosSalidas) {
    this.filtrosRecibidos = f;
    if (f.cuerpoAguaIds && f.cuerpoAguaIds.length === 0) return [];
    return [...this.datos.values()].filter(
      (s) =>
        (!f.tecnicoId || s.tecnicoEstaAsignado(f.tecnicoId)) &&
        (!f.cuerpoAguaIds || f.cuerpoAguaIds.some((c) => s.incluyeCuerpoAgua(c))),
    );
  }
  async guardar(s: SalidaCampo) { this.datos.set(s.id, s); }
  async eliminar(id: string) { this.datos.delete(id); }
}

export class MuestreosEnMemoria extends MuestreoRepositorio {
  readonly datos = new Map<string, Muestreo>();
  async buscarPorId(id: string) { return this.datos.get(id) ?? null; }
  async listarPorSalida(salidaId: string) {
    return [...this.datos.values()].filter((m) => m.salidaId === salidaId);
  }
  async listarPorEstado(estado: string, limite: number) {
    return [...this.datos.values()]
      .filter((m) => m.estado === estado)
      .sort((a, b) => b.fecha.getTime() - a.fecha.getTime())
      .slice(0, limite);
  }
  async contarPorSalidas(ids: string[]) {
    const r = new Map<string, number>();
    for (const m of this.datos.values()) if (ids.includes(m.salidaId)) r.set(m.salidaId, (r.get(m.salidaId) ?? 0) + 1);
    return r;
  }
  async guardar(m: Muestreo) { this.datos.set(m.id, m); }
  async eliminar(id: string) { this.datos.delete(id); }
}

export class MediosEnMemoria extends MedioMuestreoRepositorio {
  readonly datos = new Map<string, MedioMuestreo>();
  fallarAlGuardar = false;
  async buscarPorId(id: string) { return this.datos.get(id) ?? null; }
  async listarPorMuestreos(ids: string[]) {
    return [...this.datos.values()].filter((m) => ids.includes(m.muestreoId));
  }
  async guardar(m: MedioMuestreo) {
    if (this.fallarAlGuardar) throw new Error('fallo de base de datos');
    this.datos.set(m.id, m);
  }
  async eliminar(id: string) { this.datos.delete(id); }
}

export class AlmacenEnMemoria extends AlmacenArchivos {
  readonly guardados: string[] = [];
  readonly eliminados: string[] = [];
  async guardar(a: { rutaTemporal: string; extension: string }) {
    const url = `/evidencias/archivo-${this.guardados.length + 1}${a.extension}`;
    this.guardados.push(url);
    return url;
  }
  async eliminar(url: string) { this.eliminados.push(url); }
}

/** Catálogo geográfico con datos de prueba. Por defecto solo devuelve cuerpos activos, como el real. */
export class GeoEnMemoria extends CatalogoGeografico {
  constructor(readonly cuerpos: CuerpoAguaRef[] = []) { super(); }
  caido = false;

  async cuerposAgua(f: { ids?: string[]; departamentoId?: string; incluirInactivos?: boolean }) {
    if (this.caido) throw new Error('geo caído');
    return this.cuerpos.filter(
      (c) =>
        (f.incluirInactivos || c.activo) &&
        (!f.ids || f.ids.includes(c.id)) &&
        (!f.departamentoId || c.departamento.id === f.departamentoId),
    );
  }
}

export class UsuariosFalsos extends CatalogoUsuarios {
  constructor(readonly usuarios: UsuarioRef[] = []) { super(); }
  async porIds(ids: string[]) { return this.usuarios.filter((u) => ids.includes(u.id)); }
}

export class ConsultasFalsas extends MuestreoConsultas {
  ultimas: EstadoPublicado[] = [];
  historial: RegistroPublico[] = [];
  conteos: ConteoCuerpoAgua[] = [];
  async ultimasTurbidezPublicadas(ids: string[]) { return this.ultimas.filter((u) => ids.includes(u.cuerpoAguaId)); }
  async historialPublico() { return this.historial; }
  async conteosPorCuerpoAgua() { return this.conteos; }
}

export function cuerpoRef(id: string, nombre: string, extra: Partial<CuerpoAguaRef> = {}): CuerpoAguaRef {
  return {
    id,
    nombre,
    tipo: 'RIO',
    activo: true,
    comunidad: { id: 'com-1', nombre: 'Villa Nueva' },
    municipio: { id: 'mun-1', nombre: 'Cotoca' },
    departamento: { id: 'dep-1', nombre: 'Santa Cruz' },
    ...extra,
  };
}

/** Entorno completo para probar casos de uso. */
export function crearEntorno() {
  const salidas = new SalidasEnMemoria();
  const muestreos = new MuestreosEnMemoria();
  const medios = new MediosEnMemoria();
  const almacen = new AlmacenEnMemoria();
  const geo = new GeoEnMemoria([cuerpoRef('c1', 'Río Piraí'), cuerpoRef('c2', 'Laguna Azul')]);
  const usuarios = new UsuariosFalsos([
    { id: 't1', nombre: 'Tec Uno', rol: 'TECNICO', activo: true },
    { id: 't2', nombre: 'Tec Dos', rol: 'TECNICO', activo: true },
    { id: 'a1', nombre: 'Admin', rol: 'ADMIN', activo: true },
    { id: 't-baja', nombre: 'Tec Baja', rol: 'TECNICO', activo: false },
  ]);
  const vistas = new ArmadorVistas(geo, usuarios, medios);
  return { salidas, muestreos, medios, almacen, geo, usuarios, vistas };
}
