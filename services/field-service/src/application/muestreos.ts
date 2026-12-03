import { ConflictoError, NoAutorizadoError, NoEncontradoError, ValidacionError } from '../domain/errores';
import { clasificarMedio, MedioMuestreo } from '../domain/medio';
import { EstadoMuestreo, Muestreo, TipoMuestreo } from '../domain/muestreo';
import {
  AlmacenArchivos,
  MedioMuestreoRepositorio,
  MuestreoRepositorio,
  SalidaCampoRepositorio,
} from '../domain/puertos';
import { Rol, Solicitante } from '../domain/rol';
import { ArmadorVistas, MuestreoVista } from './vistas';

const requerir = (valor: number | undefined, campo: string): number => {
  if (valor === undefined || valor === null) throw new ValidacionError(`Falta el valor de ${campo}`);
  return valor;
};

async function cargarMuestreo(muestreos: MuestreoRepositorio, id: string): Promise<Muestreo> {
  const muestreo = await muestreos.buscarPorId(id);
  if (!muestreo) throw new NoEncontradoError('Muestreo no encontrado');
  return muestreo;
}

export interface DatosMuestreo {
  cuerpoAguaId: string;
  tipo: TipoMuestreo;
  /** TURBIDEZ */
  ntu?: number;
  /** CAUDAL */
  ancho?: number;
  profundidadMedia?: number;
  velocidad?: number;
  /** PH, OXIGENO_DISUELTO (mg/L) y TEMPERATURA (°C) */
  valor?: number;
  observaciones?: string | null;
}

/** El técnico registra un análisis dentro de una salida a la que fue asignado. */
export class RegistrarMuestreo {
  constructor(
    private readonly salidas: SalidaCampoRepositorio,
    private readonly muestreos: MuestreoRepositorio,
    private readonly vistas: ArmadorVistas,
  ) {}

  async ejecutar(salidaId: string, datos: DatosMuestreo, tecnicoId: string): Promise<MuestreoVista> {
    const salida = await this.salidas.buscarPorId(salidaId);
    if (!salida) throw new NoEncontradoError('Salida de campo no encontrada');
    if (!salida.tecnicoEstaAsignado(tecnicoId)) {
      throw new NoAutorizadoError('No estás asignado a esta salida de campo');
    }
    if (!salida.incluyeCuerpoAgua(datos.cuerpoAguaId)) {
      throw new ValidacionError('Ese cuerpo de agua no forma parte de la salida de campo');
    }

    const base = {
      salidaId,
      cuerpoAguaId: datos.cuerpoAguaId,
      tecnicoId,
      observaciones: datos.observaciones,
    };
    let muestreo: Muestreo;
    if (datos.tipo === TipoMuestreo.TURBIDEZ) {
      muestreo = Muestreo.turbidez({ ...base, ntu: requerir(datos.ntu, 'turbidez (ntu)') });
    } else if (datos.tipo === TipoMuestreo.CAUDAL) {
      muestreo = Muestreo.caudal({
        ...base,
        ancho: requerir(datos.ancho, 'ancho'),
        profundidadMedia: requerir(datos.profundidadMedia, 'profundidad media'),
        velocidad: requerir(datos.velocidad, 'velocidad'),
      });
    } else if (datos.tipo === TipoMuestreo.PH) {
      muestreo = Muestreo.ph({ ...base, valor: requerir(datos.valor, 'pH') });
    } else if (datos.tipo === TipoMuestreo.OXIGENO_DISUELTO) {
      muestreo = Muestreo.oxigenoDisuelto({ ...base, valor: requerir(datos.valor, 'oxígeno disuelto') });
    } else if (datos.tipo === TipoMuestreo.TEMPERATURA) {
      muestreo = Muestreo.temperatura({ ...base, valor: requerir(datos.valor, 'temperatura') });
    } else {
      throw new ValidacionError('El tipo de muestreo no es válido');
    }

    await this.muestreos.guardar(muestreo);
    return this.vistas.muestreo(muestreo);
  }
}

export interface MuestreoPendienteVista extends MuestreoVista {
  salida: { id: string; descripcion: string; fechaInicio: string; fechaFin: string };
}

const MAX_PENDIENTES = 200;

/** Cola de revisión del administrador: los análisis en borrador, del más reciente al más antiguo. */
export class ListarMuestreosPendientes {
  constructor(
    private readonly muestreos: MuestreoRepositorio,
    private readonly salidas: SalidaCampoRepositorio,
    private readonly vistas: ArmadorVistas,
  ) {}

  async ejecutar(): Promise<MuestreoPendienteVista[]> {
    const borradores = await this.muestreos.listarPorEstado(EstadoMuestreo.BORRADOR, MAX_PENDIENTES);
    const [vistas, salidas] = await Promise.all([
      this.vistas.muestreos(borradores),
      this.salidas.buscarPorIds([...new Set(borradores.map((m) => m.salidaId))]),
    ]);
    const porId = new Map(salidas.map((s) => [s.id, s]));
    return vistas.map((v) => {
      const s = porId.get(v.salidaId);
      return {
        ...v,
        salida: {
          id: v.salidaId,
          descripcion: s?.descripcion ?? '(salida eliminada)',
          fechaInicio: s?.fechaInicio ?? '',
          fechaFin: s?.fechaFin ?? '',
        },
      };
    });
  }
}

/** El administrador revisa y publica el análisis: desde ese momento es visible al público. */
export class PublicarMuestreo {
  constructor(
    private readonly muestreos: MuestreoRepositorio,
    private readonly vistas: ArmadorVistas,
  ) {}

  async ejecutar(muestreoId: string, administradorId: string): Promise<MuestreoVista> {
    const publicado = (await cargarMuestreo(this.muestreos, muestreoId)).publicar(administradorId);
    await this.muestreos.guardar(publicado);
    return this.vistas.muestreo(publicado);
  }
}

/** Corregir un error = eliminar el borrador y registrarlo de nuevo. Lo publicado no se toca. */
export class EliminarMuestreo {
  constructor(
    private readonly muestreos: MuestreoRepositorio,
    private readonly medios: MedioMuestreoRepositorio,
    private readonly almacen: AlmacenArchivos,
  ) {}

  async ejecutar(solicitante: Solicitante, muestreoId: string): Promise<void> {
    const muestreo = await cargarMuestreo(this.muestreos, muestreoId);
    if (solicitante.rol !== Rol.ADMIN && !muestreo.perteneceA(solicitante.id)) {
      throw new NoAutorizadoError('Solo puedes eliminar tus propios muestreos');
    }
    if (!muestreo.esBorrador) {
      throw new ConflictoError('Un muestreo publicado no se puede eliminar');
    }
    const archivos = await this.medios.listarPorMuestreos([muestreoId]);
    await this.muestreos.eliminar(muestreoId); // los registros de medios caen en cascada
    await Promise.all(archivos.map((m) => this.almacen.eliminar(m.url)));
  }
}

export interface ArchivoSubido {
  /** Ruta local temporal donde la capa HTTP dejó el archivo recibido. */
  rutaTemporal: string;
  mimetype: string;
  tamano: number;
}

/** Evidencia (imagen o video) de un muestreo; solo el técnico que lo registró, mientras sea borrador. */
export class AgregarMedioMuestreo {
  constructor(
    private readonly muestreos: MuestreoRepositorio,
    private readonly medios: MedioMuestreoRepositorio,
    private readonly almacen: AlmacenArchivos,
  ) {}

  async ejecutar(tecnicoId: string, muestreoId: string, archivo: ArchivoSubido): Promise<MedioMuestreo> {
    const muestreo = await cargarMuestreo(this.muestreos, muestreoId);
    if (!muestreo.perteneceA(tecnicoId)) {
      throw new NoAutorizadoError('Solo puedes agregar archivos a tus propios muestreos');
    }
    if (!muestreo.esBorrador) {
      throw new ConflictoError('Un muestreo publicado no admite más archivos');
    }
    const { tipo, extension } = clasificarMedio(archivo.mimetype, archivo.tamano);

    const url = await this.almacen.guardar({ rutaTemporal: archivo.rutaTemporal, extension });
    try {
      const medio = MedioMuestreo.crear(muestreoId, tipo, url);
      await this.medios.guardar(medio);
      return medio;
    } catch (error) {
      await this.almacen.eliminar(url); // no dejar archivos huérfanos
      throw error;
    }
  }
}

export class EliminarMedioMuestreo {
  constructor(
    private readonly muestreos: MuestreoRepositorio,
    private readonly medios: MedioMuestreoRepositorio,
    private readonly almacen: AlmacenArchivos,
  ) {}

  async ejecutar(solicitante: Solicitante, muestreoId: string, medioId: string): Promise<void> {
    const muestreo = await cargarMuestreo(this.muestreos, muestreoId);
    if (solicitante.rol !== Rol.ADMIN && !muestreo.perteneceA(solicitante.id)) {
      throw new NoAutorizadoError('Solo puedes quitar archivos de tus propios muestreos');
    }
    if (!muestreo.esBorrador) {
      throw new ConflictoError('Un muestreo publicado no admite cambios');
    }
    const medio = await this.medios.buscarPorId(medioId);
    if (!medio || medio.muestreoId !== muestreoId) throw new NoEncontradoError('Archivo no encontrado');
    await this.medios.eliminar(medioId);
    await this.almacen.eliminar(medio.url);
  }
}
