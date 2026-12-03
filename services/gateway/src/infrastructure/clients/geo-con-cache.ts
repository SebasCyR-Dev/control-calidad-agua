import { CuerpoAguaGeo, DetalleGeo } from '../../domain/publico';
import { CatalogoGeograficoPublico } from '../../domain/puertos';

/**
 * Patrón Decorator: envuelve cualquier CatalogoGeograficoPublico y guarda el listado unos segundos.
 * La página pública recibe mucho tráfico de lectura y el catálogo cambia poco.
 * - Las peticiones simultáneas comparten una sola consulta a geo-service.
 * - Los errores NO se guardan en caché.
 */
export class GeoConCache extends CatalogoGeograficoPublico {
  private guardado?: { vence: number; datos: Promise<CuerpoAguaGeo[]> };

  constructor(
    private readonly interno: CatalogoGeograficoPublico,
    private readonly ttlMs = 10_000,
    private readonly ahora: () => number = Date.now,
  ) {
    super();
  }

  listar(): Promise<CuerpoAguaGeo[]> {
    if (this.guardado && this.ahora() < this.guardado.vence) return this.guardado.datos;

    const datos = this.interno.listar();
    const entrada = { vence: this.ahora() + this.ttlMs, datos };
    this.guardado = entrada;
    datos.catch(() => {
      if (this.guardado === entrada) this.guardado = undefined; // no cachear fallos
    });
    return datos;
  }

  obtener(id: string): Promise<DetalleGeo | null> {
    return this.interno.obtener(id); // el detalle se pide siempre fresco
  }
}
