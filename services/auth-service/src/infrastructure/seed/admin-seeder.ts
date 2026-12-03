import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { CrearAdminInicial } from '../../application/usuarios';

/** Crea el primer ADMIN desde ADMIN_EMAIL / ADMIN_PASSWORD si aún no hay usuarios. */
@Injectable()
export class AdminSeeder implements OnModuleInit {
  private readonly logger = new Logger(AdminSeeder.name);

  constructor(private readonly crearAdminInicial: CrearAdminInicial) {}

  async onModuleInit() {
    const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return;
    if (await this.crearAdminInicial.ejecutar(ADMIN_EMAIL, ADMIN_PASSWORD)) {
      this.logger.log(`Administrador inicial creado: ${ADMIN_EMAIL}`);
    }
  }
}
