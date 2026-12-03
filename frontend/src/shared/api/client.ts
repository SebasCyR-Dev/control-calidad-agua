/**
 * Cliente HTTP único (patrón Facade): el resto de la app nunca usa `fetch` directamente.
 * - Añade el token de sesión.
 * - Normaliza los errores a `ApiError` con mensajes en español.
 * - Si el servidor responde 401 con una sesión activa, avisa para cerrar la sesión.
 */

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type Params = Record<string, string | number | boolean | null | undefined>;

interface Opciones {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  params?: Params;
  signal?: AbortSignal;
}

interface Configuracion {
  obtenerToken: () => string | null;
  alExpirarSesion: () => void;
}

let configuracion: Configuracion = { obtenerToken: () => null, alExpirarSesion: () => {} };

export function configurarApi(nueva: Configuracion) {
  configuracion = nueva;
}

export function construirUrl(ruta: string, params?: Params): string {
  const query = new URLSearchParams();
  for (const [clave, valor] of Object.entries(params ?? {})) {
    if (valor !== undefined && valor !== null && valor !== '') query.set(clave, String(valor));
  }
  const texto = query.toString();
  return texto ? `${ruta}?${texto}` : ruta;
}

const MENSAJES_POR_ESTADO: Record<number, string> = {
  400: 'Los datos enviados no son válidos. Revisa el formulario.',
  401: 'Tu sesión expiró o no es válida. Inicia sesión de nuevo.',
  403: 'No tienes permiso para realizar esta acción.',
  404: 'No se encontró lo que buscas.',
  409: 'La operación entra en conflicto con el estado actual de los datos.',
  413: 'El archivo es demasiado grande.',
  429: 'Demasiados intentos. Espera un momento e inténtalo de nuevo.',
  503: 'El servicio no está disponible en este momento. Inténtalo de nuevo en unos minutos.',
};

/** El servidor responde con mensajes en español para reglas de negocio; los de validación técnica (en inglés, en lista) se reemplazan. */
function mensajeDe(estado: number, cuerpo: unknown): string {
  const mensaje = (cuerpo as { message?: unknown } | null)?.message;
  if (typeof mensaje === 'string' && mensaje.trim()) return mensaje;
  return MENSAJES_POR_ESTADO[estado] ?? 'Ocurrió un error inesperado.';
}

export async function api<T = void>(ruta: string, opciones: Opciones = {}): Promise<T> {
  const { method = 'GET', body, params, signal } = opciones;
  const token = configuracion.obtenerToken();
  const esFormulario = body instanceof FormData;

  let respuesta: Response;
  try {
    respuesta = await fetch(construirUrl(ruta, params), {
      method,
      signal,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined && !esFormulario ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : esFormulario ? (body as FormData) : JSON.stringify(body),
    });
  } catch (error) {
    if ((error as Error).name === 'AbortError') throw error;
    throw new ApiError(0, 'No se pudo conectar con el servidor. Revisa tu conexión.');
  }

  if (respuesta.status === 204) return undefined as T;

  const texto = await respuesta.text();
  let cuerpo: unknown = null;
  try {
    cuerpo = texto ? JSON.parse(texto) : null;
  } catch {
    cuerpo = null;
  }

  if (!respuesta.ok) {
    // 401 con sesión iniciada = token vencido. En el login (sin token) es "credenciales inválidas".
    if (respuesta.status === 401 && token) configuracion.alExpirarSesion();
    throw new ApiError(respuesta.status, mensajeDe(respuesta.status, cuerpo));
  }
  return cuerpo as T;
}

/** Convierte cualquier error en un texto presentable. */
export function textoDeError(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Ocurrió un error inesperado.';
}
