import * as bcrypt from 'bcryptjs';
import { HasheadorClaves } from '../../domain/puertos';

/** Adaptador: hash de contraseñas con bcrypt (bcryptjs, JS puro: sin compilar módulos nativos). */
export class BcryptHasheador extends HasheadorClaves {
  constructor(private readonly rondas = 10) {
    super();
  }

  hashear(plano: string) {
    return bcrypt.hash(plano, this.rondas);
  }

  comparar(plano: string, hash: string) {
    return bcrypt.compare(plano, hash);
  }
}
