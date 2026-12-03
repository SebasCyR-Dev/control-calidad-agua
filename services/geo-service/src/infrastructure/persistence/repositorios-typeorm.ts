import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Coordenadas } from '../../domain/coordenadas';
import { CuerpoAgua, TipoCuerpoAgua } from '../../domain/cuerpo-agua';
import { Comunidad, Departamento, Municipio } from '../../domain/localidades';
import { Medio, TipoMedio } from '../../domain/medio';
import {
  ComunidadRepositorio,
  CuerpoAguaRepositorio,
  DepartamentoRepositorio,
  MedioRepositorio,
  MunicipioRepositorio,
} from '../../domain/puertos';
import { traducirErrorDb } from './errores-db';
import {
  ComunidadOrm,
  CuerpoAguaOrm,
  DepartamentoOrm,
  MedioOrm,
  MunicipioOrm,
} from './orm-entities';

// Adaptadores de salida: implementan los puertos del dominio con TypeORM + PostgreSQL.
// Cada uno traduce entre el modelo de persistencia (ORM) y el modelo de dominio.

@Injectable()
export class DepartamentoRepositorioTypeOrm extends DepartamentoRepositorio {
  constructor(@InjectRepository(DepartamentoOrm) private readonly orm: Repository<DepartamentoOrm>) {
    super();
  }

  async listar() {
    const filas = await this.orm.find({ order: { nombre: 'ASC' } });
    return filas.map((f) => Departamento.reconstruir(f.id, f.nombre));
  }

  async buscarPorId(id: string) {
    const f = await this.orm.findOne({ where: { id } });
    return f ? Departamento.reconstruir(f.id, f.nombre) : null;
  }

  async guardar(d: Departamento) {
    try {
      await this.orm.save({ id: d.id, nombre: d.nombre });
    } catch (e) {
      traducirErrorDb(e, { duplicado: 'Ya existe un departamento con ese nombre' });
    }
  }

  async eliminar(id: string) {
    try {
      await this.orm.delete({ id });
    } catch (e) {
      traducirErrorDb(e, { enUso: 'No se puede eliminar: el departamento tiene municipios' });
    }
  }

  contar() {
    return this.orm.count();
  }
}

@Injectable()
export class MunicipioRepositorioTypeOrm extends MunicipioRepositorio {
  constructor(@InjectRepository(MunicipioOrm) private readonly orm: Repository<MunicipioOrm>) {
    super();
  }

  async listar(filtros: { departamentoId?: string }) {
    const filas = await this.orm.find({
      where: filtros.departamentoId ? { departamentoId: filtros.departamentoId } : {},
      order: { nombre: 'ASC' },
    });
    return filas.map((f) => Municipio.reconstruir(f.id, f.departamentoId, f.nombre));
  }

  async buscarPorId(id: string) {
    const f = await this.orm.findOne({ where: { id } });
    return f ? Municipio.reconstruir(f.id, f.departamentoId, f.nombre) : null;
  }

  async guardar(m: Municipio) {
    try {
      await this.orm.save({ id: m.id, departamentoId: m.departamentoId, nombre: m.nombre });
    } catch (e) {
      traducirErrorDb(e, { duplicado: 'Ya existe ese municipio en el departamento' });
    }
  }

  async eliminar(id: string) {
    try {
      await this.orm.delete({ id });
    } catch (e) {
      traducirErrorDb(e, { enUso: 'No se puede eliminar: el municipio tiene comunidades' });
    }
  }
}

@Injectable()
export class ComunidadRepositorioTypeOrm extends ComunidadRepositorio {
  constructor(@InjectRepository(ComunidadOrm) private readonly orm: Repository<ComunidadOrm>) {
    super();
  }

  async listar(filtros: { municipioId?: string; departamentoId?: string }) {
    const filas = await this.orm.find({
      where: {
        ...(filtros.municipioId ? { municipioId: filtros.municipioId } : {}),
        ...(filtros.departamentoId
          ? { municipio: { departamentoId: filtros.departamentoId } }
          : {}),
      },
      order: { nombre: 'ASC' },
    });
    return filas.map((f) => Comunidad.reconstruir(f.id, f.municipioId, f.nombre));
  }

  async buscarPorId(id: string) {
    const f = await this.orm.findOne({ where: { id } });
    return f ? Comunidad.reconstruir(f.id, f.municipioId, f.nombre) : null;
  }

  async guardar(c: Comunidad) {
    try {
      await this.orm.save({ id: c.id, municipioId: c.municipioId, nombre: c.nombre });
    } catch (e) {
      traducirErrorDb(e, { duplicado: 'Ya existe esa comunidad en el municipio' });
    }
  }

  async eliminar(id: string) {
    try {
      await this.orm.delete({ id });
    } catch (e) {
      traducirErrorDb(e, { enUso: 'No se puede eliminar: la comunidad tiene cuerpos de agua' });
    }
  }
}

@Injectable()
export class CuerpoAguaRepositorioTypeOrm extends CuerpoAguaRepositorio {
  constructor(@InjectRepository(CuerpoAguaOrm) private readonly orm: Repository<CuerpoAguaOrm>) {
    super();
  }

  async buscarPorId(id: string) {
    const f = await this.orm.findOne({ where: { id } });
    if (!f) return null;
    const [longitud, latitud] = f.ubicacion.coordinates;
    return CuerpoAgua.reconstruir({
      id: f.id,
      comunidadId: f.comunidadId,
      nombre: f.nombre,
      tipo: f.tipo as TipoCuerpoAgua,
      descripcion: f.descripcion,
      articulo: f.articulo,
      ubicacion: Coordenadas.crear(latitud, longitud),
      activo: f.activo,
    });
  }

  async guardar(c: CuerpoAgua) {
    await this.orm.save({
      id: c.id,
      comunidadId: c.comunidadId,
      nombre: c.nombre,
      tipo: c.tipo,
      descripcion: c.descripcion,
      articulo: c.articulo,
      ubicacion: { type: 'Point', coordinates: [c.ubicacion.longitud, c.ubicacion.latitud] },
      activo: c.activo,
    });
  }
}

@Injectable()
export class MedioRepositorioTypeOrm extends MedioRepositorio {
  constructor(@InjectRepository(MedioOrm) private readonly orm: Repository<MedioOrm>) {
    super();
  }

  async buscarPorId(id: string) {
    const f = await this.orm.findOne({ where: { id } });
    return f ? Medio.reconstruir(f.id, f.cuerpoAguaId, f.tipo as TipoMedio, f.url) : null;
  }

  async guardar(m: Medio) {
    await this.orm.save({ id: m.id, cuerpoAguaId: m.cuerpoAguaId, tipo: m.tipo, url: m.url });
  }

  async eliminar(id: string) {
    await this.orm.delete({ id });
  }
}
