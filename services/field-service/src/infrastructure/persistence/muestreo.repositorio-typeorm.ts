import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, In } from 'typeorm';
import { MedioMuestreo, TipoMedio } from '../../domain/medio';
import { EstadoMuestreo, Muestreo, Resultado, TipoMuestreo } from '../../domain/muestreo';
import { MedioMuestreoRepositorio, MuestreoRepositorio } from '../../domain/puertos';
import { ClasificacionOxigeno, ClasificacionPh } from '../../domain/parametros';
import { ClasificacionTurbidez } from '../../domain/turbidez';
import {
  AnalisisCaudalOrm,
  AnalisisParametroOrm,
  AnalisisTurbidezOrm,
  MuestreoMedioOrm,
  MuestreoOrm,
} from './orm-entities';

/** Adaptador de salida: un muestreo = una fila en `muestreos` + una fila de detalle según su tipo. */
@Injectable()
export class MuestreoRepositorioTypeOrm extends MuestreoRepositorio {
  constructor(@InjectDataSource() private readonly db: DataSource) {
    super();
  }

  async buscarPorId(id: string) {
    const fila = await this.db.getRepository(MuestreoOrm).findOne({ where: { id } });
    if (!fila) return null;
    return (await this.armar([fila]))[0] ?? null;
  }

  async listarPorSalida(salidaId: string) {
    const filas = await this.db
      .getRepository(MuestreoOrm)
      .find({ where: { salidaId }, order: { fecha: 'ASC' } });
    return this.armar(filas);
  }

  async listarPorEstado(estado: EstadoMuestreo, limite: number) {
    const filas = await this.db
      .getRepository(MuestreoOrm)
      .find({ where: { estado }, order: { fecha: 'DESC' }, take: limite });
    return this.armar(filas);
  }

  async contarPorSalidas(salidaIds: string[]) {
    const totales = new Map<string, number>();
    if (salidaIds.length === 0) return totales;
    const filas: { salidaId: string; total: string }[] = await this.db
      .getRepository(MuestreoOrm)
      .createQueryBuilder('m')
      .select('m.salida_id', 'salidaId')
      .addSelect('COUNT(*)', 'total')
      .where('m.salida_id IN (:...ids)', { ids: salidaIds })
      .groupBy('m.salida_id')
      .getRawMany();
    for (const f of filas) totales.set(f.salidaId, Number(f.total));
    return totales;
  }

  async guardar(m: Muestreo) {
    await this.db.transaction(async (tx) => {
      await tx.getRepository(MuestreoOrm).save({
        id: m.id,
        salidaId: m.salidaId,
        cuerpoAguaId: m.cuerpoAguaId,
        tecnicoId: m.tecnicoId,
        tipo: m.tipo,
        fecha: m.fecha,
        estado: m.estado,
        publicadoPor: m.publicadoPor,
        publicadoEn: m.publicadoEn,
        observaciones: m.observaciones,
      });
      const r = m.resultado;
      if (r.tipo === TipoMuestreo.TURBIDEZ) {
        await tx.getRepository(AnalisisTurbidezOrm).save({
          muestreoId: m.id,
          ntu: r.ntu,
          clasificacion: r.clasificacion,
        });
      } else if (r.tipo === TipoMuestreo.CAUDAL) {
        await tx.getRepository(AnalisisCaudalOrm).save({
          muestreoId: m.id,
          ancho: r.ancho,
          profundidadMedia: r.profundidadMedia,
          velocidad: r.velocidad,
          area: r.area,
          caudal: r.caudal,
        });
      } else {
        await tx.getRepository(AnalisisParametroOrm).save({
          muestreoId: m.id,
          valor: r.valor,
          clasificacion: 'clasificacion' in r ? r.clasificacion : null,
        });
      }
    });
  }

  async eliminar(id: string) {
    await this.db.getRepository(MuestreoOrm).delete({ id }); // detalle y medios caen en cascada
  }

  private async armar(filas: MuestreoOrm[]): Promise<Muestreo[]> {
    if (filas.length === 0) return [];
    const ids = filas.map((f) => f.id);
    const [turbideces, caudales, parametros] = await Promise.all([
      this.db.getRepository(AnalisisTurbidezOrm).find({ where: { muestreoId: In(ids) } }),
      this.db.getRepository(AnalisisCaudalOrm).find({ where: { muestreoId: In(ids) } }),
      this.db.getRepository(AnalisisParametroOrm).find({ where: { muestreoId: In(ids) } }),
    ]);
    const detalleTurbidez = new Map(turbideces.map((t) => [t.muestreoId, t]));
    const detalleCaudal = new Map(caudales.map((c) => [c.muestreoId, c]));
    const detalleParametro = new Map(parametros.map((p) => [p.muestreoId, p]));

    return filas.flatMap((f) => {
      let resultado: Resultado | undefined;
      const t = detalleTurbidez.get(f.id);
      const c = detalleCaudal.get(f.id);
      const p = detalleParametro.get(f.id);
      if (f.tipo === TipoMuestreo.PH && p) {
        resultado = { tipo: TipoMuestreo.PH, valor: p.valor, clasificacion: p.clasificacion as ClasificacionPh };
      } else if (f.tipo === TipoMuestreo.OXIGENO_DISUELTO && p) {
        resultado = {
          tipo: TipoMuestreo.OXIGENO_DISUELTO,
          valor: p.valor,
          clasificacion: p.clasificacion as ClasificacionOxigeno,
        };
      } else if (f.tipo === TipoMuestreo.TEMPERATURA && p) {
        resultado = { tipo: TipoMuestreo.TEMPERATURA, valor: p.valor };
      } else if (f.tipo === TipoMuestreo.TURBIDEZ && t) {
        resultado = {
          tipo: TipoMuestreo.TURBIDEZ,
          ntu: t.ntu,
          clasificacion: t.clasificacion as ClasificacionTurbidez,
        };
      } else if (f.tipo === TipoMuestreo.CAUDAL && c) {
        resultado = {
          tipo: TipoMuestreo.CAUDAL,
          ancho: c.ancho,
          profundidadMedia: c.profundidadMedia,
          velocidad: c.velocidad,
          area: c.area,
          caudal: c.caudal,
        };
      }
      if (!resultado) return []; // fila sin detalle (inconsistente): se ignora
      return [
        Muestreo.reconstruir({
          id: f.id,
          salidaId: f.salidaId,
          cuerpoAguaId: f.cuerpoAguaId,
          tecnicoId: f.tecnicoId,
          fecha: f.fecha,
          estado: f.estado as EstadoMuestreo,
          observaciones: f.observaciones,
          resultado,
          publicadoPor: f.publicadoPor,
          publicadoEn: f.publicadoEn,
        }),
      ];
    });
  }
}

@Injectable()
export class MedioMuestreoRepositorioTypeOrm extends MedioMuestreoRepositorio {
  constructor(@InjectDataSource() private readonly db: DataSource) {
    super();
  }

  async buscarPorId(id: string) {
    const f = await this.db.getRepository(MuestreoMedioOrm).findOne({ where: { id } });
    return f ? MedioMuestreo.reconstruir(f.id, f.muestreoId, f.tipo as TipoMedio, f.url) : null;
  }

  async listarPorMuestreos(muestreoIds: string[]) {
    if (muestreoIds.length === 0) return [];
    const filas = await this.db.getRepository(MuestreoMedioOrm).find({ where: { muestreoId: In(muestreoIds) } });
    return filas.map((f) => MedioMuestreo.reconstruir(f.id, f.muestreoId, f.tipo as TipoMedio, f.url));
  }

  async guardar(m: MedioMuestreo) {
    await this.db
      .getRepository(MuestreoMedioOrm)
      .save({ id: m.id, muestreoId: m.muestreoId, tipo: m.tipo, url: m.url });
  }

  async eliminar(id: string) {
    await this.db.getRepository(MuestreoMedioOrm).delete({ id });
  }
}
