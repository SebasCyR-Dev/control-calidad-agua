import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseBoolPipe,
  ParseEnumPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  CrearUsuario,
  DarDeBajaUsuario,
  EditarUsuario,
  ListarUsuarios,
  ObtenerUsuario,
} from '../../application/usuarios';
import { Rol } from '../../domain/rol';
import { CurrentUser } from '../security/current-user.decorator';
import { JwtAuthGuard } from '../security/jwt-auth.guard';
import { Roles } from '../security/roles.decorator';
import { RolesGuard } from '../security/roles.guard';
import { UsuarioAutenticado } from '../security/tipos';
import { CrearUsuarioDto, EditarUsuarioDto } from './dtos';

@Controller('usuarios')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Rol.ADMIN)
export class UsuariosController {
  constructor(
    private readonly crear: CrearUsuario,
    private readonly listar: ListarUsuarios,
    private readonly obtener: ObtenerUsuario,
    private readonly editar: EditarUsuario,
    private readonly darDeBaja: DarDeBajaUsuario,
  ) {}

  @Post()
  crearUno(@Body() dto: CrearUsuarioDto) {
    return this.crear.ejecutar(dto);
  }

  @Get()
  obtenerTodos(
    @Query('rol', new ParseEnumPipe(Rol, { optional: true })) rol?: Rol,
    @Query('inactivos', new ParseBoolPipe({ optional: true })) inactivos?: boolean,
  ) {
    return this.listar.ejecutar({ rol, incluirInactivos: inactivos });
  }

  @Get(':id')
  obtenerUno(@Param('id', ParseUUIDPipe) id: string) {
    return this.obtener.ejecutar(id);
  }

  @Patch(':id')
  editarUno(@Param('id', ParseUUIDPipe) id: string, @Body() dto: EditarUsuarioDto) {
    return this.editar.ejecutar(id, dto);
  }

  /** Baja lógica */
  @Delete(':id')
  darDeBajaUno(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() actual: UsuarioAutenticado) {
    return this.darDeBaja.ejecutar(id, actual.id);
  }
}
