import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import {
  AgregarMedioMuestreo,
  EliminarMedioMuestreo,
  EliminarMuestreo,
  ListarMuestreosPendientes,
  PublicarMuestreo,
} from '../../application/muestreos';
import { TAMANO_MAXIMO_MEDIO } from '../../domain/medio';
import { Rol, Solicitante } from '../../domain/rol';
import { CurrentUser } from '../security/current-user.decorator';
import { JwtAuthGuard } from '../security/jwt-auth.guard';
import { Roles } from '../security/roles.decorator';
import { RolesGuard } from '../security/roles.guard';

@Controller('muestreos')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MuestreosController {
  constructor(
    private readonly listarPendientes: ListarMuestreosPendientes,
    private readonly publicarMuestreo: PublicarMuestreo,
    private readonly eliminarMuestreo: EliminarMuestreo,
    private readonly agregarMedio: AgregarMedioMuestreo,
    private readonly eliminarMedio: EliminarMedioMuestreo,
  ) {}

  /** Cola de revisión: análisis en borrador pendientes de publicar. */
  @Get('pendientes') @Roles(Rol.ADMIN)
  pendientes() {
    return this.listarPendientes.ejecutar();
  }

  /** El administrador revisa y publica el análisis. */
  @Patch(':id/publicar') @Roles(Rol.ADMIN)
  publicar(@CurrentUser() quien: Solicitante, @Param('id', ParseUUIDPipe) id: string) {
    return this.publicarMuestreo.ejecutar(id, quien.id);
  }

  /** Solo borradores: el técnico dueño o un administrador. */
  @Delete(':id') @HttpCode(204)
  async eliminar(@CurrentUser() quien: Solicitante, @Param('id', ParseUUIDPipe) id: string) {
    await this.eliminarMuestreo.ejecutar(quien, id);
  }

  /** Sube evidencia (multipart, campo "archivo"). Solo el técnico que registró el muestreo. */
  @Post(':id/medios') @Roles(Rol.TECNICO)
  @UseInterceptors(
    FileInterceptor('archivo', {
      storage: diskStorage({ destination: tmpdir() }),
      limits: { fileSize: TAMANO_MAXIMO_MEDIO, files: 1 },
    }),
  )
  async subirMedio(
    @CurrentUser() quien: Solicitante,
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() archivo?: Express.Multer.File,
  ) {
    if (!archivo) throw new BadRequestException('Falta el archivo (campo "archivo")');
    try {
      return await this.agregarMedio.ejecutar(quien.id, id, {
        rutaTemporal: archivo.path,
        mimetype: archivo.mimetype,
        tamano: archivo.size,
      });
    } finally {
      await rm(archivo.path, { force: true }); // el caso de uso lo mueve; si falló, no queda basura
    }
  }

  @Delete(':id/medios/:medioId') @HttpCode(204)
  async quitarMedio(
    @CurrentUser() quien: Solicitante,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('medioId', ParseUUIDPipe) medioId: string,
  ) {
    await this.eliminarMedio.ejecutar(quien, id, medioId);
  }
}
