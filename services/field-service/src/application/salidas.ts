import { ConflictoError, NoAutorizadoError, NoEncontradoError, ValidacionError } from '../domain/errores';
import {
  CatalogoGeografico,
  CatalogoUsuarios,
  MuestreoRepositorio,
  SalidaCampoRepositorio,
} from '../domain/puertos';
import { Rol, Solicitante } from '../domain/rol';
import {
  CambiosSalida,
  puedeEditarOEliminarSalida,
  SalidaCampo,
  validarFechaIso,
} from '../domain/salida-campo';
import { ArmadorVistas, SalidaDetalleVista, SalidaVista } from './vistas';

/** Los técnicos deben existir, estar activos y tener rol TECNICO; los cuerpos de agua, existir y estar activos. */
async function verificarAsignaciones(
  usuarios: CatalogoUsuarios,
  geo: CatalogoGeografico,
  tecnicoIds: readonly string[],
  cuerpoAguaIds: readonly string[],
) {
  const [tecnicos, cuerpos] = await Promise.all([
    usuarios.porIds([...tecnicoIds]),
    geo.cuerposAgua({ ids: [...cuerpoAguaIds] }), // por defecto solo cuerpos activos
  ]);

  const validos = new Set(tecnicos.filter((t) => t.activo && t.rol === Rol.TECNICO).map((t) => t.id));
  if (tecnicoIds.some((id) => !validos.has(id))) {
    throw new ValidacionError('Todos los técnicos deben existir, estar activos y tener rol TECNICO');
  }
  const existentes = new Set(cuerpos.map((c) => c.id));
  if (cuerpoAguaIds.some((id) => !existentes.has(id))) {
    throw new ValidacionError('Algún cuerpo de agua no existe o fue dado de baja');
  }
}

async function cargarEditable(
  salidas: SalidaCampoRepositorio,
  muestreos: MuestreoRepositorio,
  id: string,
): Promise<SalidaCampo> {
  const salida = await salidas.buscarPorId(id);
  if (!salida) throw new NoEncontradoError('Salida de campo no encontrada');
  const total = (await muestreos.contarPorSalidas([id])).get(id) ?? 0;
  if (!puedeEditarOEliminarSalida(total)) {
    throw new ConflictoError('La salida ya tiene análisis registrados: no se puede editar ni eliminar');
  }
  return salida;
}

export interface DatosSalida {
  descripcion: string;
  fechaInicio: string;
  fechaFin: string;
  tecnicoIds: string[];
  cuerpoAguaIds: string[];
}

export class CrearSalidaCampo {
  constructor(
    private readonly salidas: SalidaCampoRepositorio,
    private readonly geo: CatalogoGeografico,
    private readonly usuarios: CatalogoUsuarios,
    private readonly vistas: ArmadorVistas,
  ) {}

  async ejecutar(datos: DatosSalida, creadoPor: string): Promise<SalidaVista> {
    const salida = SalidaCampo.crear({ ...datos, creadoPor });
    await verificarAsignaciones(this.usuarios, this.geo, salida.tecnicoIds, salida.cuerpoAguaIds);
    await this.salidas.guardar(salida);
    return (await this.vistas.salidas([salida], new Map()))[0];
  }
}

export class EditarSalidaCampo {
  constructor(
    private readonly salidas: SalidaCampoRepositorio,
    private readonly muestreos: MuestreoRepositorio,
    private readonly geo: CatalogoGeografico,
    private readonly usuarios: CatalogoUsuarios,
    private readonly vistas: ArmadorVistas,
  ) {}

  async ejecutar(id: string, cambios: CambiosSalida): Promise<SalidaVista> {
    const actual = await cargarEditable(this.salidas, this.muestreos, id);
    const nueva = actual.editar(cambios);
    if (cambios.tecnicoIds || cambios.cuerpoAguaIds) {
      await verificarAsignaciones(this.usuarios, this.geo, nueva.tecnicoIds, nueva.cuerpoAguaIds);
    }
    await this.salidas.guardar(nueva);
    return (await this.vistas.salidas([nueva], new Map()))[0];
  }
}

export class EliminarSalidaCampo {
  constructor(
    private readonly salidas: SalidaCampoRepositorio,
    private readonly muestreos: MuestreoRepositorio,
  ) {}

  async ejecutar(id: string): Promise<void> {
    await cargarEditable(this.salidas, this.muestreos, id);
    await this.salidas.eliminar(id);
  }
}

export interface FiltrosListadoSalidas {
  departamentoId?: string;
  cuerpoAguaId?: string;
  tecnicoId?: string;
  desde?: string;
  hasta?: string;
}

/**
 * ADMIN: ve todas, con filtros por departamento, cuerpo de agua y técnico.
 * TECNICO: solo las salidas donde fue asignado (se ignora cualquier otro filtro de técnico).
 */
export class ListarSalidasCampo {
  constructor(
    private readonly salidas: SalidaCampoRepositorio,
    private readonly muestreos: MuestreoRepositorio,
    private readonly geo: CatalogoGeografico,
    private readonly vistas: ArmadorVistas,
  ) {}

  async ejecutar(solicitante: Solicitante, filtros: FiltrosListadoSalidas = {}): Promise<SalidaVista[]> {
    if (filtros.desde) validarFechaIso(filtros.desde, 'La fecha "desde"');
    if (filtros.hasta) validarFechaIso(filtros.hasta, 'La fecha "hasta"');

    const tecnicoId = solicitante.rol === Rol.TECNICO ? solicitante.id : filtros.tecnicoId;

    let cuerpoAguaIds: string[] | undefined;
    if (filtros.departamentoId) {
      const delDepartamento = await this.geo.cuerposAgua({
        departamentoId: filtros.departamentoId,
        incluirInactivos: true,
      });
      cuerpoAguaIds = delDepartamento.map((c) => c.id);
    }
    if (filtros.cuerpoAguaId) {
      cuerpoAguaIds = cuerpoAguaIds
        ? cuerpoAguaIds.filter((id) => id === filtros.cuerpoAguaId)
        : [filtros.cuerpoAguaId];
    }

    const salidas = await this.salidas.listar({
      tecnicoId,
      cuerpoAguaIds,
      desde: filtros.desde,
      hasta: filtros.hasta,
    });
    const totales = await this.muestreos.contarPorSalidas(salidas.map((s) => s.id));
    return this.vistas.salidas(salidas, totales);
  }
}

export class ObtenerSalidaCampo {
  constructor(
    private readonly salidas: SalidaCampoRepositorio,
    private readonly muestreos: MuestreoRepositorio,
    private readonly vistas: ArmadorVistas,
  ) {}

  async ejecutar(solicitante: Solicitante, id: string): Promise<SalidaDetalleVista> {
    const salida = await this.salidas.buscarPorId(id);
    if (!salida) throw new NoEncontradoError('Salida de campo no encontrada');
    if (solicitante.rol === Rol.TECNICO && !salida.tecnicoEstaAsignado(solicitante.id)) {
      throw new NoAutorizadoError('No estás asignado a esta salida de campo');
    }
    return this.vistas.detalle(salida, await this.muestreos.listarPorSalida(id));
  }
}
