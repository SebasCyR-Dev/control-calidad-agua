import { DependenciaNoDisponibleError } from '../../domain/errores';
import {
  CuerpoAguaGeo,
  DetalleGeo,
  EstadoReportado,
  RegistroHistorial,
} from '../../domain/publico';
import { CatalogoGeograficoPublico, ResultadosPublicos } from '../../domain/puertos';

const TIMEOUT_MS = 5_000;
const MAX_IDS_POR_PETICION = 200; // límite de field-service para /public/estados

interface Respuesta {
  estado: number;
  cuerpo: unknown;
}

/** GET JSON hacia un microservicio. Fallo de red, timeout o 5xx → DependenciaNoDisponibleError. */
async function pedirJson(servicio: string, url: string): Promise<Respuesta> {
  let respuesta: Response;
  try {
    respuesta = await fetch(url, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new DependenciaNoDisponibleError(`El servicio ${servicio} no responde`);
  }
  if (respuesta.status >= 500) {
    throw new DependenciaNoDisponibleError(`El servicio ${servicio} respondió con error ${respuesta.status}`);
  }
  const cuerpo = respuesta.headers.get('content-type')?.includes('json') ? await respuesta.json() : null;
  return { estado: respuesta.status, cuerpo };
}

function exitoso<T>(servicio: string, r: Respuesta): T {
  if (r.estado >= 400) {
    throw new DependenciaNoDisponibleError(`El servicio ${servicio} rechazó la consulta (${r.estado})`);
  }
  return r.cuerpo as T;
}

/** Adaptador: catálogo público de geo-service. */
export class GeoPublicoHttp extends CatalogoGeograficoPublico {
  constructor(private readonly baseUrl: string) {
    super();
  }

  async listar(): Promise<CuerpoAguaGeo[]> {
    return exitoso(
      'geo-service',
      await pedirJson('geo-service', `${this.baseUrl}/public/cuerpos-agua`),
    );
  }

  async obtener(id: string): Promise<DetalleGeo | null> {
    const r = await pedirJson('geo-service', `${this.baseUrl}/public/cuerpos-agua/${encodeURIComponent(id)}`);
    if (r.estado === 404) return null;
    return exitoso('geo-service', r);
  }
}

/** Adaptador: resultados publicados de field-service. */
export class FieldPublicoHttp extends ResultadosPublicos {
  constructor(private readonly baseUrl: string) {
    super();
  }

  async estados(cuerpoAguaIds: string[]): Promise<EstadoReportado[]> {
    const lotes: string[][] = [];
    for (let i = 0; i < cuerpoAguaIds.length; i += MAX_IDS_POR_PETICION) {
      lotes.push(cuerpoAguaIds.slice(i, i + MAX_IDS_POR_PETICION));
    }
    const respuestas = await Promise.all(
      lotes.map(async (lote) =>
        exitoso<EstadoReportado[]>(
          'field-service',
          await pedirJson('field-service', `${this.baseUrl}/public/estados?ids=${lote.join(',')}`),
        ),
      ),
    );
    return respuestas.flat();
  }

  async historial(cuerpoAguaId: string): Promise<RegistroHistorial[]> {
    return exitoso(
      'field-service',
      await pedirJson(
        'field-service',
        `${this.baseUrl}/public/cuerpos-agua/${encodeURIComponent(cuerpoAguaId)}/historial`,
      ),
    );
  }
}
