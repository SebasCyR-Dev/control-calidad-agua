import { Module, Provider } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  GenerarReporteComunidades,
  ObtenerEstadosPublicos,
  ObtenerHistorialPublico,
} from './application/consultas';
import {
  AgregarMedioMuestreo,
  EliminarMedioMuestreo,
  EliminarMuestreo,
  ListarMuestreosPendientes,
  PublicarMuestreo,
  RegistrarMuestreo,
} from './application/muestreos';
import {
  CrearSalidaCampo,
  EditarSalidaCampo,
  EliminarSalidaCampo,
  ListarSalidasCampo,
  ObtenerSalidaCampo,
} from './application/salidas';
import { ArmadorVistas } from './application/vistas';
import {
  AlmacenArchivos,
  CatalogoGeografico,
  CatalogoUsuarios,
  MedioMuestreoRepositorio,
  MuestreoConsultas,
  MuestreoRepositorio,
  SalidaCampoRepositorio,
} from './domain/puertos';
import { CatalogoGeograficoHttp, CatalogoUsuariosHttp } from './infrastructure/clients/catalogos-http';
import { directorioEvidencias, requerirEntorno } from './infrastructure/config';
import { ErrorDeDominioFilter } from './infrastructure/http/error-de-dominio.filter';
import { MuestreosController } from './infrastructure/http/muestreos.controller';
import {
  PublicoController,
  ReportesController,
} from './infrastructure/http/reportes-y-publico.controllers';
import { SalidasController } from './infrastructure/http/salidas.controller';
import { MuestreoConsultasTypeOrm } from './infrastructure/persistence/consultas-typeorm';
import {
  MedioMuestreoRepositorioTypeOrm,
  MuestreoRepositorioTypeOrm,
} from './infrastructure/persistence/muestreo.repositorio-typeorm';
import { ENTIDADES_ORM } from './infrastructure/persistence/orm-entities';
import { SalidaCampoRepositorioTypeOrm } from './infrastructure/persistence/salida-campo.repositorio-typeorm';
import { SecurityModule } from './infrastructure/security/security.module';
import { AlmacenDisco } from './infrastructure/storage/almacen-disco';

/**
 * Los casos de uso son clases TypeScript puras (sin decoradores de Nest).
 * Aquí, en la raíz de composición, se les inyectan los puertos con sus adaptadores.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const casoDeUso = (clase: new (...args: any[]) => unknown, ...puertos: unknown[]): Provider => ({
  provide: clase,
  useFactory: (...deps: unknown[]) => new clase(...deps),
  inject: puertos as never[],
});

@Module({
  imports: [TypeOrmModule.forFeature(ENTIDADES_ORM), SecurityModule],
  controllers: [SalidasController, MuestreosController, ReportesController, PublicoController],
  providers: [
    // Puertos → adaptadores
    { provide: SalidaCampoRepositorio, useClass: SalidaCampoRepositorioTypeOrm },
    { provide: MuestreoRepositorio, useClass: MuestreoRepositorioTypeOrm },
    { provide: MedioMuestreoRepositorio, useClass: MedioMuestreoRepositorioTypeOrm },
    { provide: MuestreoConsultas, useClass: MuestreoConsultasTypeOrm },
    { provide: AlmacenArchivos, useFactory: () => new AlmacenDisco(directorioEvidencias()) },
    {
      provide: CatalogoGeografico,
      useFactory: () =>
        new CatalogoGeograficoHttp(requerirEntorno('GEO_URL'), requerirEntorno('INTERNAL_API_KEY')),
    },
    {
      provide: CatalogoUsuarios,
      useFactory: () =>
        new CatalogoUsuariosHttp(requerirEntorno('AUTH_URL'), requerirEntorno('INTERNAL_API_KEY')),
    },

    // Casos de uso
    casoDeUso(ArmadorVistas, CatalogoGeografico, CatalogoUsuarios, MedioMuestreoRepositorio),
    casoDeUso(CrearSalidaCampo, SalidaCampoRepositorio, CatalogoGeografico, CatalogoUsuarios, ArmadorVistas),
    casoDeUso(
      EditarSalidaCampo,
      SalidaCampoRepositorio,
      MuestreoRepositorio,
      CatalogoGeografico,
      CatalogoUsuarios,
      ArmadorVistas,
    ),
    casoDeUso(EliminarSalidaCampo, SalidaCampoRepositorio, MuestreoRepositorio),
    casoDeUso(
      ListarSalidasCampo,
      SalidaCampoRepositorio,
      MuestreoRepositorio,
      CatalogoGeografico,
      ArmadorVistas,
    ),
    casoDeUso(ObtenerSalidaCampo, SalidaCampoRepositorio, MuestreoRepositorio, ArmadorVistas),
    casoDeUso(RegistrarMuestreo, SalidaCampoRepositorio, MuestreoRepositorio, ArmadorVistas),
    casoDeUso(ListarMuestreosPendientes, MuestreoRepositorio, SalidaCampoRepositorio, ArmadorVistas),
    casoDeUso(PublicarMuestreo, MuestreoRepositorio, ArmadorVistas),
    casoDeUso(EliminarMuestreo, MuestreoRepositorio, MedioMuestreoRepositorio, AlmacenArchivos),
    casoDeUso(AgregarMedioMuestreo, MuestreoRepositorio, MedioMuestreoRepositorio, AlmacenArchivos),
    casoDeUso(EliminarMedioMuestreo, MuestreoRepositorio, MedioMuestreoRepositorio, AlmacenArchivos),
    casoDeUso(ObtenerEstadosPublicos, MuestreoConsultas),
    casoDeUso(ObtenerHistorialPublico, MuestreoConsultas),
    casoDeUso(GenerarReporteComunidades, MuestreoConsultas, CatalogoGeografico),

    { provide: APP_FILTER, useClass: ErrorDeDominioFilter },
  ],
})
export class FieldModule {}
