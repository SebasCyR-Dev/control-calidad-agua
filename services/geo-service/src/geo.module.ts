import { Module, Provider } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  CrearCuerpoAgua,
  DarDeBajaCuerpoAgua,
  EditarCuerpoAgua,
  ListarCuerposAgua,
  ObtenerCuerpoAgua,
} from './application/cuerpos-agua';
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
  SembrarDepartamentos,
} from './application/localidades';
import { AgregarMedio, EliminarMedio } from './application/medios';
import { ListarCuerposPublicos, ObtenerCuerpoPublico } from './application/publico';
import {
  AlmacenArchivos,
  ComunidadRepositorio,
  CuerpoAguaConsultas,
  CuerpoAguaRepositorio,
  DepartamentoRepositorio,
  MedioRepositorio,
  MunicipioRepositorio,
} from './domain/puertos';
import { directorioMedios } from './infrastructure/config';
import { CuerposAguaController } from './infrastructure/http/cuerpos-agua.controller';
import { ErrorDeDominioFilter } from './infrastructure/http/error-de-dominio.filter';
import {
  ComunidadesController,
  DepartamentosController,
  MunicipiosController,
} from './infrastructure/http/localidades.controllers';
import { InternalController } from './infrastructure/http/internal.controller';
import { PublicController } from './infrastructure/http/public.controller';
import { CuerpoAguaConsultasTypeOrm } from './infrastructure/persistence/consultas-typeorm';
import { ENTIDADES_ORM } from './infrastructure/persistence/orm-entities';
import {
  ComunidadRepositorioTypeOrm,
  CuerpoAguaRepositorioTypeOrm,
  DepartamentoRepositorioTypeOrm,
  MedioRepositorioTypeOrm,
  MunicipioRepositorioTypeOrm,
} from './infrastructure/persistence/repositorios-typeorm';
import { SecurityModule } from './infrastructure/security/security.module';
import { DepartamentosSeeder } from './infrastructure/seed/departamentos-seeder';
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
  controllers: [
    DepartamentosController,
    MunicipiosController,
    ComunidadesController,
    CuerposAguaController,
    PublicController,
    InternalController,
  ],
  providers: [
    // Puertos → adaptadores
    { provide: DepartamentoRepositorio, useClass: DepartamentoRepositorioTypeOrm },
    { provide: MunicipioRepositorio, useClass: MunicipioRepositorioTypeOrm },
    { provide: ComunidadRepositorio, useClass: ComunidadRepositorioTypeOrm },
    { provide: CuerpoAguaRepositorio, useClass: CuerpoAguaRepositorioTypeOrm },
    { provide: MedioRepositorio, useClass: MedioRepositorioTypeOrm },
    { provide: CuerpoAguaConsultas, useClass: CuerpoAguaConsultasTypeOrm },
    { provide: AlmacenArchivos, useFactory: () => new AlmacenDisco(directorioMedios()) },

    // Casos de uso
    casoDeUso(ListarDepartamentos, DepartamentoRepositorio),
    casoDeUso(CrearDepartamento, DepartamentoRepositorio),
    casoDeUso(EditarDepartamento, DepartamentoRepositorio),
    casoDeUso(EliminarDepartamento, DepartamentoRepositorio),
    casoDeUso(SembrarDepartamentos, DepartamentoRepositorio),
    casoDeUso(ListarMunicipios, MunicipioRepositorio),
    casoDeUso(CrearMunicipio, MunicipioRepositorio, DepartamentoRepositorio),
    casoDeUso(EditarMunicipio, MunicipioRepositorio, DepartamentoRepositorio),
    casoDeUso(EliminarMunicipio, MunicipioRepositorio),
    casoDeUso(ListarComunidades, ComunidadRepositorio),
    casoDeUso(CrearComunidad, ComunidadRepositorio, MunicipioRepositorio),
    casoDeUso(EditarComunidad, ComunidadRepositorio, MunicipioRepositorio),
    casoDeUso(EliminarComunidad, ComunidadRepositorio),
    casoDeUso(ListarCuerposAgua, CuerpoAguaConsultas),
    casoDeUso(ObtenerCuerpoAgua, CuerpoAguaConsultas),
    casoDeUso(CrearCuerpoAgua, CuerpoAguaRepositorio, ComunidadRepositorio, CuerpoAguaConsultas),
    casoDeUso(EditarCuerpoAgua, CuerpoAguaRepositorio, ComunidadRepositorio, CuerpoAguaConsultas),
    casoDeUso(DarDeBajaCuerpoAgua, CuerpoAguaRepositorio),
    casoDeUso(AgregarMedio, CuerpoAguaRepositorio, MedioRepositorio, AlmacenArchivos),
    casoDeUso(EliminarMedio, MedioRepositorio, AlmacenArchivos),
    casoDeUso(ListarCuerposPublicos, CuerpoAguaConsultas),
    casoDeUso(ObtenerCuerpoPublico, CuerpoAguaConsultas),

    { provide: APP_FILTER, useClass: ErrorDeDominioFilter },
    DepartamentosSeeder,
  ],
})
export class GeoModule {}
