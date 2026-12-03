/**
 * Errores del dominio. No conocen HTTP: la infraestructura los traduce
 * (NoEncontrado → 404, DependenciaNoDisponible → 503).
 */
export abstract class ErrorDeDominio extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = new.target.name;
  }
}

export class NoEncontradoError extends ErrorDeDominio {}
/** Un microservicio del que depende la respuesta no está disponible. */
export class DependenciaNoDisponibleError extends ErrorDeDominio {}
