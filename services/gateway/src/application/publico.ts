import { DependenciaNoDisponibleError, NoEncontradoError } from '../domain/errores';
import {
  CuerpoAguaGeo,
  CuerpoAguaPublico,
  DetalleCuerpoAguaPublico,
  EstadoReportado,
  RegistroHistorial,
} from '../domain/publico';
import { CatalogoGeograficoPublico, ResultadosPublicos } from '../domain/puertos';

function componer(geo: CuerpoAguaGeo, estado?: EstadoReportado, disponible = true): CuerpoAguaPublico {
  return {
    id: geo.id,
    nombre: geo.nombre,
    tipo: geo.tipo,
    imagenPrincipal: geo.imagenPrincipal,
    estado: disponible ? (estado?.estado ?? 'SIN_DATOS') : 'NO_DISPONIBLE',
    ntu: estado?.ntu ?? null,
    ultimaMedicion: estado?.fecha ?? null,
    ubicacion: { latitud: geo.latitud, longitud: geo.longitud },
    comunidad: geo.comunidad,
    municipio: geo.municipio,
    departamento: geo.departamento,
  };
}

/**
 * Degradación controlada: geo-service es imprescindible (sin él no hay catálogo),
 * pero si field-service cae la página sigue mostrando los cuerpos de agua marcando
 * el estado como NO_DISPONIBLE, en vez de fallar completa.
 */
async function conRespaldo<T>(operacion: () => Promise<T>): Promise<{ valor?: T; disponible: boolean }> {
  try {
    return { valor: await operacion(), disponible: true };
  } catch (error) {
    if (error instanceof DependenciaNoDisponibleError) return { disponible: false };
    throw error;
  }
}

/** Galería de cuerpos de agua: imagen, nombre, tipo y estado según su último muestreo. */
export class ListarCuerposAguaPublicos {
  constructor(
    private readonly geo: CatalogoGeograficoPublico,
    private readonly resultados: ResultadosPublicos,
  ) {}

  async ejecutar(): Promise<CuerpoAguaPublico[]> {
    const cuerpos = await this.geo.listar();
    if (cuerpos.length === 0) return [];

    const { valor: estados, disponible } = await conRespaldo(() =>
      this.resultados.estados(cuerpos.map((c) => c.id)),
    );
    const porId = new Map((estados ?? []).map((e) => [e.cuerpoAguaId, e]));
    return cuerpos.map((c) => componer(c, porId.get(c.id), disponible));
  }
}

/** Detalle: galería de imágenes y videos, artículo informativo e historial de registros técnicos. */
export class ObtenerCuerpoAguaPublico {
  constructor(
    private readonly geo: CatalogoGeograficoPublico,
    private readonly resultados: ResultadosPublicos,
  ) {}

  async ejecutar(id: string): Promise<DetalleCuerpoAguaPublico> {
    const detalle = await this.geo.obtener(id);
    if (!detalle) throw new NoEncontradoError('Cuerpo de agua no encontrado');

    const [estados, historial] = await Promise.all([
      conRespaldo(() => this.resultados.estados([id])),
      conRespaldo<RegistroHistorial[]>(() => this.resultados.historial(id)),
    ]);

    return {
      ...componer(detalle, estados.valor?.[0], estados.disponible),
      descripcion: detalle.descripcion,
      articulo: detalle.articulo,
      medios: detalle.medios,
      historial: historial.valor ?? [],
      historialDisponible: historial.disponible,
    };
  }
}
