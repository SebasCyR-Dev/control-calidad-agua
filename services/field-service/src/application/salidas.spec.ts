import { ConflictoError, NoAutorizadoError, NoEncontradoError, ValidacionError } from '../domain/errores';
import { Muestreo } from '../domain/muestreo';
import { Rol } from '../domain/rol';
import {
  CrearSalidaCampo,
  EditarSalidaCampo,
  EliminarSalidaCampo,
  ListarSalidasCampo,
  ObtenerSalidaCampo,
} from './salidas';
import { crearEntorno, cuerpoRef } from './testing/en-memoria';

const datos = {
  descripcion: 'Monitoreo mensual',
  fechaInicio: '2026-05-01',
  fechaFin: '2026-05-03',
  tecnicoIds: ['t1'],
  cuerpoAguaIds: ['c1'],
};
const admin = { id: 'a1', rol: Rol.ADMIN };
const tecnico = (id: string) => ({ id, rol: Rol.TECNICO });

function preparar() {
  const e = crearEntorno();
  return {
    ...e,
    crear: new CrearSalidaCampo(e.salidas, e.geo, e.usuarios, e.vistas),
    editar: new EditarSalidaCampo(e.salidas, e.muestreos, e.geo, e.usuarios, e.vistas),
    eliminar: new EliminarSalidaCampo(e.salidas, e.muestreos),
    listar: new ListarSalidasCampo(e.salidas, e.muestreos, e.geo, e.vistas),
    obtener: new ObtenerSalidaCampo(e.salidas, e.muestreos, e.vistas),
  };
}

describe('CrearSalidaCampo', () => {
  it('crea la salida y devuelve la vista con nombres de técnicos y cuerpos de agua', async () => {
    const { crear, salidas } = preparar();
    const vista = await crear.ejecutar(datos, 'a1');
    expect(salidas.datos.size).toBe(1);
    expect(vista.tecnicos).toEqual([{ id: 't1', nombre: 'Tec Uno', activo: true }]);
    expect(vista.cuerposAgua[0]).toMatchObject({ id: 'c1', nombre: 'Río Piraí' });
    expect(vista.editable).toBe(true);
    expect(vista.creadoPor).toBe('a1');
  });

  it.each([
    ['técnico inexistente', { tecnicoIds: ['nadie'] }],
    ['técnico dado de baja', { tecnicoIds: ['t-baja'] }],
    ['un administrador no es técnico', { tecnicoIds: ['a1'] }],
    ['cuerpo de agua inexistente', { cuerpoAguaIds: ['zzz'] }],
  ])('rechaza: %s', async (_caso, cambio) => {
    const { crear, salidas } = preparar();
    await expect(crear.ejecutar({ ...datos, ...cambio }, 'a1')).rejects.toThrow(ValidacionError);
    expect(salidas.datos.size).toBe(0);
  });

  it('rechaza un cuerpo de agua dado de baja', async () => {
    const { crear, geo } = preparar();
    geo.cuerpos.push(cuerpoRef('c-baja', 'Seco', { activo: false }));
    await expect(crear.ejecutar({ ...datos, cuerpoAguaIds: ['c-baja'] }, 'a1')).rejects.toThrow(ValidacionError);
  });

  it('rechaza fechas inválidas antes de consultar otros servicios', async () => {
    const { crear, geo } = preparar();
    geo.caido = true; // si intentara consultar geo, fallaría con otro error
    await expect(crear.ejecutar({ ...datos, fechaFin: '2026-04-01' }, 'a1')).rejects.toThrow(ValidacionError);
  });
});

describe('EditarSalidaCampo y EliminarSalidaCampo', () => {
  it('permiten cambios mientras no haya muestreos', async () => {
    const { crear, editar, eliminar, salidas } = preparar();
    const { id } = await crear.ejecutar(datos, 'a1');
    const editada = await editar.ejecutar(id, { descripcion: 'Nueva descripción', cuerpoAguaIds: ['c1', 'c2'] });
    expect(editada.descripcion).toBe('Nueva descripción');
    expect(editada.cuerposAgua).toHaveLength(2);
    await eliminar.ejecutar(id);
    expect(salidas.datos.size).toBe(0);
  });

  it('se bloquean cuando ya hay análisis registrados (409)', async () => {
    const { crear, editar, eliminar, muestreos } = preparar();
    const { id } = await crear.ejecutar(datos, 'a1');
    await muestreos.guardar(Muestreo.turbidez({ salidaId: id, cuerpoAguaId: 'c1', tecnicoId: 't1', ntu: 3 }));
    await expect(editar.ejecutar(id, { descripcion: 'x' })).rejects.toThrow(ConflictoError);
    await expect(eliminar.ejecutar(id)).rejects.toThrow(ConflictoError);
  });

  it('al reasignar valida los nuevos técnicos', async () => {
    const { crear, editar } = preparar();
    const { id } = await crear.ejecutar(datos, 'a1');
    await expect(editar.ejecutar(id, { tecnicoIds: ['t-baja'] })).rejects.toThrow(ValidacionError);
  });

  it('fallan con 404 si la salida no existe', async () => {
    const { editar, eliminar } = preparar();
    await expect(editar.ejecutar('nope', {})).rejects.toThrow(NoEncontradoError);
    await expect(eliminar.ejecutar('nope')).rejects.toThrow(NoEncontradoError);
  });
});

describe('ListarSalidasCampo', () => {
  async function conDosSalidas() {
    const p = preparar();
    await p.crear.ejecutar(datos, 'a1'); // t1 + c1
    await p.crear.ejecutar({ ...datos, tecnicoIds: ['t2'], cuerpoAguaIds: ['c2'] }, 'a1'); // t2 + c2
    return p;
  }

  it('el administrador ve todas', async () => {
    const { listar } = await conDosSalidas();
    expect(await listar.ejecutar(admin)).toHaveLength(2);
  });

  it('el técnico solo ve las suyas e ignora el filtro de otro técnico', async () => {
    const { listar, salidas } = await conDosSalidas();
    const r = await listar.ejecutar(tecnico('t1'), { tecnicoId: 't2' });
    expect(r).toHaveLength(1);
    expect(r[0].tecnicos[0].id).toBe('t1');
    expect(salidas.filtrosRecibidos?.tecnicoId).toBe('t1');
  });

  it('el administrador filtra por técnico', async () => {
    const { listar } = await conDosSalidas();
    expect(await listar.ejecutar(admin, { tecnicoId: 't2' })).toHaveLength(1);
  });

  it('filtra por cuerpo de agua', async () => {
    const { listar } = await conDosSalidas();
    const r = await listar.ejecutar(admin, { cuerpoAguaId: 'c2' });
    expect(r.map((s) => s.cuerposAgua[0].id)).toEqual(['c2']);
  });

  it('filtra por departamento resolviendo sus cuerpos de agua en geo-service', async () => {
    const { listar, geo } = await conDosSalidas();
    geo.cuerpos.push(cuerpoRef('c3', 'Del Beni', { departamento: { id: 'dep-beni', nombre: 'Beni' } }));
    expect(await listar.ejecutar(admin, { departamentoId: 'dep-1' })).toHaveLength(2);
    expect(await listar.ejecutar(admin, { departamentoId: 'dep-beni' })).toHaveLength(0);
    expect(await listar.ejecutar(admin, { departamentoId: 'dep-sin-cuerpos' })).toHaveLength(0);
  });

  it('combina departamento y cuerpo de agua (intersección)', async () => {
    const { listar } = await conDosSalidas();
    const r = await listar.ejecutar(admin, { departamentoId: 'dep-1', cuerpoAguaId: 'c1' });
    expect(r).toHaveLength(1);
  });

  it('marca como no editable la salida con muestreos y rechaza fechas inválidas', async () => {
    const { listar, muestreos, salidas } = await conDosSalidas();
    const [primera] = [...salidas.datos.values()];
    await muestreos.guardar(Muestreo.turbidez({ salidaId: primera.id, cuerpoAguaId: 'c1', tecnicoId: 't1', ntu: 3 }));
    const r = await listar.ejecutar(admin);
    expect(r.find((s) => s.id === primera.id)).toMatchObject({ totalMuestreos: 1, editable: false });
    await expect(listar.ejecutar(admin, { desde: '31/12/2026' })).rejects.toThrow(ValidacionError);
  });
});

describe('ObtenerSalidaCampo', () => {
  it('devuelve el detalle con los muestreos', async () => {
    const { crear, obtener, muestreos } = preparar();
    const { id } = await crear.ejecutar(datos, 'a1');
    await muestreos.guardar(Muestreo.turbidez({ salidaId: id, cuerpoAguaId: 'c1', tecnicoId: 't1', ntu: 3 }));
    const detalle = await obtener.ejecutar(admin, id);
    expect(detalle.muestreos).toHaveLength(1);
    expect(detalle.muestreos[0]).toMatchObject({ tecnico: { nombre: 'Tec Uno' }, cuerpoAgua: { nombre: 'Río Piraí' } });
  });

  it('un técnico no asignado recibe 403; uno asignado puede verla', async () => {
    const { crear, obtener } = preparar();
    const { id } = await crear.ejecutar(datos, 'a1');
    await expect(obtener.ejecutar(tecnico('t2'), id)).rejects.toThrow(NoAutorizadoError);
    await expect(obtener.ejecutar(tecnico('t1'), id)).resolves.toBeDefined();
  });

  it('404 si no existe', async () => {
    const { obtener } = preparar();
    await expect(obtener.ejecutar(admin, 'nope')).rejects.toThrow(NoEncontradoError);
  });
});
