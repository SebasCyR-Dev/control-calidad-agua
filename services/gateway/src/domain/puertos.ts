/**
 * Puertos (hexagonal): lo que el gateway necesita de los microservicios para componer la página pública.
 * Clases abstractas = tipo + token de inyección, sin importar ningún framework.
 */
import { CuerpoAguaGeo, DetalleGeo, EstadoReportado, RegistroHistorial } from './publico';

/** geo-service: catálogo público de cuerpos de agua (solo los activos). */
export abstract class CatalogoGeograficoPublico {
  abstract listar(): Promise<CuerpoAguaGeo[]>;
  /** null si no existe o está dado de baja. */
  abstract obtener(id: string): Promise<DetalleGeo | null>;
}

/** field-service: resultados PUBLICADOS (los borradores nunca salen de allí). */
export abstract class ResultadosPublicos {
  abstract estados(cuerpoAguaIds: string[]): Promise<EstadoReportado[]>;
  abstract historial(cuerpoAguaId: string): Promise<RegistroHistorial[]>;
}
