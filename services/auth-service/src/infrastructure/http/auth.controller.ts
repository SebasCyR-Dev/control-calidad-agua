import { Body, Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { IniciarSesion, ObtenerPerfil } from '../../application/sesion';
import { CurrentUser } from '../security/current-user.decorator';
import { JwtAuthGuard } from '../security/jwt-auth.guard';
import { UsuarioAutenticado } from '../security/tipos';
import { LoginDto } from './dtos';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly iniciarSesion: IniciarSesion,
    private readonly obtenerPerfil: ObtenerPerfil,
  ) {}

  @Post('login')
  @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.iniciarSesion.ejecutar(dto.email, dto.password);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() actual: UsuarioAutenticado) {
    return this.obtenerPerfil.ejecutar(actual.id);
  }
}
