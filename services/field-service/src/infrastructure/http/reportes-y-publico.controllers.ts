import { Controller, Get, Param, ParseUUIDPipe, Query, UseGuards } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsUUID } from 'class-validator';
import {
  GenerarReporteComunidades,
  ObtenerEstadosPublicos,
  ObtenerHistorialPublico,
} from '../../application/consultas';
import { Rol } from '../../domain/rol';
import { JwtAuthGuard } from '../security/jwt-auth.guard';
import { Roles } from '../security/roles.decorator';
import { RolesGuard } from '../security/roles.guard';
import { ReporteQuery } from './dtos';

@Controller('reportes')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Rol.ADMIN)
export class ReportesController {
  constructor(private readonly reporte: GenerarReporteComunidades) {}

  /** Análisis realizados agrupados por comunidad. */
  @Get('comunidades')
  comunidades(@Query() q: ReporteQuery) {
    return this.reporte.ejecutar(q);
  }
}

class EstadosQuery {
  @Transform(({ value }) => (typeof value === 'string' ? value.split(',').filter(Boolean) : value))
  @IsArray() @ArrayMaxSize(200) @IsUUID('all', { each: true })
  ids: string[];
}

/**
 * Datos publicados, sin autenticación. IMPORTANTE: el gateway NO enruta /public hacia afuera;
 * solo lo consume por red interna para componer la página pública.
 */
@Controller('public')
export class PublicoController {
  constructor(
    private readonly estados: ObtenerEstadosPublicos,
    private readonly historial: ObtenerHistorialPublico,
  ) {}

  @Get('estados')
  obtenerEstados(@Query() q: EstadosQuery) {
    return this.estados.ejecutar(q.ids);
  }

  @Get('cuerpos-agua/:id/historial')
  obtenerHistorial(@Param('id', ParseUUIDPipe) id: string) {
    return this.historial.ejecutar(id);
  }
}
