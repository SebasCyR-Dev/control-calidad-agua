import { NoEncontradoError } from '../domain/errores';
import { CuerpoAguaConsultas, CuerpoAguaDetalle, CuerpoAguaResumen } from '../domain/puertos';

/** Catálogo público: solo cuerpos de agua activos. El estado (turbidez) lo agrega el gateway. */
export class ListarCuerposPublicos {
  constructor(private readonly consultas: CuerpoAguaConsultas) {}
  ejecutar(): Promise<CuerpoAguaResumen[]> {
    return this.consultas.listar({ incluirInactivos: false });
  }
}

export class ObtenerCuerpoPublico {
  constructor(private readonly consultas: CuerpoAguaConsultas) {}
  async ejecutar(id: string): Promise<CuerpoAguaDetalle> {
    const detalle = await this.consultas.obtener(id);
    // Un cuerpo dado de baja se comporta como inexistente para el público.
    if (!detalle || !detalle.activo) throw new NoEncontradoError('Cuerpo de agua no encontrado');
    return detalle;
  }
}
