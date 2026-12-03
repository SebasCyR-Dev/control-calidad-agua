/**
 * Errores del dominio. No conocen HTTP: la capa de infraestructura los traduce
 * (ValidacionError → 400, NoEncontradoError → 404, ConflictoError → 409).
 */
export abstract class ErrorDeDominio extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = new.target.name;
  }
}

export class ValidacionError extends ErrorDeDominio {}
export class NoEncontradoError extends ErrorDeDominio {}
export class ConflictoError extends ErrorDeDominio {}
