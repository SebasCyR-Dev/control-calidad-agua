import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, In } from 'typeorm';
import { ConflictoError } from '../../domain/errores';
import { FiltrosSalidas, SalidaCampoRepositorio } from '../../domain/puertos';
import { SalidaCampo } from '../../domain/salida-campo';
import { SalidaCampoOrm, SalidaCuerpoAguaOrm, SalidaTecnicoOrm } from './orm-entities';

const FOREIGN_KEY_VIOLATION = '23503';

/** Adaptador de salida: guarda la salida con sus técnicos y cuerpos de agua en una transacción. */
@Injectable()
export class SalidaCampoRepositorioTypeOrm extends SalidaCampoRepositorio {
  constructor(@InjectDataSource() private readonly db: DataSource) {
    super();
  }

  async buscarPorId(id: string) {
    const fila = await this.db.getRepository(SalidaCampoOrm).findOne({ where: { id } });
    if (!fila) return null;
    const [salida] = await this.armar([fila]);
    return salida;
  }

  async buscarPorIds(ids: string[]) {
    if (ids.length === 0) return [];
    return this.armar(await this.db.getRepository(SalidaCampoOrm).find({ where: { id: In(ids) } }));
  }

  async listar(filtros: FiltrosSalidas) {
    if (filtros.cuerpoAguaIds && filtros.cuerpoAguaIds.length === 0) return [];

    const qb = this.db.getRepository(SalidaCampoOrm).createQueryBuilder('s');
    if (filtros.tecnicoId) {
      qb.andWhere(
        'EXISTS (SELECT 1 FROM field.salida_tecnicos st WHERE st.salida_id = s.id AND st.tecnico_id = :tecnicoId)',
        { tecnicoId: filtros.tecnicoId },
      );
    }
    if (filtros.cuerpoAguaIds) {
      qb.andWhere(
        'EXISTS (SELECT 1 FROM field.salida_cuerpos_agua sc WHERE sc.salida_id = s.id AND sc.cuerpo_agua_id IN (:...cuerpoIds))',
        { cuerpoIds: filtros.cuerpoAguaIds },
      );
    }
    if (filtros.desde) qb.andWhere('s.fecha_fin >= :desde', { desde: filtros.desde });
    if (filtros.hasta) qb.andWhere('s.fecha_inicio <= :hasta', { hasta: filtros.hasta });
    qb.orderBy('s.fecha_inicio', 'DESC').addOrderBy('s.created_at', 'DESC');

    return this.armar(await qb.getMany());
  }

  async guardar(salida: SalidaCampo) {
    await this.db.transaction(async (tx) => {
      await tx.getRepository(SalidaCampoOrm).save({
        id: salida.id,
        descripcion: salida.descripcion,
        fechaInicio: salida.fechaInicio,
        fechaFin: salida.fechaFin,
        creadoPor: salida.creadoPor,
        createdAt: salida.createdAt,
      });
      // Las asignaciones se reemplazan completas
      await tx.getRepository(SalidaTecnicoOrm).delete({ salidaId: salida.id });
      await tx.getRepository(SalidaCuerpoAguaOrm).delete({ salidaId: salida.id });
      await tx
        .getRepository(SalidaTecnicoOrm)
        .insert(salida.tecnicoIds.map((tecnicoId) => ({ salidaId: salida.id, tecnicoId })));
      await tx
        .getRepository(SalidaCuerpoAguaOrm)
        .insert(salida.cuerpoAguaIds.map((cuerpoAguaId) => ({ salidaId: salida.id, cuerpoAguaId })));
    });
  }

  async eliminar(id: string) {
    try {
      await this.db.getRepository(SalidaCampoOrm).delete({ id }); // técnicos y cuerpos caen en cascada
    } catch (error) {
      if ((error as { driverError?: { code?: string } }).driverError?.code === FOREIGN_KEY_VIOLATION) {
        throw new ConflictoError('La salida tiene análisis registrados: no se puede eliminar');
      }
      throw error;
    }
  }

  /** Carga técnicos y cuerpos de agua de varias salidas con solo dos consultas. */
  private async armar(filas: SalidaCampoOrm[]): Promise<SalidaCampo[]> {
    if (filas.length === 0) return [];
    const ids = filas.map((f) => f.id);
    const [tecnicos, cuerpos] = await Promise.all([
      this.db.getRepository(SalidaTecnicoOrm).find({ where: { salidaId: In(ids) } }),
      this.db.getRepository(SalidaCuerpoAguaOrm).find({ where: { salidaId: In(ids) } }),
    ]);
    return filas.map((f) =>
      SalidaCampo.reconstruir({
        id: f.id,
        descripcion: f.descripcion,
        fechaInicio: f.fechaInicio,
        fechaFin: f.fechaFin,
        tecnicoIds: tecnicos.filter((t) => t.salidaId === f.id).map((t) => t.tecnicoId),
        cuerpoAguaIds: cuerpos.filter((c) => c.salidaId === f.id).map((c) => c.cuerpoAguaId),
        creadoPor: f.creadoPor,
        createdAt: f.createdAt,
      }),
    );
  }
}
