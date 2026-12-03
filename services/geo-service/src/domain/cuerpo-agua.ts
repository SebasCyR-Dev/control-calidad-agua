import { randomUUID } from 'node:crypto';
import { Coordenadas } from './coordenadas';
import { ValidacionError } from './errores';
import { normalizarNombre, normalizarTextoOpcional } from './texto';

export enum TipoCuerpoAgua {
  RIO = 'RIO',
  ARROYO = 'ARROYO',
  LAGO = 'LAGO',
  HUMEDAL = 'HUMEDAL',
}

const DESCRIPCION_MAX = 2_000;
const ARTICULO_MAX = 20_000;

export interface CuerpoAguaProps {
  id: string;
  comunidadId: string;
  nombre: string;
  tipo: TipoCuerpoAgua;
  descripcion: string | null;
  articulo: string | null;
  ubicacion: Coordenadas;
  activo: boolean;
}

export interface DatosNuevoCuerpoAgua {
  comunidadId: string;
  nombre: string;
  tipo: TipoCuerpoAgua;
  descripcion?: string | null;
  articulo?: string | null;
  ubicacion: Coordenadas;
}

export type CambiosCuerpoAgua = Partial<Omit<DatosNuevoCuerpoAgua, 'ubicacion'>> & {
  ubicacion?: Coordenadas;
};

function validarTipo(tipo: string): TipoCuerpoAgua {
  if (!Object.values(TipoCuerpoAgua).includes(tipo as TipoCuerpoAgua)) {
    throw new ValidacionError('El tipo debe ser RIO, ARROYO, LAGO o HUMEDAL');
  }
  return tipo as TipoCuerpoAgua;
}

/**
 * Entidad raíz: un río, arroyo, lago o humedal asignado a una comunidad.
 * Inmutable: cada cambio devuelve una nueva instancia validada.
 * No se elimina: se da de baja, porque los muestreos históricos lo referencian.
 */
export class CuerpoAgua {
  private constructor(private readonly props: CuerpoAguaProps) {}

  static crear(datos: DatosNuevoCuerpoAgua): CuerpoAgua {
    return new CuerpoAgua({
      id: randomUUID(),
      comunidadId: datos.comunidadId,
      nombre: normalizarNombre(datos.nombre),
      tipo: validarTipo(datos.tipo),
      descripcion: normalizarTextoOpcional(datos.descripcion, DESCRIPCION_MAX, 'La descripción'),
      articulo: normalizarTextoOpcional(datos.articulo, ARTICULO_MAX, 'El artículo'),
      ubicacion: datos.ubicacion,
      activo: true,
    });
  }

  static reconstruir(props: CuerpoAguaProps): CuerpoAgua {
    return new CuerpoAgua(props);
  }

  editar(cambios: CambiosCuerpoAgua): CuerpoAgua {
    const p = this.props;
    return new CuerpoAgua({
      ...p,
      comunidadId: cambios.comunidadId ?? p.comunidadId,
      nombre: cambios.nombre !== undefined ? normalizarNombre(cambios.nombre) : p.nombre,
      tipo: cambios.tipo !== undefined ? validarTipo(cambios.tipo) : p.tipo,
      descripcion:
        cambios.descripcion !== undefined
          ? normalizarTextoOpcional(cambios.descripcion, DESCRIPCION_MAX, 'La descripción')
          : p.descripcion,
      articulo:
        cambios.articulo !== undefined
          ? normalizarTextoOpcional(cambios.articulo, ARTICULO_MAX, 'El artículo')
          : p.articulo,
      ubicacion: cambios.ubicacion ?? p.ubicacion,
    });
  }

  darDeBaja(): CuerpoAgua {
    return new CuerpoAgua({ ...this.props, activo: false });
  }

  reactivar(): CuerpoAgua {
    return new CuerpoAgua({ ...this.props, activo: true });
  }

  get id() { return this.props.id; }
  get comunidadId() { return this.props.comunidadId; }
  get nombre() { return this.props.nombre; }
  get tipo() { return this.props.tipo; }
  get descripcion() { return this.props.descripcion; }
  get articulo() { return this.props.articulo; }
  get ubicacion() { return this.props.ubicacion; }
  get activo() { return this.props.activo; }
}
