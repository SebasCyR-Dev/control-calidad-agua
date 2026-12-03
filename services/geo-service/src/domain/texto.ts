import { ValidacionError } from './errores';

export const NOMBRE_MAX = 120;

/** Nombre obligatorio, sin espacios sobrantes y con longitud acotada. */
export function normalizarNombre(valor: string, campo = 'El nombre'): string {
  const nombre = (valor ?? '').trim();
  if (!nombre) throw new ValidacionError(`${campo} es obligatorio`);
  if (nombre.length > NOMBRE_MAX) {
    throw new ValidacionError(`${campo} no puede superar ${NOMBRE_MAX} caracteres`);
  }
  return nombre;
}

/** Texto libre opcional: vacío se guarda como null. */
export function normalizarTextoOpcional(
  valor: string | null | undefined,
  maximo: number,
  campo: string,
): string | null {
  const texto = (valor ?? '').trim();
  if (!texto) return null;
  if (texto.length > maximo) {
    throw new ValidacionError(`${campo} no puede superar ${maximo} caracteres`);
  }
  return texto;
}
