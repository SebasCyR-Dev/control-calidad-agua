import { Coordenadas } from '../domain/coordenadas';
import { CuerpoAgua, TipoCuerpoAgua } from '../domain/cuerpo-agua';
import { NoEncontradoError, ValidacionError } from '../domain/errores';
import { AgregarMedio, EliminarMedio } from './medios';
import { AlmacenEnMemoria, CuerposAguaEnMemoria, MediosEnMemoria } from './testing/en-memoria';

async function entorno() {
  const cuerpos = new CuerposAguaEnMemoria();
  const medios = new MediosEnMemoria();
  const almacen = new AlmacenEnMemoria();
  const cuerpo = CuerpoAgua.crear({
    comunidadId: 'c',
    nombre: 'Río',
    tipo: TipoCuerpoAgua.RIO,
    ubicacion: Coordenadas.crear(0, 0),
  });
  await cuerpos.guardar(cuerpo);
  return { cuerpos, medios, almacen, cuerpo, agregar: new AgregarMedio(cuerpos, medios, almacen) };
}

const foto = { rutaTemporal: '/tmp/x', mimetype: 'image/jpeg', tamano: 2048 };

describe('AgregarMedio', () => {
  it('guarda el archivo en el almacén y registra el medio con su tipo', async () => {
    const { agregar, cuerpo, medios, almacen } = await entorno();
    const medio = await agregar.ejecutar(cuerpo.id, foto);
    expect(medio.tipo).toBe('IMAGEN');
    expect(medio.url).toBe(almacen.guardados[0]);
    expect(medio.url.endsWith('.jpg')).toBe(true);
    expect(medios.datos.size).toBe(1);
  });

  it('clasifica videos', async () => {
    const { agregar, cuerpo } = await entorno();
    const medio = await agregar.ejecutar(cuerpo.id, { ...foto, mimetype: 'video/mp4' });
    expect(medio.tipo).toBe('VIDEO');
  });

  it('falla si el cuerpo de agua no existe, sin tocar el almacén', async () => {
    const { agregar, almacen } = await entorno();
    await expect(agregar.ejecutar('nope', foto)).rejects.toThrow(NoEncontradoError);
    expect(almacen.guardados).toHaveLength(0);
  });

  it('rechaza formatos no permitidos sin tocar el almacén', async () => {
    const { agregar, cuerpo, almacen } = await entorno();
    await expect(agregar.ejecutar(cuerpo.id, { ...foto, mimetype: 'application/pdf' })).rejects.toThrow(
      ValidacionError,
    );
    expect(almacen.guardados).toHaveLength(0);
  });

  it('si falla la base de datos, elimina el archivo ya guardado (sin huérfanos)', async () => {
    const { agregar, cuerpo, medios, almacen } = await entorno();
    medios.fallarAlGuardar = true;
    await expect(agregar.ejecutar(cuerpo.id, foto)).rejects.toThrow('fallo de base de datos');
    expect(almacen.eliminados).toEqual(almacen.guardados);
  });
});

describe('EliminarMedio', () => {
  it('borra el registro y el archivo', async () => {
    const { agregar, cuerpo, medios, almacen } = await entorno();
    const medio = await agregar.ejecutar(cuerpo.id, foto);
    await new EliminarMedio(medios, almacen).ejecutar(cuerpo.id, medio.id);
    expect(medios.datos.size).toBe(0);
    expect(almacen.eliminados).toContain(medio.url);
  });

  it('no permite borrar un medio a través de otro cuerpo de agua', async () => {
    const { agregar, cuerpo, medios, almacen } = await entorno();
    const medio = await agregar.ejecutar(cuerpo.id, foto);
    await expect(new EliminarMedio(medios, almacen).ejecutar('otro-cuerpo', medio.id)).rejects.toThrow(
      NoEncontradoError,
    );
    expect(medios.datos.size).toBe(1);
  });
});
