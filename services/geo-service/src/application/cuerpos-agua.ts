import { Coordenadas } from '../domain/coordenadas';
import { CuerpoAgua, TipoCuerpoAgua } from '../domain/cuerpo-agua';
import { NoEncontradoError } from '../domain/errores';
import {
  ComunidadRepositorio,
  CuerpoAguaConsultas,
  CuerpoAguaDetalle,
  CuerpoAguaRepositorio,
  CuerpoAguaResumen,
  FiltrosCuerposAgua,
} from '../domain/puertos';

export class ListarCuerposAgua {
  constructor(private readonly consultas: CuerpoAguaConsultas) {}
  ejecutar(filtros: FiltrosCuerposAgua = {}): Promise<CuerpoAguaResumen[]> {
    return this.consultas.listar(filtros);
  }
}

export class ObtenerCuerpoAgua {
  constructor(private readonly consultas: CuerpoAguaConsultas) {}
  async ejecutar(id: string): Promise<CuerpoAguaDetalle> {
    const detalle = await this.consultas.obtener(id);
    if (!detalle) throw new NoEncontradoError('Cuerpo de agua no encontrado');
    return detalle;
  }
}

export interface DatosCrearCuerpoAgua {
  comunidadId: string;
  nombre: string;
  tipo: TipoCuerpoAgua;
  descripcion?: string | null;
  articulo?: string | null;
  latitud: number;
  longitud: number;
}

export class CrearCuerpoAgua {
  constructor(
    private readonly cuerpos: CuerpoAguaRepositorio,
    private readonly comunidades: ComunidadRepositorio,
    private readonly consultas: CuerpoAguaConsultas,
  ) {}

  async ejecutar(datos: DatosCrearCuerpoAgua): Promise<CuerpoAguaDetalle> {
    if (!(await this.comunidades.buscarPorId(datos.comunidadId))) {
      throw new NoEncontradoError('Comunidad no encontrada');
    }
    const cuerpo = CuerpoAgua.crear({
      comunidadId: datos.comunidadId,
      nombre: datos.nombre,
      tipo: datos.tipo,
      descripcion: datos.descripcion,
      articulo: datos.articulo,
      ubicacion: Coordenadas.crear(datos.latitud, datos.longitud),
    });
    await this.cuerpos.guardar(cuerpo);
    return new ObtenerCuerpoAgua(this.consultas).ejecutar(cuerpo.id);
  }
}

export interface CambiosCuerpoAguaInput {
  comunidadId?: string;
  nombre?: string;
  tipo?: TipoCuerpoAgua;
  descripcion?: string | null;
  articulo?: string | null;
  latitud?: number;
  longitud?: number;
  /** true = reactivar, false = dar de baja */
  activo?: boolean;
}

export class EditarCuerpoAgua {
  constructor(
    private readonly cuerpos: CuerpoAguaRepositorio,
    private readonly comunidades: ComunidadRepositorio,
    private readonly consultas: CuerpoAguaConsultas,
  ) {}

  async ejecutar(id: string, cambios: CambiosCuerpoAguaInput): Promise<CuerpoAguaDetalle> {
    const actual = await this.cuerpos.buscarPorId(id);
    if (!actual) throw new NoEncontradoError('Cuerpo de agua no encontrado');

    if (cambios.comunidadId !== undefined && !(await this.comunidades.buscarPorId(cambios.comunidadId))) {
      throw new NoEncontradoError('Comunidad no encontrada');
    }

    // La ubicación se puede cambiar enviando latitud y/o longitud; la que falte se conserva.
    const ubicacion =
      cambios.latitud !== undefined || cambios.longitud !== undefined
        ? Coordenadas.crear(
            cambios.latitud ?? actual.ubicacion.latitud,
            cambios.longitud ?? actual.ubicacion.longitud,
          )
        : undefined;

    let nuevo = actual.editar({
      comunidadId: cambios.comunidadId,
      nombre: cambios.nombre,
      tipo: cambios.tipo,
      descripcion: cambios.descripcion,
      articulo: cambios.articulo,
      ubicacion,
    });
    if (cambios.activo === false) nuevo = nuevo.darDeBaja();
    if (cambios.activo === true) nuevo = nuevo.reactivar();

    await this.cuerpos.guardar(nuevo);
    return new ObtenerCuerpoAgua(this.consultas).ejecutar(id);
  }
}

/** Baja lógica: el historial de muestreos sigue referenciando al cuerpo de agua. */
export class DarDeBajaCuerpoAgua {
  constructor(private readonly cuerpos: CuerpoAguaRepositorio) {}
  async ejecutar(id: string): Promise<void> {
    const actual = await this.cuerpos.buscarPorId(id);
    if (!actual) throw new NoEncontradoError('Cuerpo de agua no encontrado');
    if (actual.activo) await this.cuerpos.guardar(actual.darDeBaja());
  }
}
