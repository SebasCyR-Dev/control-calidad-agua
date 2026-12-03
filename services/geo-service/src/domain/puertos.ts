/**
 * Puertos (hexagonal): contratos que el dominio/aplicación necesita del exterior.
 * Son clases abstractas para servir a la vez de tipo y de token de inyección,
 * sin importar nada de ningún framework. Los adaptadores viven en `infrastructure/`.
 */
import { Comunidad, Departamento, Municipio } from './localidades';
import { CuerpoAgua, TipoCuerpoAgua } from './cuerpo-agua';
import { Medio, TipoMedio } from './medio';

// ───── Puertos de salida: escritura / persistencia ─────

export abstract class DepartamentoRepositorio {
  abstract listar(): Promise<Departamento[]>;
  abstract buscarPorId(id: string): Promise<Departamento | null>;
  abstract guardar(departamento: Departamento): Promise<void>;
  /** @throws ConflictoError si tiene municipios asociados */
  abstract eliminar(id: string): Promise<void>;
  abstract contar(): Promise<number>;
}

export abstract class MunicipioRepositorio {
  abstract listar(filtros: { departamentoId?: string }): Promise<Municipio[]>;
  abstract buscarPorId(id: string): Promise<Municipio | null>;
  abstract guardar(municipio: Municipio): Promise<void>;
  /** @throws ConflictoError si tiene comunidades asociadas */
  abstract eliminar(id: string): Promise<void>;
}

export abstract class ComunidadRepositorio {
  abstract listar(filtros: { municipioId?: string; departamentoId?: string }): Promise<Comunidad[]>;
  abstract buscarPorId(id: string): Promise<Comunidad | null>;
  abstract guardar(comunidad: Comunidad): Promise<void>;
  /** @throws ConflictoError si tiene cuerpos de agua asociados */
  abstract eliminar(id: string): Promise<void>;
}

export abstract class CuerpoAguaRepositorio {
  abstract buscarPorId(id: string): Promise<CuerpoAgua | null>;
  abstract guardar(cuerpoAgua: CuerpoAgua): Promise<void>;
}

export abstract class MedioRepositorio {
  abstract buscarPorId(id: string): Promise<Medio | null>;
  abstract guardar(medio: Medio): Promise<void>;
  abstract eliminar(id: string): Promise<void>;
}

/** Almacén de archivos de la galería (disco hoy; podría ser S3 mañana sin tocar los casos de uso). */
export abstract class AlmacenArchivos {
  /** Mueve un archivo temporal al almacén y devuelve su URL pública. */
  abstract guardar(archivo: { rutaTemporal: string; extension: string }): Promise<string>;
  /** Elimina por URL. No falla si ya no existe. */
  abstract eliminar(url: string): Promise<void>;
}

// ───── Puerto de consulta (lado "query" de CQRS): modelos de lectura ─────

export interface Referencia {
  id: string;
  nombre: string;
}

export interface CuerpoAguaResumen {
  id: string;
  nombre: string;
  tipo: TipoCuerpoAgua;
  activo: boolean;
  latitud: number;
  longitud: number;
  imagenPrincipal: string | null;
  comunidad: Referencia;
  municipio: Referencia;
  departamento: Referencia;
}

export interface CuerpoAguaDetalle extends CuerpoAguaResumen {
  descripcion: string | null;
  articulo: string | null;
  medios: { id: string; tipo: TipoMedio; url: string }[];
}

export interface FiltrosCuerposAgua {
  comunidadId?: string;
  municipioId?: string;
  departamentoId?: string;
  tipo?: TipoCuerpoAgua;
  ids?: string[];
  incluirInactivos?: boolean;
}

export abstract class CuerpoAguaConsultas {
  abstract listar(filtros: FiltrosCuerposAgua): Promise<CuerpoAguaResumen[]>;
  abstract obtener(id: string): Promise<CuerpoAguaDetalle | null>;
}
