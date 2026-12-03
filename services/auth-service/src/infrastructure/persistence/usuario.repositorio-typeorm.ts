import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, QueryFailedError, Repository } from 'typeorm';
import { ConflictoError } from '../../domain/errores';
import { UsuarioRepositorio } from '../../domain/puertos';
import { Rol } from '../../domain/rol';
import { Usuario } from '../../domain/usuario';
import { UsuarioOrm } from './usuario.orm-entity';

const UNIQUE_VIOLATION = '23505';

/** Adaptador de salida: implementa el puerto UsuarioRepositorio con TypeORM + PostgreSQL. */
@Injectable()
export class UsuarioRepositorioTypeOrm extends UsuarioRepositorio {
  constructor(@InjectRepository(UsuarioOrm) private readonly orm: Repository<UsuarioOrm>) {
    super();
  }

  async buscarPorId(id: string) {
    const fila = await this.orm.findOne({ where: { id } });
    return fila ? aDominio(fila) : null;
  }

  async buscarPorIds(ids: string[]) {
    if (ids.length === 0) return [];
    return (await this.orm.find({ where: { id: In(ids) } })).map(aDominio);
  }

  async buscarPorEmail(email: string) {
    const fila = await this.orm.findOne({ where: { email } });
    return fila ? aDominio(fila) : null;
  }

  async listar(filtros: { rol?: Rol; incluirInactivos?: boolean }) {
    const filas = await this.orm.find({
      where: {
        ...(filtros.rol ? { rol: filtros.rol } : {}),
        ...(filtros.incluirInactivos ? {} : { activo: true }),
      },
      order: { nombre: 'ASC' },
    });
    return filas.map(aDominio);
  }

  async guardar(u: Usuario) {
    try {
      await this.orm.save({
        id: u.id,
        nombre: u.nombre,
        email: u.email,
        passwordHash: u.passwordHash,
        rol: u.rol,
        activo: u.activo,
        createdAt: u.createdAt,
        updatedAt: u.updatedAt,
      });
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string } | undefined)?.code === UNIQUE_VIOLATION
      ) {
        throw new ConflictoError('Ya existe un usuario con ese correo');
      }
      throw error;
    }
  }

  contar() {
    return this.orm.count();
  }

  contarAdminsActivos() {
    return this.orm.count({ where: { rol: Rol.ADMIN, activo: true } });
  }
}

function aDominio(f: UsuarioOrm): Usuario {
  return Usuario.reconstruir({
    id: f.id,
    nombre: f.nombre,
    email: f.email,
    passwordHash: f.passwordHash,
    rol: f.rol as Rol,
    activo: f.activo,
    createdAt: f.createdAt,
    updatedAt: f.updatedAt,
  });
}
