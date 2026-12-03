import { coincidePrefijo, esPublica, requiereAutenticacion, rutaDe, RUTAS } from './rutas';

describe('coincidePrefijo', () => {
  it('respeta el límite de segmento', () => {
    expect(coincidePrefijo('/api/auth', '/api/auth')).toBe(true);
    expect(coincidePrefijo('/api/auth/login', '/api/auth')).toBe(true);
    expect(coincidePrefijo('/api/authx', '/api/auth')).toBe(false);
    expect(coincidePrefijo('/api/author/1', '/api/auth')).toBe(false);
  });
});

describe('rutaDe (qué servicio atiende cada ruta)', () => {
  it.each([
    ['/api/auth/login', 'auth'],
    ['/api/usuarios/123', 'auth'],
    ['/api/departamentos', 'geo'],
    ['/api/cuerpos-agua/123/medios', 'geo'],
    ['/api/salidas-campo/1/muestreos', 'field'],
    ['/api/reportes/comunidades', 'field'],
    ['/media/foto.jpg', 'geo'],
    ['/evidencias/foto.jpg', 'field'],
  ])('%s → %s', (path, servicio) => {
    expect(rutaDe(path)?.servicio).toBe(servicio);
  });

  it.each(['/api/internal/usuarios', '/internal/cuerpos-agua', '/api/public/cuerpos-agua', '/api/otra-cosa', '/', '/health'])(
    'NO enruta %s (queda en 404 o lo atiende el propio gateway)',
    (path) => {
      expect(rutaDe(path)).toBeUndefined();
    },
  );

  it('ningún prefijo expuesto apunta a endpoints internos', () => {
    const todos = RUTAS.flatMap((r) => r.prefijos);
    expect(todos.some((p) => p.includes('internal'))).toBe(false);
  });
});

describe('esPublica', () => {
  it('el login es público solo con POST', () => {
    expect(esPublica('/api/auth/login', 'POST')).toBe(true);
    expect(esPublica('/api/auth/login', 'GET')).toBe(false);
  });

  it('los archivos subidos se leen sin token, pero no se pueden modificar', () => {
    expect(esPublica('/media/a.jpg', 'GET')).toBe(true);
    expect(esPublica('/evidencias/a.jpg', 'HEAD')).toBe(true);
    expect(esPublica('/media/a.jpg', 'DELETE')).toBe(false);
  });
});

describe('requiereAutenticacion', () => {
  it.each([
    ['/api/auth/me', 'GET'],
    ['/api/usuarios', 'POST'],
    ['/api/cuerpos-agua', 'GET'],
    ['/api/salidas-campo', 'POST'],
    ['/api/reportes/comunidades', 'GET'],
  ])('%s %s exige token', (path, metodo) => {
    expect(requiereAutenticacion(path, metodo)).toBe(true);
  });

  it.each([
    ['/api/auth/login', 'POST'],
    ['/api/public/cuerpos-agua', 'GET'],
    ['/media/a.jpg', 'GET'],
    ['/api/internal/usuarios', 'GET'], // no enrutado → 404, no 401
    ['/health', 'GET'],
  ])('%s %s no exige token', (path, metodo) => {
    expect(requiereAutenticacion(path, metodo)).toBe(false);
  });
});
