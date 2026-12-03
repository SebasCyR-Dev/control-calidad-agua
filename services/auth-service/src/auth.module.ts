import { Module, Provider } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ObtenerUsuariosPorIds } from './application/referencias';
import { IniciarSesion, ObtenerPerfil } from './application/sesion';
import {
  CrearAdminInicial,
  CrearUsuario,
  DarDeBajaUsuario,
  EditarUsuario,
  ListarUsuarios,
  ObtenerUsuario,
} from './application/usuarios';
import { EmisorTokens, HasheadorClaves, UsuarioRepositorio } from './domain/puertos';
import { AuthController } from './infrastructure/http/auth.controller';
import { ErrorDeDominioFilter } from './infrastructure/http/error-de-dominio.filter';
import { InternalController } from './infrastructure/http/internal.controller';
import { UsuariosController } from './infrastructure/http/usuarios.controller';
import { UsuarioOrm } from './infrastructure/persistence/usuario.orm-entity';
import { UsuarioRepositorioTypeOrm } from './infrastructure/persistence/usuario.repositorio-typeorm';
import { BcryptHasheador } from './infrastructure/security/bcrypt-hasheador';
import { JwtEmisorTokens } from './infrastructure/security/jwt-emisor-tokens';
import { SecurityModule } from './infrastructure/security/security.module';
import { AdminSeeder } from './infrastructure/seed/admin-seeder';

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
  imports: [TypeOrmModule.forFeature([UsuarioOrm]), SecurityModule],
  controllers: [AuthController, UsuariosController, InternalController],
  providers: [
    // Puertos → adaptadores
    { provide: UsuarioRepositorio, useClass: UsuarioRepositorioTypeOrm },
    { provide: HasheadorClaves, useFactory: () => new BcryptHasheador() },
    { provide: EmisorTokens, useClass: JwtEmisorTokens },

    // Casos de uso
    casoDeUso(CrearUsuario, UsuarioRepositorio, HasheadorClaves),
    casoDeUso(ListarUsuarios, UsuarioRepositorio),
    casoDeUso(ObtenerUsuario, UsuarioRepositorio),
    casoDeUso(EditarUsuario, UsuarioRepositorio, HasheadorClaves),
    casoDeUso(DarDeBajaUsuario, UsuarioRepositorio),
    casoDeUso(CrearAdminInicial, UsuarioRepositorio, CrearUsuario),
    casoDeUso(IniciarSesion, UsuarioRepositorio, HasheadorClaves, EmisorTokens),
    casoDeUso(ObtenerPerfil, UsuarioRepositorio),
    casoDeUso(ObtenerUsuariosPorIds, UsuarioRepositorio),

    { provide: APP_FILTER, useClass: ErrorDeDominioFilter },
    AdminSeeder,
  ],
})
export class AuthModule {}
