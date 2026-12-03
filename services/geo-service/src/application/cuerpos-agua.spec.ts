import { TipoCuerpoAgua } from '../domain/cuerpo-agua';
import { NoEncontradoError, ValidacionError } from '../domain/errores';
import { Comunidad } from '../domain/localidades';
import { TipoMedio, Medio } from '../domain/medio';
import {
  CrearCuerpoAgua,
  DarDeBajaCuerpoAgua,
  EditarCuerpoAgua,
  ListarCuerposAgua,
} from './cuerpos-agua';
import { ListarCuerposPublicos, ObtenerCuerpoPublico } from './publico';
import {
  ComunidadesEnMemoria,
  ConsultasEnMemoria,
  CuerposAguaEnMemoria,
  MediosEnMemoria,
} from './testing/en-memoria';

async function entorno() {
  const cuerpos = new CuerposAguaEnMemoria();
  const comunidades = new ComunidadesEnMemoria();
  const medios = new MediosEnMemoria();
  const consultas = new ConsultasEnMemoria(cuerpos, medios);
  const comunidad = Comunidad.crear('mun-1', 'San José');
  await comunidades.guardar(comunidad);
  const crear = new CrearCuerpoAgua(cuerpos, comunidades, consultas);
  const datos = {
    comunidadId: comunidad.id,
    nombre: 'Laguna Azul',
    tipo: TipoCuerpoAgua.LAGO,
    latitud: -17.5,
    longitud: -63.1,
  };
  return { cuerpos, comunidades, medios, consultas, comunidad, crear, datos };
}

describe('CrearCuerpoAgua', () => {
  it('crea y devuelve el detalle con la ubicación', async () => {
    const { crear, datos, cuerpos } = await entorno();
    const detalle = await crear.ejecutar(datos);
    expect(detalle.nombre).toBe('Laguna Azul');
    expect(detalle.latitud).toBe(-17.5);
    expect(cuerpos.datos.size).toBe(1);
  });

  it('falla si la comunidad no existe', async () => {
    const { crear, datos } = await entorno();
    await expect(crear.ejecutar({ ...datos, comunidadId: 'nope' })).rejects.toThrow(NoEncontradoError);
  });

  it('falla con coordenadas inválidas y no guarda nada', async () => {
    const { crear, datos, cuerpos } = await entorno();
    await expect(crear.ejecutar({ ...datos, latitud: 120 })).rejects.toThrow(ValidacionError);
    expect(cuerpos.datos.size).toBe(0);
  });
});

describe('EditarCuerpoAgua', () => {
  it('cambia solo la latitud y conserva la longitud', async () => {
    const { crear, datos, cuerpos, comunidades, consultas } = await entorno();
    const { id } = await crear.ejecutar(datos);
    const editado = await new EditarCuerpoAgua(cuerpos, comunidades, consultas).ejecutar(id, { latitud: -18 });
    expect(editado.latitud).toBe(-18);
    expect(editado.longitud).toBe(-63.1);
  });

  it('permite reasignar a otra comunidad solo si existe', async () => {
    const { crear, datos, cuerpos, comunidades, consultas } = await entorno();
    const { id } = await crear.ejecutar(datos);
    await expect(
      new EditarCuerpoAgua(cuerpos, comunidades, consultas).ejecutar(id, { comunidadId: 'nope' }),
    ).rejects.toThrow(NoEncontradoError);
  });

  it('activo=false da de baja y activo=true reactiva', async () => {
    const { crear, datos, cuerpos, comunidades, consultas } = await entorno();
    const { id } = await crear.ejecutar(datos);
    const editar = new EditarCuerpoAgua(cuerpos, comunidades, consultas);
    expect((await editar.ejecutar(id, { activo: false })).activo).toBe(false);
    expect((await editar.ejecutar(id, { activo: true })).activo).toBe(true);
  });

  it('falla si el cuerpo de agua no existe', async () => {
    const { cuerpos, comunidades, consultas } = await entorno();
    await expect(
      new EditarCuerpoAgua(cuerpos, comunidades, consultas).ejecutar('nope', {}),
    ).rejects.toThrow(NoEncontradoError);
  });
});

describe('DarDeBajaCuerpoAgua y consultas', () => {
  it('la baja es lógica: no se borra y deja de listarse por defecto', async () => {
    const { crear, datos, cuerpos, consultas } = await entorno();
    const { id } = await crear.ejecutar(datos);
    await new DarDeBajaCuerpoAgua(cuerpos).ejecutar(id);

    expect(cuerpos.datos.get(id)?.activo).toBe(false);
    expect(await new ListarCuerposAgua(consultas).ejecutar()).toHaveLength(0);
    expect(await new ListarCuerposAgua(consultas).ejecutar({ incluirInactivos: true })).toHaveLength(1);
  });

  it('falla si no existe', async () => {
    const { cuerpos } = await entorno();
    await expect(new DarDeBajaCuerpoAgua(cuerpos).ejecutar('nope')).rejects.toThrow(NoEncontradoError);
  });
});

describe('Consulta pública', () => {
  it('solo lista cuerpos activos y expone la imagen principal', async () => {
    const { crear, datos, cuerpos, medios, consultas } = await entorno();
    const a = await crear.ejecutar(datos);
    const b = await crear.ejecutar({ ...datos, nombre: 'Río Seco' });
    await medios.guardar(Medio.crear(a.id, TipoMedio.IMAGEN, '/media/a.jpg'));
    await new DarDeBajaCuerpoAgua(cuerpos).ejecutar(b.id);

    const lista = await new ListarCuerposPublicos(consultas).ejecutar();
    expect(lista.map((c) => c.nombre)).toEqual(['Laguna Azul']);
    expect(lista[0].imagenPrincipal).toBe('/media/a.jpg');
  });

  it('un cuerpo dado de baja se trata como inexistente', async () => {
    const { crear, datos, cuerpos, consultas } = await entorno();
    const { id } = await crear.ejecutar(datos);
    const obtener = new ObtenerCuerpoPublico(consultas);
    expect((await obtener.ejecutar(id)).nombre).toBe('Laguna Azul');
    await new DarDeBajaCuerpoAgua(cuerpos).ejecutar(id);
    await expect(obtener.ejecutar(id)).rejects.toThrow(NoEncontradoError);
  });
});
