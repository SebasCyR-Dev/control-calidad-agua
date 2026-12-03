/**
 * Errores del dominio. No conocen HTTP: la infraestructura los traduce
 * (Validacion → 400, NoAutorizado → 403, NoEncontrado → 404, Conflicto → 409,
 * DependenciaNoDisponible → 503).
 */
export abstract class ErrorDeDominio extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = new.target.name;
  }
}

export class ValidacionError extends ErrorDeDominio {}
export class NoAutorizadoError extends ErrorDeDominio {}
export class NoEncontradoError extends ErrorDeDominio {}
export class ConflictoError extends ErrorDeDominio {}
/** Otro microservicio (auth o geo) no respondió o devolvió un error. */
export class DependenciaNoDisponibleError extends ErrorDeDominio {}
