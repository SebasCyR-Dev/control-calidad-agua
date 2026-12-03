import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError, configurarApi, construirUrl, textoDeError } from './client';

const respuesta = (cuerpo: unknown, status = 200) =>
  Promise.resolve({ ok: status < 400, status, text: async () => (cuerpo === undefined ? '' : JSON.stringify(cuerpo)) } as Response);

describe('cliente HTTP', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let expiro: ReturnType<typeof vi.fn<() => void>>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    expiro = vi.fn<() => void>();
    configurarApi({ obtenerToken: () => 'token-123', alExpirarSesion: expiro });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('construirUrl omite parámetros vacíos', () => {
    expect(construirUrl('/api/x', { a: 1, b: '', c: undefined, d: null, e: false })).toBe('/api/x?a=1&e=false');
    expect(construirUrl('/api/x')).toBe('/api/x');
  });

  it('envía el token y el cuerpo JSON', async () => {
    fetchMock.mockReturnValue(respuesta({ ok: true }));
    await api('/api/algo', { method: 'POST', body: { x: 1 } });
    const [, opciones] = fetchMock.mock.calls[0];
    expect(opciones.headers.Authorization).toBe('Bearer token-123');
    expect(opciones.headers['Content-Type']).toBe('application/json');
    expect(opciones.body).toBe('{"x":1}');
  });

  it('no fuerza Content-Type con FormData (el navegador pone el boundary)', async () => {
    fetchMock.mockReturnValue(respuesta({}));
    const formulario = new FormData();
    formulario.append('archivo', new Blob(['x']), 'a.png');
    await api('/api/subir', { method: 'POST', body: formulario });
    const [, opciones] = fetchMock.mock.calls[0];
    expect(opciones.headers['Content-Type']).toBeUndefined();
    expect(opciones.body).toBe(formulario);
  });

  it('devuelve undefined en 204', async () => {
    fetchMock.mockReturnValue(Promise.resolve({ ok: true, status: 204, text: async () => '' } as Response));
    expect(await api('/api/borrar', { method: 'DELETE' })).toBeUndefined();
  });

  it('usa el mensaje en español del servidor', async () => {
    fetchMock.mockReturnValue(respuesta({ message: 'Ya existe un departamento con ese nombre' }, 409));
    await expect(api('/api/x')).rejects.toMatchObject({ status: 409, message: 'Ya existe un departamento con ese nombre' });
  });

  it('reemplaza los mensajes técnicos en lista (validación) por uno amigable', async () => {
    fetchMock.mockReturnValue(respuesta({ message: ['email must be an email'] }, 400));
    await expect(api('/api/x')).rejects.toMatchObject({ status: 400, message: expect.stringContaining('no son válidos') });
  });

  it('un 401 con sesión activa avisa para cerrarla', async () => {
    fetchMock.mockReturnValue(respuesta({ message: 'Token inválido o expirado' }, 401));
    await expect(api('/api/x')).rejects.toBeInstanceOf(ApiError);
    expect(expiro).toHaveBeenCalledTimes(1);
  });

  it('un 401 SIN sesión (login fallido) no cierra nada', async () => {
    configurarApi({ obtenerToken: () => null, alExpirarSesion: expiro });
    fetchMock.mockReturnValue(respuesta({ message: 'Credenciales inválidas' }, 401));
    await expect(api('/api/auth/login', { method: 'POST', body: {} })).rejects.toMatchObject({ message: 'Credenciales inválidas' });
    expect(expiro).not.toHaveBeenCalled();
  });

  it('un fallo de red se traduce a un mensaje claro con estado 0', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(api('/api/x')).rejects.toMatchObject({ status: 0, message: expect.stringContaining('No se pudo conectar') });
  });

  it('textoDeError normaliza cualquier error', () => {
    expect(textoDeError(new ApiError(404, 'No existe'))).toBe('No existe');
    expect(textoDeError(new Error('boom'))).toBe('boom');
    expect(textoDeError('raro')).toBe('Ocurrió un error inesperado.');
  });
});
