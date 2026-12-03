import { ValidacionError } from './errores';

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72; // bcrypt solo considera los primeros 72 bytes
const NOMBRE_MAX = 100;
const EMAIL_MAX = 254;
const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizarEmail(valor: string): string {
  const email = (valor ?? '').trim().toLowerCase();
  if (!email || email.length > EMAIL_MAX || !FORMATO_EMAIL.test(email)) {
    throw new ValidacionError('El correo electrónico no es válido');
  }
  return email;
}

export function normalizarNombre(valor: string): string {
  const nombre = (valor ?? '').trim();
  if (!nombre) throw new ValidacionError('El nombre es obligatorio');
  if (nombre.length > NOMBRE_MAX) {
    throw new ValidacionError(`El nombre no puede superar ${NOMBRE_MAX} caracteres`);
  }
  return nombre;
}

export function validarPassword(plano: string): void {
  if (typeof plano !== 'string' || plano.length < PASSWORD_MIN || plano.length > PASSWORD_MAX) {
    throw new ValidacionError(
      `La contraseña debe tener entre ${PASSWORD_MIN} y ${PASSWORD_MAX} caracteres`,
    );
  }
}
