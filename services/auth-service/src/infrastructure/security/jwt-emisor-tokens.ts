import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DatosToken, EmisorTokens } from '../../domain/puertos';

/** Adaptador: emite tokens de acceso JWT firmados con JWT_SECRET (expiran en 8 h). */
@Injectable()
export class JwtEmisorTokens extends EmisorTokens {
  constructor(private readonly jwt: JwtService) {
    super();
  }

  emitir(datos: DatosToken) {
    return this.jwt.signAsync({ ...datos });
  }
}
