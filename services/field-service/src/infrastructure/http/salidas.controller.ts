import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  CrearSalidaCampo,
  EditarSalidaCampo,
  EliminarSalidaCampo,
  ListarSalidasCampo,
  ObtenerSalidaCampo,
} from '../../application/salidas';
import { RegistrarMuestreo } from '../../application/muestreos';
import { Rol, Solicitante } from '../../domain/rol';
import { CurrentUser } from '../security/current-user.decorator';
import { JwtAuthGuard } from '../security/jwt-auth.guard';
import { Roles } from '../security/roles.decorator';
import { RolesGuard } from '../security/roles.guard';
import {
  CrearSalidaCampoDto,
  EditarSalidaCampoDto,
  ListarSalidasQuery,
  RegistrarMuestreoDto,
} from './dtos';

@Controller('salidas-campo')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SalidasController {
  constructor(
    private readonly crear: CrearSalidaCampo,
    private readonly editar: EditarSalidaCampo,
    private readonly eliminar: EliminarSalidaCampo,
    private readonly listar: ListarSalidasCampo,
    private readonly obtener: ObtenerSalidaCampo,
    private readonly registrarMuestreo: RegistrarMuestreo,
  ) {}

  /** ADMIN: todas (con filtros). TECNICO: solo en las que fue asignado. */
  @Get()
  obtenerTodas(@CurrentUser() quien: Solicitante, @Query() filtros: ListarSalidasQuery) {
    return this.listar.ejecutar(quien, filtros);
  }

  @Get(':id')
  obtenerUna(@CurrentUser() quien: Solicitante, @Param('id', ParseUUIDPipe) id: string) {
    return this.obtener.ejecutar(quien, id);
  }

  @Post() @Roles(Rol.ADMIN)
  crearUna(@CurrentUser() quien: Solicitante, @Body() dto: CrearSalidaCampoDto) {
    return this.crear.ejecutar(dto, quien.id);
  }

  @Patch(':id') @Roles(Rol.ADMIN)
  editarUna(@Param('id', ParseUUIDPipe) id: string, @Body() dto: EditarSalidaCampoDto) {
    return this.editar.ejecutar(id, dto);
  }

  @Delete(':id') @Roles(Rol.ADMIN) @HttpCode(204)
  async eliminarUna(@Param('id', ParseUUIDPipe) id: string) {
    await this.eliminar.ejecutar(id);
  }

  /** El técnico registra un análisis (turbidez o caudal) dentro de la salida. */
  @Post(':id/muestreos') @Roles(Rol.TECNICO)
  registrar(
    @CurrentUser() quien: Solicitante,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RegistrarMuestreoDto,
  ) {
    return this.registrarMuestreo.ejecutar(id, dto, quien.id);
  }
}
