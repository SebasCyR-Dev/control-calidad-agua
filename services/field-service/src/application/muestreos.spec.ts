import { ConflictoError, NoAutorizadoError, NoEncontradoError, ValidacionError } from '../domain/errores';
import { EstadoMuestreo, TipoMuestreo } from '../domain/muestreo';
import { Rol } from '../domain/rol';
import {
  AgregarMedioMuestreo,
  EliminarMedioMuestreo,
  EliminarMuestreo,
  ListarMuestreosPendientes,
  PublicarMuestreo,
  RegistrarMuestreo,
} from './muestreos';
import { CrearSalidaCampo } from './salidas';
import { crearEntorno } from './testing/en-memoria';

const admin = { id: 'a1', rol: Rol.ADMIN };
const tecnico = (id: string) => ({ id, rol: Rol.TECNICO });
const foto = { rutaTemporal: '/tmp/x', mimetype: 'image/jpeg', tamano: 2048 };

async function preparar() {
  const e = crearEntorno();
  const salida = await new CrearSalidaCampo(e.salidas, e.geo, e.usuarios, e.vistas).ejecutar(
    {
      descripcion: 'Monitoreo',
      fechaInicio: '2026-05-01',
      fechaFin: '2026-05-03',
      tecnicoIds: ['t1'],
      cuerpoAguaIds: ['c1'],
    },
    'a1',
  );
  return {
    ...e,
    salida,
    registrar: new RegistrarMuestreo(e.salidas, e.muestreos, e.vistas),
    publicar: new PublicarMuestreo(e.muestreos, e.vistas),
    eliminar: new EliminarMuestreo(e.muestreos, e.medios, e.almacen),
    agregarMedio: new AgregarMedioMuestreo(e.muestreos, e.medios, e.almacen),
    quitarMedio: new EliminarMedioMuestreo(e.muestreos, e.medios, e.almacen),
  };
}

describe('RegistrarMuestreo', () => {
  it('registra turbidez como borrador, clasificada y con nombres', async () => {
    const { registrar, salida, muestreos } = await preparar();
    const v = await registrar.ejecutar(salida.id, { cuerpoAguaId: 'c1', tipo: TipoMuestreo.TURBIDEZ, ntu: 12 }, 't1');
    expect(v.estado).toBe(EstadoMuestreo.BORRADOR);
    expect(v.resultado).toMatchObject({ ntu: 12, clasificacion: 'TURBIA' });
    expect(v.tecnico.nombre).toBe('Tec Uno');
    expect(muestreos.datos.size).toBe(1);
  });

  it('registra caudal con el ejemplo del enunciado', async () => {
    const { registrar, salida } = await preparar();
    const v = await registrar.ejecutar(
      salida.id,
      { cuerpoAguaId: 'c1', tipo: TipoMuestreo.CAUDAL, ancho: 5, profundidadMedia: 1.5, velocidad: 0.8 },
      't1',
    );
    expect(v.resultado).toMatchObject({ area: 7.5, caudal: 6 });
  });

  it('un técnico no asignado a la salida recibe 403', async () => {
    const { registrar, salida } = await preparar();
    await expect(
      registrar.ejecutar(salida.id, { cuerpoAguaId: 'c1', tipo: TipoMuestreo.TURBIDEZ, ntu: 1 }, 't2'),
    ).rejects.toThrow(NoAutorizadoError);
  });

  it('rechaza un cuerpo de agua que no forma parte de la salida', async () => {
    const { registrar, salida } = await preparar();
    await expect(
      registrar.ejecutar(salida.id, { cuerpoAguaId: 'c2', tipo: TipoMuestreo.TURBIDEZ, ntu: 1 }, 't1'),
    ).rejects.toThrow(ValidacionError);
  });

  it('exige los datos propios de cada tipo', async () => {
    const { registrar, salida } = await preparar();
    await expect(registrar.ejecutar(salida.id, { cuerpoAguaId: 'c1', tipo: TipoMuestreo.TURBIDEZ }, 't1')).rejects.toThrow(
      /ntu/,
    );
    await expect(
      registrar.ejecutar(salida.id, { cuerpoAguaId: 'c1', tipo: TipoMuestreo.CAUDAL, ancho: 5 }, 't1'),
    ).rejects.toThrow(/profundidad/);
    await expect(
      registrar.ejecutar(salida.id, { cuerpoAguaId: 'c1', tipo: 'PH' as TipoMuestreo }, 't1'),
    ).rejects.toThrow(ValidacionError);
  });

  it.each([
    [TipoMuestreo.PH, 7.2, { valor: 7.2, clasificacion: 'ADECUADA' }],
    [TipoMuestreo.PH, 5.1, { valor: 5.1, clasificacion: 'ACIDA' }],
    [TipoMuestreo.OXIGENO_DISUELTO, 8.1, { valor: 8.1, clasificacion: 'BUENO' }],
    [TipoMuestreo.OXIGENO_DISUELTO, 1.2, { valor: 1.2, clasificacion: 'CRITICO' }],
    [TipoMuestreo.TEMPERATURA, 16.5, { valor: 16.5 }],
  ])('registra %s = %p', async (tipo, valor, esperado) => {
    const { registrar, salida } = await preparar();
    const v = await registrar.ejecutar(salida.id, { cuerpoAguaId: 'c1', tipo, valor }, 't1');
    expect(v.estado).toBe(EstadoMuestreo.BORRADOR);
    expect(v.tipo).toBe(tipo);
    expect(v.resultado).toMatchObject(esperado);
  });

  it('los parámetros exigen su valor y lo validan', async () => {
    const { registrar, salida } = await preparar();
    await expect(
      registrar.ejecutar(salida.id, { cuerpoAguaId: 'c1', tipo: TipoMuestreo.PH }, 't1'),
    ).rejects.toThrow(/pH/);
    await expect(
      registrar.ejecutar(salida.id, { cuerpoAguaId: 'c1', tipo: TipoMuestreo.PH, valor: 20 }, 't1'),
    ).rejects.toThrow(ValidacionError);
  });

  it('404 si la salida no existe', async () => {
    const { registrar } = await preparar();
    await expect(
      registrar.ejecutar('nope', { cuerpoAguaId: 'c1', tipo: TipoMuestreo.TURBIDEZ, ntu: 1 }, 't1'),
    ).rejects.toThrow(NoEncontradoError);
  });
});

describe('PublicarMuestreo', () => {
  it('el administrador publica y queda registrado quién y cuándo', async () => {
    const { registrar, publicar, salida } = await preparar();
    const { id } = await registrar.ejecutar(salida.id, { cuerpoAguaId: 'c1', tipo: TipoMuestreo.TURBIDEZ, ntu: 2 }, 't1');
    const v = await publicar.ejecutar(id, 'a1');
    expect(v.estado).toBe(EstadoMuestreo.PUBLICADO);
    expect(v.publicadoPor).toBe('a1');
  });

  it('no se publica dos veces (409) y 404 si no existe', async () => {
    const { registrar, publicar, salida } = await preparar();
    const { id } = await registrar.ejecutar(salida.id, { cuerpoAguaId: 'c1', tipo: TipoMuestreo.TURBIDEZ, ntu: 2 }, 't1');
    await publicar.ejecutar(id, 'a1');
    await expect(publicar.ejecutar(id, 'a1')).rejects.toThrow(ConflictoError);
    await expect(publicar.ejecutar('nope', 'a1')).rejects.toThrow(NoEncontradoError);
  });
});

describe('ListarMuestreosPendientes', () => {
  it('lista solo los borradores, con datos de la salida, del más reciente al más antiguo', async () => {
    const { registrar, publicar, salida, muestreos, salidas, vistas } = await preparar();
    const a = await registrar.ejecutar(salida.id, { cuerpoAguaId: 'c1', tipo: TipoMuestreo.TURBIDEZ, ntu: 2 }, 't1');
    const b = await registrar.ejecutar(salida.id, { cuerpoAguaId: 'c1', tipo: TipoMuestreo.TURBIDEZ, ntu: 7 }, 't1');
    const c = await registrar.ejecutar(salida.id, { cuerpoAguaId: 'c1', tipo: TipoMuestreo.TURBIDEZ, ntu: 9 }, 't1');
    await publicar.ejecutar(c.id, 'a1');

    const lista = await new ListarMuestreosPendientes(muestreos, salidas, vistas).ejecutar();

    expect(lista.map((m) => m.id).sort()).toEqual([a.id, b.id].sort());
    expect(lista[0].salida).toMatchObject({ id: salida.id, descripcion: 'Monitoreo' });
    expect(lista[0].tecnico.nombre).toBe('Tec Uno');
    expect(lista.every((m) => m.estado === EstadoMuestreo.BORRADOR)).toBe(true);
  });

  it('devuelve una lista vacía si no hay nada pendiente', async () => {
    const { muestreos, salidas, vistas } = await preparar();
    expect(await new ListarMuestreosPendientes(muestreos, salidas, vistas).ejecutar()).toEqual([]);
  });
});

describe('EliminarMuestreo', () => {
  async function conBorrador() {
    const p = await preparar();
    const m = await p.registrar.ejecutar(p.salida.id, { cuerpoAguaId: 'c1', tipo: TipoMuestreo.TURBIDEZ, ntu: 2 }, 't1');
    return { ...p, id: m.id };
  }

  it('el dueño elimina su borrador y se borran también sus archivos', async () => {
    const { eliminar, agregarMedio, id, muestreos, almacen } = await conBorrador();
    const medio = await agregarMedio.ejecutar('t1', id, foto);
    await eliminar.ejecutar(tecnico('t1'), id);
    expect(muestreos.datos.size).toBe(0);
    expect(almacen.eliminados).toContain(medio.url);
  });

  it('el administrador también puede; otro técnico no (403)', async () => {
    const { eliminar, id } = await conBorrador();
    await expect(eliminar.ejecutar(tecnico('t2'), id)).rejects.toThrow(NoAutorizadoError);
    await expect(eliminar.ejecutar(admin, id)).resolves.toBeUndefined();
  });

  it('un muestreo publicado no se puede eliminar (409)', async () => {
    const { eliminar, publicar, id } = await conBorrador();
    await publicar.ejecutar(id, 'a1');
    await expect(eliminar.ejecutar(admin, id)).rejects.toThrow(ConflictoError);
  });
});

describe('Evidencias (AgregarMedioMuestreo / EliminarMedioMuestreo)', () => {
  async function conBorrador() {
    const p = await preparar();
    const m = await p.registrar.ejecutar(p.salida.id, { cuerpoAguaId: 'c1', tipo: TipoMuestreo.TURBIDEZ, ntu: 2 }, 't1');
    return { ...p, id: m.id };
  }

  it('el dueño sube una imagen y queda registrada con su tipo', async () => {
    const { agregarMedio, id, medios, almacen } = await conBorrador();
    const medio = await agregarMedio.ejecutar('t1', id, foto);
    expect(medio.tipo).toBe('IMAGEN');
    expect(medio.url).toBe(almacen.guardados[0]);
    expect(medios.datos.size).toBe(1);
  });

  it('rechaza a un técnico ajeno, formatos no permitidos y muestreos publicados', async () => {
    const { agregarMedio, publicar, id, almacen } = await conBorrador();
    await expect(agregarMedio.ejecutar('t2', id, foto)).rejects.toThrow(NoAutorizadoError);
    await expect(agregarMedio.ejecutar('t1', id, { ...foto, mimetype: 'application/pdf' })).rejects.toThrow(
      ValidacionError,
    );
    expect(almacen.guardados).toHaveLength(0);
    await publicar.ejecutar(id, 'a1');
    await expect(agregarMedio.ejecutar('t1', id, foto)).rejects.toThrow(ConflictoError);
  });

  it('si falla la base de datos elimina el archivo ya guardado (sin huérfanos)', async () => {
    const { agregarMedio, id, medios, almacen } = await conBorrador();
    medios.fallarAlGuardar = true;
    await expect(agregarMedio.ejecutar('t1', id, foto)).rejects.toThrow('fallo de base de datos');
    expect(almacen.eliminados).toEqual(almacen.guardados);
  });

  it('quitar un medio borra el registro y el archivo; no se puede por otro muestreo', async () => {
    const { agregarMedio, quitarMedio, id, medios, almacen } = await conBorrador();
    const medio = await agregarMedio.ejecutar('t1', id, foto);
    await expect(quitarMedio.ejecutar(tecnico('t1'), 'otro-muestreo', medio.id)).rejects.toThrow(NoEncontradoError);
    await quitarMedio.ejecutar(tecnico('t1'), id, medio.id);
    expect(medios.datos.size).toBe(0);
    expect(almacen.eliminados).toContain(medio.url);
  });
});
