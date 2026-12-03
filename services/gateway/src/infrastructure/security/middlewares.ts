import { requiereAutenticacion } from '../proxy/rutas';

// Tipos mínimos de Express: el gateway no necesita más que esto.
export interface Peticion {
  method: string;
  originalUrl?: string;
  url?: string;
  headers: Record<string, string | string[] | undefined>;
}
export interface Respuesta {
  status(codigo: number): { json(cuerpo: unknown): unknown };
}
export type Siguiente = (error?: unknown) => void;

const pathDe = (req: Peticion) => (req.originalUrl ?? req.url ?? '/').split('?')[0];

/**
 * Nadie de afuera puede hacerse pasar por un microservicio: se descarta la cabecera
 * de servicio de toda petición entrante antes de reenviarla.
 */
export function quitarCabecerasInternas(req: Peticion, _res: Respuesta, next: Siguiente) {
  delete req.headers['x-internal-key'];
  next();
}

/**
 * Valida el JWT en el borde: una petición sin token válido ni siquiera llega a los microservicios.
 * (Cada servicio lo vuelve a validar: defensa en profundidad.)
 * Lo que no se enruta (p. ej. /api/internal) pasa y recibe 404.
 */
export function autenticarJwt(verificar: (token: string) => Promise<unknown>) {
  const rechazar = (res: Respuesta, mensaje: string) =>
    res.status(401).json({ statusCode: 401, error: 'Unauthorized', message: mensaje });

  return async (req: Peticion, res: Respuesta, next: Siguiente) => {
    if (!requiereAutenticacion(pathDe(req), req.method)) return next();

    const [tipo, token] = String(req.headers.authorization ?? '').split(' ');
    if (tipo !== 'Bearer' || !token) return rechazar(res, 'Falta el token de acceso');
    try {
      await verificar(token);
    } catch {
      return rechazar(res, 'Token inválido o expirado');
    }
    next();
  };
}
