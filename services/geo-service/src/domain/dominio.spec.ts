import { Coordenadas } from './coordenadas';
import { CuerpoAgua, TipoCuerpoAgua } from './cuerpo-agua';
import { ValidacionError } from './errores';
import { Departamento, Municipio } from './localidades';
import { clasificarMedio, Medio, TAMANO_MAXIMO_MEDIO, TipoMedio } from './medio';
import { normalizarNombre } from './texto';

describe('Coordenadas', () => {
  it('acepta valores dentro del rango', () => {
    const c = Coordenadas.crear(-17.78, -63.18);
    expect(c.latitud).toBe(-17.78);
    expect(c.equals(Coordenadas.crear(-17.78, -63.18))).toBe(true);
  });

  it.each([
    [91, 0],
    [-91, 0],
    [0, 181],
    [0, -181],
    [NaN, 0],
    [0, Infinity],
  ])('rechaza (%p, %p)', (lat, lng) => {
    expect(() => Coordenadas.crear(lat, lng)).toThrow(ValidacionError);
  });

  it('acepta los extremos exactos', () => {
    expect(() => Coordenadas.crear(90, 180)).not.toThrow();
    expect(() => Coordenadas.crear(-90, -180)).not.toThrow();
  });
});

describe('normalizarNombre', () => {
  it('recorta espacios', () => expect(normalizarNombre('  La Paz ')).toBe('La Paz'));
  it('rechaza vacío o solo espacios', () => {
    expect(() => normalizarNombre('')).toThrow(ValidacionError);
    expect(() => normalizarNombre('   ')).toThrow(ValidacionError);
  });
  it('rechaza nombres demasiado largos', () => {
    expect(() => normalizarNombre('x'.repeat(121))).toThrow(ValidacionError);
  });
});

describe('Localidades', () => {
  it('Departamento se crea con id propio y nombre normalizado', () => {
    const d = Departamento.crear(' Tarija ');
    expect(d.nombre).toBe('Tarija');
    expect(d.id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('renombrar devuelve una instancia nueva sin mutar la original', () => {
    const d = Departamento.crear('Oruro');
    const nuevo = d.renombrar('Potosí');
    expect(d.nombre).toBe('Oruro');
    expect(nuevo.nombre).toBe('Potosí');
    expect(nuevo.id).toBe(d.id);
  });

  it('Municipio.editar conserva lo no enviado', () => {
    const m = Municipio.crear('dep-1', 'Cercado');
    const e = m.editar({ departamentoId: 'dep-2' });
    expect(e.nombre).toBe('Cercado');
    expect(e.departamentoId).toBe('dep-2');
  });
});

describe('CuerpoAgua', () => {
  const nuevo = () =>
    CuerpoAgua.crear({
      comunidadId: 'com-1',
      nombre: ' Río Piraí ',
      tipo: TipoCuerpoAgua.RIO,
      descripcion: '  ',
      ubicacion: Coordenadas.crear(-17.7, -63.2),
    });

  it('se crea activo, con nombre normalizado y texto vacío como null', () => {
    const c = nuevo();
    expect(c.nombre).toBe('Río Piraí');
    expect(c.activo).toBe(true);
    expect(c.descripcion).toBeNull();
    expect(c.articulo).toBeNull();
  });

  it('rechaza un tipo desconocido', () => {
    expect(() =>
      CuerpoAgua.crear({
        comunidadId: 'c',
        nombre: 'X',
        tipo: 'OCEANO' as TipoCuerpoAgua,
        ubicacion: Coordenadas.crear(0, 0),
      }),
    ).toThrow(ValidacionError);
  });

  it('editar es inmutable y permite limpiar el artículo con null', () => {
    const c = nuevo().editar({ articulo: 'Texto informativo' });
    expect(c.articulo).toBe('Texto informativo');
    const sin = c.editar({ articulo: null });
    expect(sin.articulo).toBeNull();
    expect(c.articulo).toBe('Texto informativo');
  });

  it('darDeBaja y reactivar alternan el estado', () => {
    const c = nuevo();
    expect(c.darDeBaja().activo).toBe(false);
    expect(c.darDeBaja().reactivar().activo).toBe(true);
    expect(c.activo).toBe(true);
  });
});

describe('clasificarMedio', () => {
  it.each([
    ['image/jpeg', TipoMedio.IMAGEN, '.jpg'],
    ['image/png', TipoMedio.IMAGEN, '.png'],
    ['video/mp4', TipoMedio.VIDEO, '.mp4'],
    ['video/webm', TipoMedio.VIDEO, '.webm'],
  ])('%s → %s %s', (mime, tipo, extension) => {
    expect(clasificarMedio(mime, 1024)).toEqual({ tipo, extension });
  });

  it.each(['application/pdf', 'text/html', 'image/svg+xml', 'application/x-msdownload', ''])(
    'rechaza %p',
    (mime) => {
      expect(() => clasificarMedio(mime, 1024)).toThrow(ValidacionError);
    },
  );

  it('rechaza archivos vacíos o mayores a 50 MB', () => {
    expect(() => clasificarMedio('image/png', 0)).toThrow(ValidacionError);
    expect(() => clasificarMedio('image/png', TAMANO_MAXIMO_MEDIO + 1)).toThrow(ValidacionError);
    expect(() => clasificarMedio('image/png', TAMANO_MAXIMO_MEDIO)).not.toThrow();
  });

  it('Medio.crear asigna id', () => {
    expect(Medio.crear('c1', TipoMedio.IMAGEN, '/media/a.jpg').id).toBeTruthy();
  });
});
