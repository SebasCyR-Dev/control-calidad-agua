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
  CrearComunidad,
  CrearDepartamento,
  CrearMunicipio,
  EditarComunidad,
  EditarDepartamento,
  EditarMunicipio,
  EliminarComunidad,
  EliminarDepartamento,
  EliminarMunicipio,
  ListarComunidades,
  ListarDepartamentos,
  ListarMunicipios,
} from '../../application/localidades';
import { JwtAuthGuard } from '../security/jwt-auth.guard';
import { Rol } from '../security/rol';
import { Roles } from '../security/roles.decorator';
import { RolesGuard } from '../security/roles.guard';
import {
  CrearComunidadDto,
  CrearDepartamentoDto,
  CrearMunicipioDto,
  EditarComunidadDto,
  EditarDepartamentoDto,
  EditarMunicipioDto,
  ListarComunidadesQuery,
  ListarMunicipiosQuery,
} from './localidades.dto';

// Lectura: cualquier usuario autenticado. Escritura: solo ADMIN.

@Controller('departamentos')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DepartamentosController {
  constructor(
    private readonly listar: ListarDepartamentos,
    private readonly crear: CrearDepartamento,
    private readonly editar: EditarDepartamento,
    private readonly eliminar: EliminarDepartamento,
  ) {}

  @Get()
  obtenerTodos() {
    return this.listar.ejecutar();
  }

  @Post() @Roles(Rol.ADMIN)
  crearUno(@Body() dto: CrearDepartamentoDto) {
    return this.crear.ejecutar(dto);
  }

  @Patch(':id') @Roles(Rol.ADMIN)
  editarUno(@Param('id', ParseUUIDPipe) id: string, @Body() dto: EditarDepartamentoDto) {
    return this.editar.ejecutar(id, dto);
  }

  @Delete(':id') @Roles(Rol.ADMIN) @HttpCode(204)
  async eliminarUno(@Param('id', ParseUUIDPipe) id: string) {
    await this.eliminar.ejecutar(id);
  }
}

@Controller('municipios')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MunicipiosController {
  constructor(
    private readonly listar: ListarMunicipios,
    private readonly crear: CrearMunicipio,
    private readonly editar: EditarMunicipio,
    private readonly eliminar: EliminarMunicipio,
  ) {}

  @Get()
  obtenerTodos(@Query() filtros: ListarMunicipiosQuery) {
    return this.listar.ejecutar(filtros);
  }

  @Post() @Roles(Rol.ADMIN)
  crearUno(@Body() dto: CrearMunicipioDto) {
    return this.crear.ejecutar(dto);
  }

  @Patch(':id') @Roles(Rol.ADMIN)
  editarUno(@Param('id', ParseUUIDPipe) id: string, @Body() dto: EditarMunicipioDto) {
    return this.editar.ejecutar(id, dto);
  }

  @Delete(':id') @Roles(Rol.ADMIN) @HttpCode(204)
  async eliminarUno(@Param('id', ParseUUIDPipe) id: string) {
    await this.eliminar.ejecutar(id);
  }
}

@Controller('comunidades')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ComunidadesController {
  constructor(
    private readonly listar: ListarComunidades,
    private readonly crear: CrearComunidad,
    private readonly editar: EditarComunidad,
    private readonly eliminar: EliminarComunidad,
  ) {}

  @Get()
  obtenerTodas(@Query() filtros: ListarComunidadesQuery) {
    return this.listar.ejecutar(filtros);
  }

  @Post() @Roles(Rol.ADMIN)
  crearUna(@Body() dto: CrearComunidadDto) {
    return this.crear.ejecutar(dto);
  }

  @Patch(':id') @Roles(Rol.ADMIN)
  editarUna(@Param('id', ParseUUIDPipe) id: string, @Body() dto: EditarComunidadDto) {
    return this.editar.ejecutar(id, dto);
  }

  @Delete(':id') @Roles(Rol.ADMIN) @HttpCode(204)
  async eliminarUna(@Param('id', ParseUUIDPipe) id: string) {
    await this.eliminar.ejecutar(id);
  }
}
