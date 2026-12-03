import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Solicitante } from '../../domain/rol';

/** Inyecta en el controller quién hace la petición, ya como `Solicitante` del dominio. */
export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): Solicitante => {
  const { id, rol } = ctx.switchToHttp().getRequest().user;
  return { id, rol };
});
