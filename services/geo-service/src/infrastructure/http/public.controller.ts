import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ListarCuerposPublicos, ObtenerCuerpoPublico } from '../../application/publico';

/**
 * Lectura pública, sin autenticación. IMPORTANTE: el gateway NO enruta /public hacia afuera;
 * solo lo consume por red interna para componer la página pública (con el estado de turbidez).
 */
@Controller('public/cuerpos-agua')
export class PublicController {
  constructor(
    private readonly listar: ListarCuerposPublicos,
    private readonly obtener: ObtenerCuerpoPublico,
  ) {}

  @Get()
  obtenerTodos() {
    return this.listar.ejecutar();
  }

  @Get(':id')
  obtenerUno(@Param('id', ParseUUIDPipe) id: string) {
    return this.obtener.ejecutar(id);
  }
}
