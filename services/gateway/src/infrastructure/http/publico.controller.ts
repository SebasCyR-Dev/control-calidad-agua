import { Controller, Get, Header, Param, ParseUUIDPipe } from '@nestjs/common';
import { ListarCuerposAguaPublicos, ObtenerCuerpoAguaPublico } from '../../application/publico';

/**
 * Página pública: lectura libre, sin autenticación. Compone datos de geo-service y field-service.
 * Cache-Control permite que Caddy/el navegador reutilicen la respuesta unos segundos.
 */
@Controller('public/cuerpos-agua')
export class PublicoController {
  constructor(
    private readonly listar: ListarCuerposAguaPublicos,
    private readonly obtener: ObtenerCuerpoAguaPublico,
  ) {}

  @Get()
  @Header('Cache-Control', 'public, max-age=10')
  obtenerTodos() {
    return this.listar.ejecutar();
  }

  @Get(':id')
  @Header('Cache-Control', 'public, max-age=10')
  obtenerUno(@Param('id', ParseUUIDPipe) id: string) {
    return this.obtener.ejecutar(id);
  }
}
