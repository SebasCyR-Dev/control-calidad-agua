export function requerirEntorno(nombre: string): string {
  const valor = process.env[nombre];
  if (!valor) throw new Error(`Falta la variable de entorno ${nombre}`);
  return valor;
}

export interface UrlsServicios {
  auth: string;
  geo: string;
  field: string;
}

/** Direcciones de los microservicios (en Docker: los nombres de servicio de la red interna). */
export function urlsServicios(): UrlsServicios {
  return {
    auth: process.env.AUTH_URL ?? 'http://localhost:3001',
    geo: process.env.GEO_URL ?? 'http://localhost:3002',
    field: process.env.FIELD_URL ?? 'http://localhost:3003',
  };
}
