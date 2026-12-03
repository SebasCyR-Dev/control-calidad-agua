import { randomUUID } from 'node:crypto';
import { ValidacionError } from './errores';

const DESCRIPCION_MAX = 1_000;
const ASIGNADOS_MAX = 50;
const FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Fecha calendario 'YYYY-MM-DD' real (rechaza 2026-02-31). */
export function validarFechaIso(valor: string, campo = 'La fecha'): string {
  const fecha = new Date(`${valor}T00:00:00Z`);
  if (!FECHA_ISO.test(valor ?? '') || Number.isNaN(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== valor) {
    throw new ValidacionError(`${campo} debe tener formato AAAA-MM-DD y ser válida`);
  }
  return valor;
}

/** La fecha final no puede ser anterior a la inicial (las fechas ISO se comparan como texto). */
export function validarRangoFechas(fechaInicio: string, fechaFin: string): void {
  validarFechaIso(fechaInicio, 'La fecha de inicio');
  validarFechaIso(fechaFin, 'La fecha final');
  if (fechaFin < fechaInicio) {
    throw new ValidacionError('La fecha final no puede ser anterior a la fecha de inicio');
  }
}

/** Una salida de campo solo se edita o elimina si aún no tiene análisis (muestreos) registrados. */
export function puedeEditarOEliminarSalida(totalMuestreos: number): boolean {
  return totalMuestreos === 0;
}

function asignados(ids: readonly string[], campo: string): string[] {
  const unicos = [...new Set(ids)];
  if (unicos.length === 0) throw new ValidacionError(`La salida de campo necesita al menos ${campo}`);
  if (unicos.length > ASIGNADOS_MAX) {
    throw new ValidacionError(`Una salida de campo admite como máximo ${ASIGNADOS_MAX} asignados por tipo`);
  }
  return unicos;
}

function descripcion(valor: string): string {
  const texto = (valor ?? '').trim();
  if (!texto) throw new ValidacionError('La descripción es obligatoria');
  if (texto.length > DESCRIPCION_MAX) {
    throw new ValidacionError(`La descripción no puede superar ${DESCRIPCION_MAX} caracteres`);
  }
  return texto;
}

export interface SalidaCampoProps {
  id: string;
  descripcion: string;
  fechaInicio: string;
  fechaFin: string;
  tecnicoIds: readonly string[];
  cuerpoAguaIds: readonly string[];
  creadoPor: string;
  createdAt: Date;
}

export interface DatosNuevaSalida {
  descripcion: string;
  fechaInicio: string;
  fechaFin: string;
  tecnicoIds: readonly string[];
  cuerpoAguaIds: readonly string[];
  creadoPor: string;
}

export type CambiosSalida = Partial<Omit<DatosNuevaSalida, 'creadoPor'>>;

/** Salida de campo programada: rango de fechas, técnicos responsables y cuerpos de agua a evaluar. */
export class SalidaCampo {
  private constructor(private readonly props: SalidaCampoProps) {}

  static crear(datos: DatosNuevaSalida): SalidaCampo {
    validarRangoFechas(datos.fechaInicio, datos.fechaFin);
    return new SalidaCampo({
      id: randomUUID(),
      descripcion: descripcion(datos.descripcion),
      fechaInicio: datos.fechaInicio,
      fechaFin: datos.fechaFin,
      tecnicoIds: asignados(datos.tecnicoIds, 'un técnico'),
      cuerpoAguaIds: asignados(datos.cuerpoAguaIds, 'un cuerpo de agua'),
      creadoPor: datos.creadoPor,
      createdAt: new Date(),
    });
  }

  static reconstruir(props: SalidaCampoProps): SalidaCampo {
    return new SalidaCampo(props);
  }

  editar(cambios: CambiosSalida): SalidaCampo {
    const p = this.props;
    const fechaInicio = cambios.fechaInicio ?? p.fechaInicio;
    const fechaFin = cambios.fechaFin ?? p.fechaFin;
    validarRangoFechas(fechaInicio, fechaFin);
    return new SalidaCampo({
      ...p,
      descripcion: cambios.descripcion !== undefined ? descripcion(cambios.descripcion) : p.descripcion,
      fechaInicio,
      fechaFin,
      tecnicoIds: cambios.tecnicoIds ? asignados(cambios.tecnicoIds, 'un técnico') : p.tecnicoIds,
      cuerpoAguaIds: cambios.cuerpoAguaIds
        ? asignados(cambios.cuerpoAguaIds, 'un cuerpo de agua')
        : p.cuerpoAguaIds,
    });
  }

  /** Un técnico solo puede registrar muestreos en salidas a las que fue asignado. */
  tecnicoEstaAsignado(tecnicoId: string): boolean {
    return this.props.tecnicoIds.includes(tecnicoId);
  }

  incluyeCuerpoAgua(cuerpoAguaId: string): boolean {
    return this.props.cuerpoAguaIds.includes(cuerpoAguaId);
  }

  get id() { return this.props.id; }
  get descripcion() { return this.props.descripcion; }
  get fechaInicio() { return this.props.fechaInicio; }
  get fechaFin() { return this.props.fechaFin; }
  get tecnicoIds() { return this.props.tecnicoIds; }
  get cuerpoAguaIds() { return this.props.cuerpoAguaIds; }
  get creadoPor() { return this.props.creadoPor; }
  get createdAt() { return this.props.createdAt; }
}
