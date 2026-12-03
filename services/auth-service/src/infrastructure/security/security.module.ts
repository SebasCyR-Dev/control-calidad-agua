import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';

function jwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('Falta la variable de entorno JWT_SECRET');
  return secret;
}

/** JWT (firma y verificación) y guards. El secreto es obligatorio: sin él no arranca. */
@Module({
  imports: [JwtModule.register({ secret: jwtSecret(), signOptions: { expiresIn: '8h' } })],
  providers: [JwtAuthGuard, RolesGuard],
  exports: [JwtModule, JwtAuthGuard, RolesGuard],
})
export class SecurityModule {}
