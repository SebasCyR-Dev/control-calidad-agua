/**
 * Errores del dominio. No conocen HTTP: la infraestructura los traduce
 * (Validacion → 400, NoAutenticado → 401, NoEncontrado → 404, Conflicto → 409).
 */
export abstract class ErrorDeDominio extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = new.target.name;
  }
}

export class ValidacionError extends ErrorDeDominio {}
export class NoAutenticadoError extends ErrorDeDominio {}
export class NoEncontradoError extends ErrorDeDominio {}
export class ConflictoError extends ErrorDeDominio {}
