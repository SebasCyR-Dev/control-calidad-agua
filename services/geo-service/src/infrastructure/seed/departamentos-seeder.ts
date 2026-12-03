import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { SembrarDepartamentos } from '../../application/localidades';

const DEPARTAMENTOS_BOLIVIA = [
  'Beni',
  'Chuquisaca',
  'Cochabamba',
  'La Paz',
  'Oruro',
  'Pando',
  'Potosí',
  'Santa Cruz',
  'Tarija',
];

/** Carga los 9 departamentos de Bolivia la primera vez (tabla vacía). Se pueden editar después. */
@Injectable()
export class DepartamentosSeeder implements OnModuleInit {
  private readonly logger = new Logger(DepartamentosSeeder.name);

  constructor(private readonly sembrar: SembrarDepartamentos) {}

  async onModuleInit() {
    const creados = await this.sembrar.ejecutar(DEPARTAMENTOS_BOLIVIA);
    if (creados > 0) this.logger.log(`Departamentos iniciales creados: ${creados}`);
  }
}
