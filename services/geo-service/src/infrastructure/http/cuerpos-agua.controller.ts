import {
  BadRequestException,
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
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { diskStorage } from 'multer';
import {
  CrearCuerpoAgua,
  DarDeBajaCuerpoAgua,
  EditarCuerpoAgua,
  ListarCuerposAgua,
  ObtenerCuerpoAgua,
} from '../../application/cuerpos-agua';
import { AgregarMedio, EliminarMedio } from '../../application/medios';
import { TAMANO_MAXIMO_MEDIO } from '../../domain/medio';
import { JwtAuthGuard } from '../security/jwt-auth.guard';
import { Rol } from '../security/rol';
import { Roles } from '../security/roles.decorator';
import { RolesGuard } from '../security/roles.guard';
import {
  CrearCuerpoAguaDto,
  EditarCuerpoAguaDto,
  ListarCuerposAguaQuery,
} from './cuerpos-agua.dto';

// Lectura: cualquier usuario autenticado. Escritura y galería: solo ADMIN.
@Controller('cuerpos-agua')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CuerposAguaController {
  constructor(
    private readonly listar: ListarCuerposAgua,
    private readonly obtener: ObtenerCuerpoAgua,
    private readonly crear: CrearCuerpoAgua,
    private readonly editar: EditarCuerpoAgua,
    private readonly darDeBaja: DarDeBajaCuerpoAgua,
    private readonly agregarMedio: AgregarMedio,
    private readonly eliminarMedio: EliminarMedio,
  ) {}

  @Get()
  obtenerTodos(@Query() q: ListarCuerposAguaQuery) {
    const { inactivos, ...filtros } = q;
    return this.listar.ejecutar({ ...filtros, incluirInactivos: inactivos });
  }

  @Get(':id')
  obtenerUno(@Param('id', ParseUUIDPipe) id: string) {
    return this.obtener.ejecutar(id);
  }

  @Post() @Roles(Rol.ADMIN)
  crearUno(@Body() dto: CrearCuerpoAguaDto) {
    return this.crear.ejecutar(dto);
  }

  @Patch(':id') @Roles(Rol.ADMIN)
  editarUno(@Param('id', ParseUUIDPipe) id: string, @Body() dto: EditarCuerpoAguaDto) {
    return this.editar.ejecutar(id, dto);
  }

  /** Baja lógica (el historial de muestreos se conserva). */
  @Delete(':id') @Roles(Rol.ADMIN) @HttpCode(204)
  async darDeBajaUno(@Param('id', ParseUUIDPipe) id: string) {
    await this.darDeBaja.ejecutar(id);
  }

  /** Sube una imagen o video a la galería (multipart, campo "archivo"). */
  @Post(':id/medios') @Roles(Rol.ADMIN)
  @UseInterceptors(
    FileInterceptor('archivo', {
      storage: diskStorage({ destination: tmpdir() }),
      limits: { fileSize: TAMANO_MAXIMO_MEDIO, files: 1 },
    }),
  )
  async subirMedio(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() archivo?: Express.Multer.File,
  ) {
    if (!archivo) throw new BadRequestException('Falta el archivo (campo "archivo")');
    try {
      return await this.agregarMedio.ejecutar(id, {
        rutaTemporal: archivo.path,
        mimetype: archivo.mimetype,
        tamano: archivo.size,
      });
    } finally {
      await rm(archivo.path, { force: true }); // el caso de uso lo mueve; si falló, no queda basura
    }
  }

  @Delete(':id/medios/:medioId') @Roles(Rol.ADMIN) @HttpCode(204)
  async quitarMedio(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('medioId', ParseUUIDPipe) medioId: string,
  ) {
    await this.eliminarMedio.ejecutar(id, medioId);
  }
}
