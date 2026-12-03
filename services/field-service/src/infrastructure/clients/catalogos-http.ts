import { CatalogoGeografico, CatalogoUsuarios, CuerpoAguaRef, UsuarioRef } from '../../domain/puertos';
import { getJsonInterno, porLotes } from './http-interno';

/** Adaptador: pide los cuerpos de agua a geo-service (endpoint interno). */
export class CatalogoGeograficoHttp extends CatalogoGeografico {
  constructor(
    private readonly baseUrl: string,
    private readonly claveInterna: string,
  ) {
    super();
  }

  async cuerposAgua(filtros: {
    ids?: string[];
    departamentoId?: string;
    incluirInactivos?: boolean;
  }): Promise<CuerpoAguaRef[]> {
    const consulta = (ids?: string[]) => {
      const q = new URLSearchParams();
      if (ids) q.set('ids', ids.join(','));
      if (filtros.departamentoId) q.set('departamentoId', filtros.departamentoId);
      if (filtros.incluirInactivos) q.set('inactivos', 'true');
      return `${this.baseUrl}/internal/cuerpos-agua?${q}`;
    };

    if (!filtros.ids) return getJsonInterno('geo-service', consulta(), this.claveInterna);
    if (filtros.ids.length === 0) return [];

    const lotes = await Promise.all(
      porLotes(filtros.ids).map((lote) =>
        getJsonInterno<CuerpoAguaRef[]>('geo-service', consulta(lote), this.claveInterna),
      ),
    );
    return lotes.flat();
  }
}

/** Adaptador: pide nombre/rol/estado de usuarios a auth-service (endpoint interno). */
export class CatalogoUsuariosHttp extends CatalogoUsuarios {
  constructor(
    private readonly baseUrl: string,
    private readonly claveInterna: string,
  ) {
    super();
  }

  async porIds(ids: string[]): Promise<UsuarioRef[]> {
    if (ids.length === 0) return [];
    const lotes = await Promise.all(
      porLotes(ids).map((lote) =>
        getJsonInterno<UsuarioRef[]>(
          'auth-service',
          `${this.baseUrl}/internal/usuarios?ids=${lote.join(',')}`,
          this.claveInterna,
        ),
      ),
    );
    return lotes.flat();
  }
}
