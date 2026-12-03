import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsUUID } from 'class-validator';
import { ObtenerUsuariosPorIds } from '../../application/referencias';
import { InternalApiKeyGuard } from '../security/internal-api-key.guard';

class UsuariosPorIdsQuery {
  @Transform(({ value }) => (typeof value === 'string' ? value.split(',').filter(Boolean) : value))
  @IsArray() @ArrayMaxSize(200) @IsUUID('all', { each: true })
  ids: string[];
}

/** Solo red interna: el gateway NO enruta /internal hacia afuera. */
@Controller('internal/usuarios')
@UseGuards(InternalApiKeyGuard)
export class InternalController {
  constructor(private readonly obtenerPorIds: ObtenerUsuariosPorIds) {}

  @Get()
  porIds(@Query() q: UsuariosPorIdsQuery) {
    return this.obtenerPorIds.ejecutar(q.ids);
  }
}
