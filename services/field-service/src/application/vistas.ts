import { TipoMedio } from '../domain/medio';
import { EstadoMuestreo, Muestreo, Resultado, TipoMuestreo } from '../domain/muestreo';
import {
  CatalogoGeografico,
  CatalogoUsuarios,
  CuerpoAguaRef,
  MedioMuestreoRepositorio,
  Referencia,
  UsuarioRef,
} from '../domain/puertos';
import { puedeEditarOEliminarSalida, SalidaCampo } from '../domain/salida-campo';

export interface TecnicoVista {
  id: string;
  nombre: string;
  activo: boolean;
}

export interface CuerpoAguaVista {
  id: string;
  nombre: string;
  tipo: string;
  comunidad: Referencia;
  municipio: Referencia;
  departamento: Referencia;
}

export interface SalidaVista {
  id: string;
  descripcion: string;
  fechaInicio: string;
  fechaFin: string;
  creadoPor: string;
  createdAt: Date;
  tecnicos: TecnicoVista[];
  cuerposAgua: CuerpoAguaVista[];
  totalMuestreos: number;
  /** true si aún no tiene análisis registrados (se puede editar o eliminar). */
  editable: boolean;
}

export interface MuestreoVista {
  id: string;
  salidaId: string;
  cuerpoAgua: { id: string; nombre: string };
  tecnico: { id: string; nombre: string };
  tipo: TipoMuestreo;
  fecha: Date;
  estado: EstadoMuestreo;
  observaciones: string | null;
  resultado: Resultado;
  publicadoPor: string | null;
  publicadoEn: Date | null;
  medios: { id: string; tipo: TipoMedio; url: string }[];
}

export interface SalidaDetalleVista extends SalidaVista {
  muestreos: MuestreoVista[];
}

const DESCONOCIDO = '(desconocido)';

/**
 * Compone las vistas que ve el cliente: une los datos propios (salidas, muestreos) con los
 * nombres que viven en otros microservicios (técnicos en auth, cuerpos de agua en geo).
 */
export class ArmadorVistas {
  constructor(
    private readonly geo: CatalogoGeografico,
    private readonly usuarios: CatalogoUsuarios,
    private readonly medios: MedioMuestreoRepositorio,
  ) {}

  async salidas(salidas: SalidaCampo[], totales: Map<string, number>): Promise<SalidaVista[]> {
    const { tecnicos, cuerpos } = await this.resolver(
      salidas.flatMap((s) => [...s.tecnicoIds]),
      salidas.flatMap((s) => [...s.cuerpoAguaIds]),
    );
    return salidas.map((s) => this.armarSalida(s, tecnicos, cuerpos, totales.get(s.id) ?? 0));
  }

  async detalle(salida: SalidaCampo, muestreos: Muestreo[]): Promise<SalidaDetalleVista> {
    const { tecnicos, cuerpos } = await this.resolver(
      [...salida.tecnicoIds, ...muestreos.map((m) => m.tecnicoId)],
      [...salida.cuerpoAguaIds, ...muestreos.map((m) => m.cuerpoAguaId)],
    );
    const medios = await this.medios.listarPorMuestreos(muestreos.map((m) => m.id));
    return {
      ...this.armarSalida(salida, tecnicos, cuerpos, muestreos.length),
      muestreos: muestreos.map((m) => this.armarMuestreo(m, tecnicos, cuerpos, medios)),
    };
  }

  /** Varios muestreos a la vez (resuelve técnicos, cuerpos de agua y evidencias en bloque). */
  async muestreos(lista: Muestreo[]): Promise<MuestreoVista[]> {
    if (lista.length === 0) return [];
    const { tecnicos, cuerpos } = await this.resolver(
      lista.map((m) => m.tecnicoId),
      lista.map((m) => m.cuerpoAguaId),
    );
    const medios = await this.medios.listarPorMuestreos(lista.map((m) => m.id));
    return lista.map((m) => this.armarMuestreo(m, tecnicos, cuerpos, medios));
  }

  async muestreo(muestreo: Muestreo): Promise<MuestreoVista> {
    const { tecnicos, cuerpos } = await this.resolver([muestreo.tecnicoId], [muestreo.cuerpoAguaId]);
    const medios = await this.medios.listarPorMuestreos([muestreo.id]);
    return this.armarMuestreo(muestreo, tecnicos, cuerpos, medios);
  }

  private async resolver(tecnicoIds: string[], cuerpoIds: string[]) {
    const [tecnicos, cuerpos] = await Promise.all([
      this.usuarios.porIds([...new Set(tecnicoIds)]),
      this.geo.cuerposAgua({ ids: [...new Set(cuerpoIds)], incluirInactivos: true }),
    ]);
    return {
      tecnicos: new Map(tecnicos.map((t) => [t.id, t])),
      cuerpos: new Map(cuerpos.map((c) => [c.id, c])),
    };
  }

  private armarSalida(
    s: SalidaCampo,
    tecnicos: Map<string, UsuarioRef>,
    cuerpos: Map<string, CuerpoAguaRef>,
    totalMuestreos: number,
  ): SalidaVista {
    return {
      id: s.id,
      descripcion: s.descripcion,
      fechaInicio: s.fechaInicio,
      fechaFin: s.fechaFin,
      creadoPor: s.creadoPor,
      createdAt: s.createdAt,
      tecnicos: s.tecnicoIds.map((id) => ({
        id,
        nombre: tecnicos.get(id)?.nombre ?? DESCONOCIDO,
        activo: tecnicos.get(id)?.activo ?? false,
      })),
      cuerposAgua: s.cuerpoAguaIds.map((id) => {
        const c = cuerpos.get(id);
        const sinDato = { id: '', nombre: DESCONOCIDO };
        return {
          id,
          nombre: c?.nombre ?? DESCONOCIDO,
          tipo: c?.tipo ?? '',
          comunidad: c?.comunidad ?? sinDato,
          municipio: c?.municipio ?? sinDato,
          departamento: c?.departamento ?? sinDato,
        };
      }),
      totalMuestreos,
      editable: puedeEditarOEliminarSalida(totalMuestreos),
    };
  }

  private armarMuestreo(
    m: Muestreo,
    tecnicos: Map<string, UsuarioRef>,
    cuerpos: Map<string, CuerpoAguaRef>,
    medios: { muestreoId: string; id: string; tipo: TipoMedio; url: string }[],
  ): MuestreoVista {
    return {
      id: m.id,
      salidaId: m.salidaId,
      cuerpoAgua: { id: m.cuerpoAguaId, nombre: cuerpos.get(m.cuerpoAguaId)?.nombre ?? DESCONOCIDO },
      tecnico: { id: m.tecnicoId, nombre: tecnicos.get(m.tecnicoId)?.nombre ?? DESCONOCIDO },
      tipo: m.tipo,
      fecha: m.fecha,
      estado: m.estado,
      observaciones: m.observaciones,
      resultado: m.resultado,
      publicadoPor: m.publicadoPor,
      publicadoEn: m.publicadoEn,
      medios: medios
        .filter((x) => x.muestreoId === m.id)
        .map((x) => ({ id: x.id, tipo: x.tipo, url: x.url })),
    };
  }
}
