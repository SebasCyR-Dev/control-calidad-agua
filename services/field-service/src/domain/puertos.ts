/**
 * Puertos (hexagonal): contratos que el dominio y los casos de uso necesitan del exterior.
 * Clases abstractas = tipo + token de inyección, sin importar ningún framework.
 */
import { MedioMuestreo } from './medio';
import {
  EstadoMuestreo,
  Muestreo,
  Resultado,
  ResultadoCaudal,
  ResultadoTurbidez,
  TipoMuestreo,
} from './muestreo';
import { SalidaCampo } from './salida-campo';

// ───── Salida: persistencia ─────

export interface FiltrosSalidas {
  tecnicoId?: string;
  /** Salidas que incluyan AL MENOS UNO de estos cuerpos de agua. Lista vacía = ninguna coincide. */
  cuerpoAguaIds?: string[];
  /** Solapa con el rango [desde, hasta] (fechas ISO). */
  desde?: string;
  hasta?: string;
}

export abstract class SalidaCampoRepositorio {
  abstract buscarPorId(id: string): Promise<SalidaCampo | null>;
  abstract buscarPorIds(ids: string[]): Promise<SalidaCampo[]>;
  abstract listar(filtros: FiltrosSalidas): Promise<SalidaCampo[]>;
  /** Inserta o actualiza la salida junto con sus técnicos y cuerpos de agua. */
  abstract guardar(salida: SalidaCampo): Promise<void>;
  abstract eliminar(id: string): Promise<void>;
}

export abstract class MuestreoRepositorio {
  abstract buscarPorId(id: string): Promise<Muestreo | null>;
  abstract listarPorSalida(salidaId: string): Promise<Muestreo[]>;
  /** Más recientes primero, con un tope de resultados. */
  abstract listarPorEstado(estado: EstadoMuestreo, limite: number): Promise<Muestreo[]>;
  abstract contarPorSalidas(salidaIds: string[]): Promise<Map<string, number>>;
  abstract guardar(muestreo: Muestreo): Promise<void>;
  abstract eliminar(id: string): Promise<void>;
}

export abstract class MedioMuestreoRepositorio {
  abstract buscarPorId(id: string): Promise<MedioMuestreo | null>;
  abstract listarPorMuestreos(muestreoIds: string[]): Promise<MedioMuestreo[]>;
  abstract guardar(medio: MedioMuestreo): Promise<void>;
  abstract eliminar(id: string): Promise<void>;
}

/** Almacén de evidencias (disco hoy; podría ser S3 mañana sin tocar los casos de uso). */
export abstract class AlmacenArchivos {
  /** Mueve un archivo temporal al almacén y devuelve su URL pública. */
  abstract guardar(archivo: { rutaTemporal: string; extension: string }): Promise<string>;
  /** Elimina por URL. No falla si ya no existe. */
  abstract eliminar(url: string): Promise<void>;
}

// ───── Puerto de consulta (lado "query"): lecturas públicas y reportes ─────

export interface EstadoPublicado {
  cuerpoAguaId: string;
  ntu: number;
  fecha: Date;
}

/** Registro técnico publicado. No incluye al técnico: es información pública. */
export interface RegistroPublico {
  id: string;
  tipo: TipoMuestreo;
  fecha: Date;
  resultado: Resultado;
}

export interface ConteoCuerpoAgua {
  cuerpoAguaId: string;
  turbidez: number;
  caudal: number;
  /** pH, oxígeno disuelto y temperatura. */
  otros: number;
  publicados: number;
  borradores: number;
}

export abstract class MuestreoConsultas {
  /** Último muestreo de TURBIDEZ PUBLICADO de cada cuerpo de agua (los que no tengan, no aparecen). */
  abstract ultimasTurbidezPublicadas(cuerpoAguaIds: string[]): Promise<EstadoPublicado[]>;
  abstract historialPublico(cuerpoAguaId: string): Promise<RegistroPublico[]>;
  abstract conteosPorCuerpoAgua(filtros: { desde?: string; hasta?: string }): Promise<ConteoCuerpoAgua[]>;
}

// ───── Puertos hacia otros microservicios ─────

export interface Referencia {
  id: string;
  nombre: string;
}

export interface CuerpoAguaRef {
  id: string;
  nombre: string;
  tipo: string;
  activo: boolean;
  comunidad: Referencia;
  municipio: Referencia;
  departamento: Referencia;
}

export interface UsuarioRef {
  id: string;
  nombre: string;
  rol: string;
  activo: boolean;
}

/** geo-service: cuerpos de agua y su jerarquía geográfica. */
export abstract class CatalogoGeografico {
  abstract cuerposAgua(filtros: {
    ids?: string[];
    departamentoId?: string;
    incluirInactivos?: boolean;
  }): Promise<CuerpoAguaRef[]>;
}

/** auth-service: datos básicos de usuarios. */
export abstract class CatalogoUsuarios {
  abstract porIds(ids: string[]): Promise<UsuarioRef[]>;
}

export type { ResultadoCaudal, ResultadoTurbidez };
