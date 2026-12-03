import { ValidacionError } from '../domain/errores';
import {
  CatalogoGeografico,
  MuestreoConsultas,
  RegistroPublico,
  Referencia,
} from '../domain/puertos';
import { validarFechaIso } from '../domain/salida-campo';
import { EstadoCuerpoAgua, estadoDeCuerpoAgua } from '../domain/turbidez';

const MAX_IDS = 200;

export interface EstadoCuerpoAguaPublico {
  cuerpoAguaId: string;
  /** Clasificación de su último muestreo de turbidez publicado, o SIN_DATOS. */
  estado: EstadoCuerpoAgua;
  ntu: number | null;
  fecha: Date | null;
}

/** Estado público de varios cuerpos de agua a la vez (lo consume el gateway para la página pública). */
export class ObtenerEstadosPublicos {
  constructor(private readonly consultas: MuestreoConsultas) {}

  async ejecutar(cuerpoAguaIds: string[]): Promise<EstadoCuerpoAguaPublico[]> {
    const ids = [...new Set(cuerpoAguaIds)];
    if (ids.length > MAX_IDS) throw new ValidacionError(`Máximo ${MAX_IDS} cuerpos de agua por consulta`);

    const publicados = new Map((await this.consultas.ultimasTurbidezPublicadas(ids)).map((e) => [e.cuerpoAguaId, e]));
    return ids.map((id) => {
      const ultimo = publicados.get(id);
      return {
        cuerpoAguaId: id,
        estado: estadoDeCuerpoAgua(ultimo?.ntu),
        ntu: ultimo?.ntu ?? null,
        fecha: ultimo?.fecha ?? null,
      };
    });
  }
}

/** Historial de registros técnicos publicados de un cuerpo de agua (sin datos del técnico). */
export class ObtenerHistorialPublico {
  constructor(private readonly consultas: MuestreoConsultas) {}
  ejecutar(cuerpoAguaId: string): Promise<RegistroPublico[]> {
    return this.consultas.historialPublico(cuerpoAguaId);
  }
}

export interface FilaReporteComunidad {
  comunidad: Referencia;
  municipio: Referencia;
  departamento: Referencia;
  totalMuestreos: number;
  turbidez: number;
  caudal: number;
  /** pH, oxígeno disuelto y temperatura. */
  otros: number;
  publicados: number;
  borradores: number;
  cuerposAgua: { id: string; nombre: string; totalMuestreos: number }[];
}

export interface ReporteComunidades {
  desde: string | null;
  hasta: string | null;
  comunidades: FilaReporteComunidad[];
  totalMuestreos: number;
}

/** Reporte de análisis realizados, agrupados por comunidad (con filtro opcional por fechas). */
export class GenerarReporteComunidades {
  constructor(
    private readonly consultas: MuestreoConsultas,
    private readonly geo: CatalogoGeografico,
  ) {}

  async ejecutar(filtros: { desde?: string; hasta?: string } = {}): Promise<ReporteComunidades> {
    if (filtros.desde) validarFechaIso(filtros.desde, 'La fecha "desde"');
    if (filtros.hasta) validarFechaIso(filtros.hasta, 'La fecha "hasta"');
    if (filtros.desde && filtros.hasta && filtros.hasta < filtros.desde) {
      throw new ValidacionError('"hasta" no puede ser anterior a "desde"');
    }

    const conteos = await this.consultas.conteosPorCuerpoAgua(filtros);
    const cuerpos = new Map(
      (await this.geo.cuerposAgua({ ids: conteos.map((c) => c.cuerpoAguaId), incluirInactivos: true })).map(
        (c) => [c.id, c],
      ),
    );

    const filas = new Map<string, FilaReporteComunidad>();
    for (const conteo of conteos) {
      const cuerpo = cuerpos.get(conteo.cuerpoAguaId);
      const clave = cuerpo?.comunidad.id ?? 'sin-comunidad';
      const sinDato = { id: '', nombre: '(sin comunidad)' };
      const fila =
        filas.get(clave) ??
        {
          comunidad: cuerpo?.comunidad ?? sinDato,
          municipio: cuerpo?.municipio ?? sinDato,
          departamento: cuerpo?.departamento ?? sinDato,
          totalMuestreos: 0,
          turbidez: 0,
          caudal: 0,
          otros: 0,
          publicados: 0,
          borradores: 0,
          cuerposAgua: [],
        };
      fila.turbidez += conteo.turbidez;
      fila.caudal += conteo.caudal;
      fila.otros += conteo.otros;
      fila.publicados += conteo.publicados;
      fila.borradores += conteo.borradores;
      const total = conteo.turbidez + conteo.caudal + conteo.otros;
      fila.totalMuestreos += total;
      fila.cuerposAgua.push({
        id: conteo.cuerpoAguaId,
        nombre: cuerpo?.nombre ?? '(desconocido)',
        totalMuestreos: total,
      });
      filas.set(clave, fila);
    }

    const comunidades = [...filas.values()].sort(
      (a, b) =>
        a.departamento.nombre.localeCompare(b.departamento.nombre) ||
        a.municipio.nombre.localeCompare(b.municipio.nombre) ||
        a.comunidad.nombre.localeCompare(b.comunidad.nombre),
    );
    return {
      desde: filtros.desde ?? null,
      hasta: filtros.hasta ?? null,
      comunidades,
      totalMuestreos: comunidades.reduce((suma, c) => suma + c.totalMuestreos, 0),
    };
  }
}
