import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { requerirEntorno } from '../config';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';

/** Solo verifica tokens (la emisión es responsabilidad de auth-service). */
@Module({
  imports: [JwtModule.register({ secret: requerirEntorno('JWT_SECRET') })],
  providers: [JwtAuthGuard, RolesGuard],
  exports: [JwtModule, JwtAuthGuard, RolesGuard],
})
export class SecurityModule {}
