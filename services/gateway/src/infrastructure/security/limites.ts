import { rateLimit } from 'express-rate-limit';

const mensaje = (texto: string) => ({ statusCode: 429, error: 'Too Many Requests', message: texto });

/** Frena la fuerza bruta contra el login: 10 intentos por minuto y por IP. */
export const limitarLogin = rateLimit({
  windowMs: 60_000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: (req) => req.method !== 'POST',
  message: mensaje('Demasiados intentos de inicio de sesión. Espera un minuto.'),
});

/** La página pública es de acceso libre: se limita para que un solo cliente no la sature. */
export const limitarPublico = rateLimit({
  windowMs: 60_000,
  limit: 120,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: mensaje('Demasiadas solicitudes. Intenta de nuevo en un momento.'),
});
