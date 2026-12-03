import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ListarCuerposAgua } from '../../application/cuerpos-agua';
import { InternalApiKeyGuard } from '../security/internal-api-key.guard';
import { ListarCuerposAguaQuery } from './cuerpos-agua.dto';

/**
 * Consulta entre microservicios (field-service resuelve ids → nombre, comunidad, departamento).
 * Incluye cuerpos dados de baja porque el historial de muestreos los sigue referenciando.
 * Solo red interna: el gateway NO enruta /internal hacia afuera.
 */
@Controller('internal/cuerpos-agua')
@UseGuards(InternalApiKeyGuard)
export class InternalController {
  constructor(private readonly listar: ListarCuerposAgua) {}

  @Get()
  obtener(@Query() q: ListarCuerposAguaQuery) {
    const { inactivos, ...filtros } = q;
    return this.listar.ejecutar({ ...filtros, incluirInactivos: inactivos });
  }
}
