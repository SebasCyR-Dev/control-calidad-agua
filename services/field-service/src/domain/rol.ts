export enum Rol {
  ADMIN = 'ADMIN',
  TECNICO = 'TECNICO',
}

/** Quién realiza la acción (viene del token ya verificado). */
export interface Solicitante {
  id: string;
  rol: Rol;
}
