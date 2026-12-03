import { ConflictoError, NoEncontradoError, ValidacionError } from '../domain/errores';
import {
  CrearComunidad,
  CrearDepartamento,
  CrearMunicipio,
  EditarDepartamento,
  EditarMunicipio,
  EliminarDepartamento,
  ListarMunicipios,
  SembrarDepartamentos,
} from './localidades';
import { ComunidadesEnMemoria, DepartamentosEnMemoria, MunicipiosEnMemoria } from './testing/en-memoria';

function entorno() {
  const departamentos = new DepartamentosEnMemoria();
  const municipios = new MunicipiosEnMemoria();
  const comunidades = new ComunidadesEnMemoria();
  return { departamentos, municipios, comunidades };
}

describe('Departamentos', () => {
  it('crear guarda con el nombre normalizado', async () => {
    const { departamentos } = entorno();
    const d = await new CrearDepartamento(departamentos).ejecutar({ nombre: '  Beni ' });
    expect(departamentos.datos.get(d.id)?.nombre).toBe('Beni');
  });

  it('crear rechaza nombre vacío', async () => {
    const { departamentos } = entorno();
    await expect(new CrearDepartamento(departamentos).ejecutar({ nombre: ' ' })).rejects.toThrow(
      ValidacionError,
    );
  });

  it('editar renombra; falla si no existe', async () => {
    const { departamentos } = entorno();
    const d = await new CrearDepartamento(departamentos).ejecutar({ nombre: 'Pando' });
    const editado = await new EditarDepartamento(departamentos).ejecutar(d.id, { nombre: 'Pando Norte' });
    expect(editado.nombre).toBe('Pando Norte');
    await expect(new EditarDepartamento(departamentos).ejecutar('nope', {})).rejects.toThrow(
      NoEncontradoError,
    );
  });

  it('eliminar falla si no existe y propaga el conflicto si tiene municipios', async () => {
    const { departamentos } = entorno();
    const d = await new CrearDepartamento(departamentos).ejecutar({ nombre: 'Oruro' });
    await expect(new EliminarDepartamento(departamentos).ejecutar('nope')).rejects.toThrow(NoEncontradoError);
    departamentos.hijos = true;
    await expect(new EliminarDepartamento(departamentos).ejecutar(d.id)).rejects.toThrow(ConflictoError);
  });

  it('sembrar solo carga si la tabla está vacía', async () => {
    const { departamentos } = entorno();
    const sembrar = new SembrarDepartamentos(departamentos);
    expect(await sembrar.ejecutar(['A', 'B'])).toBe(2);
    expect(await sembrar.ejecutar(['C'])).toBe(0);
    expect(departamentos.datos.size).toBe(2);
  });
});

describe('Municipios', () => {
  it('crear exige un departamento existente', async () => {
    const { municipios, departamentos } = entorno();
    await expect(
      new CrearMunicipio(municipios, departamentos).ejecutar({ departamentoId: 'nope', nombre: 'X' }),
    ).rejects.toThrow(NoEncontradoError);
  });

  it('crear y listar filtrando por departamento', async () => {
    const { municipios, departamentos } = entorno();
    const d1 = await new CrearDepartamento(departamentos).ejecutar({ nombre: 'D1' });
    const d2 = await new CrearDepartamento(departamentos).ejecutar({ nombre: 'D2' });
    const crear = new CrearMunicipio(municipios, departamentos);
    await crear.ejecutar({ departamentoId: d1.id, nombre: 'M1' });
    await crear.ejecutar({ departamentoId: d2.id, nombre: 'M2' });
    const lista = await new ListarMunicipios(municipios).ejecutar({ departamentoId: d1.id });
    expect(lista.map((m) => m.nombre)).toEqual(['M1']);
  });

  it('editar valida el nuevo departamento', async () => {
    const { municipios, departamentos } = entorno();
    const d = await new CrearDepartamento(departamentos).ejecutar({ nombre: 'D' });
    const m = await new CrearMunicipio(municipios, departamentos).ejecutar({ departamentoId: d.id, nombre: 'M' });
    await expect(
      new EditarMunicipio(municipios, departamentos).ejecutar(m.id, { departamentoId: 'nope' }),
    ).rejects.toThrow(NoEncontradoError);
  });
});

describe('Comunidades', () => {
  it('crear exige un municipio existente', async () => {
    const { comunidades, municipios } = entorno();
    await expect(
      new CrearComunidad(comunidades, municipios).ejecutar({ municipioId: 'nope', nombre: 'C' }),
    ).rejects.toThrow(NoEncontradoError);
  });
});
