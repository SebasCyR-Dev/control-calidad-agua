import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Resultado, TipoMuestreo } from '../../domain/muestreo';
import { ClasificacionOxigeno, ClasificacionPh } from '../../domain/parametros';
import {
  ConteoCuerpoAgua,
  EstadoPublicado,
  MuestreoConsultas,
  RegistroPublico,
} from '../../domain/puertos';
import { ClasificacionTurbidez } from '../../domain/turbidez';

const LIMITE_HISTORIAL = 200;

/** Arma el resultado público de una fila del historial según el tipo de muestreo. */
function resultadoDeFila(f: Record<string, unknown>): Resultado {
  switch (f.tipo) {
    case TipoMuestreo.TURBIDEZ:
      return { tipo: TipoMuestreo.TURBIDEZ, ntu: f.ntu as number, clasificacion: f.clasificacion as ClasificacionTurbidez };
    case TipoMuestreo.CAUDAL:
      return {
        tipo: TipoMuestreo.CAUDAL,
        ancho: f.ancho as number,
        profundidadMedia: f.profundidadMedia as number,
        velocidad: f.velocidad as number,
        area: f.area as number,
        caudal: f.caudal as number,
      };
    case TipoMuestreo.PH:
      return { tipo: TipoMuestreo.PH, valor: f.valor as number, clasificacion: f.clasificacionParametro as ClasificacionPh };
    case TipoMuestreo.OXIGENO_DISUELTO:
      return {
        tipo: TipoMuestreo.OXIGENO_DISUELTO,
        valor: f.valor as number,
        clasificacion: f.clasificacionParametro as ClasificacionOxigeno,
      };
    default:
      return { tipo: TipoMuestreo.TEMPERATURA, valor: f.valor as number };
  }
}

/** Adaptador de lectura: consultas SQL de solo lectura para la página pública y los reportes. */
@Injectable()
export class MuestreoConsultasTypeOrm extends MuestreoConsultas {
  constructor(@InjectDataSource() private readonly db: DataSource) {
    super();
  }

  async ultimasTurbidezPublicadas(cuerpoAguaIds: string[]): Promise<EstadoPublicado[]> {
    if (cuerpoAguaIds.length === 0) return [];
    const filas: { cuerpoAguaId: string; ntu: number; fecha: Date }[] = await this.db.query(
      `SELECT DISTINCT ON (m.cuerpo_agua_id)
              m.cuerpo_agua_id AS "cuerpoAguaId", t.ntu::float8 AS ntu, m.fecha
         FROM field.muestreos m
         JOIN field.analisis_turbidez t ON t.muestreo_id = m.id
        WHERE m.estado = 'PUBLICADO' AND m.tipo = 'TURBIDEZ'
          AND m.cuerpo_agua_id = ANY($1::uuid[])
        ORDER BY m.cuerpo_agua_id, m.fecha DESC`,
      [cuerpoAguaIds],
    );
    return filas;
  }

  async historialPublico(cuerpoAguaId: string): Promise<RegistroPublico[]> {
    const filas: Record<string, unknown>[] = await this.db.query(
      `SELECT m.id, m.tipo, m.fecha,
              t.ntu::float8 AS ntu, t.clasificacion,
              c.ancho::float8 AS ancho, c.profundidad_media::float8 AS "profundidadMedia",
              c.velocidad::float8 AS velocidad, c.area::float8 AS area, c.caudal::float8 AS caudal,
              p.valor::float8 AS valor, p.clasificacion AS "clasificacionParametro"
         FROM field.muestreos m
         LEFT JOIN field.analisis_turbidez t ON t.muestreo_id = m.id
         LEFT JOIN field.analisis_caudal c ON c.muestreo_id = m.id
         LEFT JOIN field.analisis_parametro p ON p.muestreo_id = m.id
        WHERE m.cuerpo_agua_id = $1 AND m.estado = 'PUBLICADO'
        ORDER BY m.fecha DESC
        LIMIT ${LIMITE_HISTORIAL}`,
      [cuerpoAguaId],
    );
    return filas.map((f) => ({
      id: f.id as string,
      tipo: f.tipo as TipoMuestreo,
      fecha: f.fecha as Date,
      resultado: resultadoDeFila(f),
    }));
  }

  async conteosPorCuerpoAgua(filtros: { desde?: string; hasta?: string }): Promise<ConteoCuerpoAgua[]> {
    return this.db.query(
      `SELECT cuerpo_agua_id AS "cuerpoAguaId",
              (count(*) FILTER (WHERE tipo = 'TURBIDEZ'))::int AS turbidez,
              (count(*) FILTER (WHERE tipo = 'CAUDAL'))::int AS caudal,
              (count(*) FILTER (WHERE tipo NOT IN ('TURBIDEZ', 'CAUDAL')))::int AS otros,
              (count(*) FILTER (WHERE estado = 'PUBLICADO'))::int AS publicados,
              (count(*) FILTER (WHERE estado = 'BORRADOR'))::int AS borradores
         FROM field.muestreos
        WHERE ($1::date IS NULL OR fecha >= $1::date)
          AND ($2::date IS NULL OR fecha < $2::date + 1)
        GROUP BY cuerpo_agua_id`,
      [filtros.desde ?? null, filtros.hasta ?? null],
    );
  }
}
