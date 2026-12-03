import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, In, Repository } from 'typeorm';
import { TipoCuerpoAgua } from '../../domain/cuerpo-agua';
import { TipoMedio } from '../../domain/medio';
import {
  CuerpoAguaConsultas,
  CuerpoAguaDetalle,
  CuerpoAguaResumen,
  FiltrosCuerposAgua,
} from '../../domain/puertos';
import { ComunidadOrm, CuerpoAguaOrm } from './orm-entities';

const RELACIONES = { comunidad: { municipio: { departamento: true } }, medios: true } as const;

/** Adaptador de lectura: arma los modelos de consulta (con jerarquía y galería) en una sola consulta. */
@Injectable()
export class CuerpoAguaConsultasTypeOrm extends CuerpoAguaConsultas {
  constructor(@InjectRepository(CuerpoAguaOrm) private readonly orm: Repository<CuerpoAguaOrm>) {
    super();
  }

  async listar(filtros: FiltrosCuerposAgua): Promise<CuerpoAguaResumen[]> {
    const where: FindOptionsWhere<CuerpoAguaOrm> = {};
    if (!filtros.incluirInactivos) where.activo = true;
    if (filtros.tipo) where.tipo = filtros.tipo;
    if (filtros.comunidadId) where.comunidadId = filtros.comunidadId;
    if (filtros.ids) where.id = In(filtros.ids);

    const comunidad: FindOptionsWhere<ComunidadOrm> = {};
    if (filtros.municipioId) comunidad.municipioId = filtros.municipioId;
    if (filtros.departamentoId) comunidad.municipio = { departamentoId: filtros.departamentoId };
    if (Object.keys(comunidad).length > 0) where.comunidad = comunidad;

    const filas = await this.orm.find({
      where,
      relations: RELACIONES,
      order: { nombre: 'ASC', medios: { createdAt: 'ASC' } },
    });
    return filas.map(aResumen);
  }

  async obtener(id: string): Promise<CuerpoAguaDetalle | null> {
    const fila = await this.orm.findOne({
      where: { id },
      relations: RELACIONES,
      order: { medios: { createdAt: 'ASC' } },
    });
    return fila ? aDetalle(fila) : null;
  }
}

function aResumen(f: CuerpoAguaOrm): CuerpoAguaResumen {
  const [longitud, latitud] = f.ubicacion.coordinates;
  const primeraImagen = f.medios.find((m) => m.tipo === TipoMedio.IMAGEN);
  return {
    id: f.id,
    nombre: f.nombre,
    tipo: f.tipo as TipoCuerpoAgua,
    activo: f.activo,
    latitud,
    longitud,
    imagenPrincipal: primeraImagen?.url ?? null,
    comunidad: { id: f.comunidad.id, nombre: f.comunidad.nombre },
    municipio: { id: f.comunidad.municipio.id, nombre: f.comunidad.municipio.nombre },
    departamento: {
      id: f.comunidad.municipio.departamento.id,
      nombre: f.comunidad.municipio.departamento.nombre,
    },
  };
}

function aDetalle(f: CuerpoAguaOrm): CuerpoAguaDetalle {
  return {
    ...aResumen(f),
    descripcion: f.descripcion,
    articulo: f.articulo,
    medios: f.medios.map((m) => ({ id: m.id, tipo: m.tipo as TipoMedio, url: m.url })),
  };
}
