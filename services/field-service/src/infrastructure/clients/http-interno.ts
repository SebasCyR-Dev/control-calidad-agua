import { DependenciaNoDisponibleError } from '../../domain/errores';

const TIMEOUT_MS = 5_000;
export const MAX_IDS_POR_PETICION = 200; // límite que imponen los endpoints /internal

/** GET JSON entre microservicios con clave de servicio y timeout. Cualquier fallo → 503 del dominio. */
export async function getJsonInterno<T>(
  servicio: string,
  url: string,
  claveInterna: string,
): Promise<T> {
  let respuesta: Response;
  try {
    respuesta = await fetch(url, {
      headers: { 'x-internal-key': claveInterna, accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new DependenciaNoDisponibleError(`El servicio ${servicio} no responde`);
  }
  if (!respuesta.ok) {
    throw new DependenciaNoDisponibleError(`El servicio ${servicio} respondió con error ${respuesta.status}`);
  }
  return (await respuesta.json()) as T;
}

export function porLotes<T>(items: T[], tamano = MAX_IDS_POR_PETICION): T[][] {
  const lotes: T[][] = [];
  for (let i = 0; i < items.length; i += tamano) lotes.push(items.slice(i, i + tamano));
  return lotes;
}
