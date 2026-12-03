/** Dobles de los puertos, solo para tests (no se compilan en el build). */
import { DependenciaNoDisponibleError } from '../../domain/errores';
import { CuerpoAguaGeo, DetalleGeo, EstadoReportado, RegistroHistorial } from '../../domain/publico';
import { CatalogoGeograficoPublico, ResultadosPublicos } from '../../domain/puertos';

export class GeoFalso extends CatalogoGeograficoPublico {
  caido = false;
  constructor(readonly detalles: DetalleGeo[] = []) { super(); }

  async listar(): Promise<CuerpoAguaGeo[]> {
    if (this.caido) throw new DependenciaNoDisponibleError('geo caído');
    return this.detalles;
  }
  async obtener(id: string) {
    if (this.caido) throw new DependenciaNoDisponibleError('geo caído');
    return this.detalles.find((d) => d.id === id) ?? null;
  }
}

export class ResultadosFalsos extends ResultadosPublicos {
  caido = false;
  estadosGuardados: EstadoReportado[] = [];
  historialGuardado: RegistroHistorial[] = [];
  llamadasEstados = 0;

  async estados(ids: string[]) {
    this.llamadasEstados++;
    if (this.caido) throw new DependenciaNoDisponibleError('field caído');
    return this.estadosGuardados.filter((e) => ids.includes(e.cuerpoAguaId));
  }
  async historial() {
    if (this.caido) throw new DependenciaNoDisponibleError('field caído');
    return this.historialGuardado;
  }
}

export function detalleGeo(id: string, nombre: string, extra: Partial<DetalleGeo> = {}): DetalleGeo {
  return {
    id,
    nombre,
    tipo: 'RIO',
    latitud: -17.7,
    longitud: -63.1,
    imagenPrincipal: null,
    comunidad: { id: 'com', nombre: 'Villa Nueva' },
    municipio: { id: 'mun', nombre: 'Cotoca' },
    departamento: { id: 'dep', nombre: 'Santa Cruz' },
    descripcion: 'Descripción',
    articulo: 'Artículo informativo',
    medios: [{ id: 'm1', tipo: 'IMAGEN', url: '/media/a.jpg' }],
    ...extra,
  };
}
