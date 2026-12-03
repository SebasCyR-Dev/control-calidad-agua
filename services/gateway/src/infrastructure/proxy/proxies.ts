import { createProxyMiddleware } from 'http-proxy-middleware';
import { UrlsServicios } from '../config';
import { coincidePrefijo, Ruta, RUTAS } from './rutas';

const TIMEOUT_MS = 30_000;

/** Respuesta uniforme si el servicio de destino no está disponible (en vez del error genérico del proxy). */
function alFallar(
  _error: Error,
  _req: unknown,
  res: { headersSent?: boolean; writeHead?: (c: number, h: Record<string, string>) => void; end?: (b: string) => void },
) {
  if (typeof res.writeHead !== 'function' || res.headersSent) return;
  res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end?.(
    JSON.stringify({
      statusCode: 503,
      error: 'ServicioNoDisponible',
      message: 'El servicio no está disponible en este momento. Intenta de nuevo.',
    }),
  );
}

/** Un middleware por ruta de la tabla, apuntando al servicio que corresponde. */
export function crearProxies(urls: UrlsServicios, rutas: Ruta[] = RUTAS) {
  return rutas.map((ruta) =>
    createProxyMiddleware({
      target: urls[ruta.servicio],
      changeOrigin: true,
      xfwd: true, // conserva la IP real del cliente en X-Forwarded-For
      timeout: TIMEOUT_MS,
      proxyTimeout: TIMEOUT_MS,
      pathFilter: (path) => ruta.prefijos.some((p) => coincidePrefijo(path.split('?')[0], p)),
      ...(ruta.quitarApi ? { pathRewrite: { '^/api': '' } } : {}),
      on: { error: alFallar as never },
    }),
  );
}
