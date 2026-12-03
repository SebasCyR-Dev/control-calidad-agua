/** Modelos de la página pública (solo lectura). Se componen con datos de geo-service y field-service. */

export interface Referencia {
  id: string;
  nombre: string;
}

/**
 * Estado de un cuerpo de agua = clasificación de su último muestreo de turbidez PUBLICADO.
 * SIN_DATOS: aún no hay ninguno publicado. NO_DISPONIBLE: no se pudo consultar (servicio caído).
 */
export type EstadoPublico =
  | 'MUY_CLARA'
  | 'CLARA'
  | 'LIGERAMENTE_TURBIA'
  | 'TURBIA'
  | 'MUY_TURBIA'
  | 'SIN_DATOS'
  | 'NO_DISPONIBLE';

// ───── Lo que entrega geo-service ─────

export interface CuerpoAguaGeo {
  id: string;
  nombre: string;
  tipo: 'RIO' | 'ARROYO' | 'LAGO' | 'HUMEDAL';
  latitud: number;
  longitud: number;
  imagenPrincipal: string | null;
  comunidad: Referencia;
  municipio: Referencia;
  departamento: Referencia;
}

export interface MedioPublico {
  id: string;
  tipo: 'IMAGEN' | 'VIDEO';
  url: string;
}

export interface DetalleGeo extends CuerpoAguaGeo {
  descripcion: string | null;
  articulo: string | null;
  medios: MedioPublico[];
}

// ───── Lo que entrega field-service ─────

export interface EstadoReportado {
  cuerpoAguaId: string;
  estado: Exclude<EstadoPublico, 'NO_DISPONIBLE'>;
  ntu: number | null;
  fecha: string | null;
}

export interface RegistroHistorial {
  id: string;
  tipo: 'TURBIDEZ' | 'CAUDAL';
  fecha: string;
  resultado: Record<string, unknown>;
}

// ───── Lo que ve el público ─────

export interface CuerpoAguaPublico {
  id: string;
  nombre: string;
  tipo: CuerpoAguaGeo['tipo'];
  imagenPrincipal: string | null;
  estado: EstadoPublico;
  ntu: number | null;
  ultimaMedicion: string | null;
  ubicacion: { latitud: number; longitud: number };
  comunidad: Referencia;
  municipio: Referencia;
  departamento: Referencia;
}

export interface DetalleCuerpoAguaPublico extends CuerpoAguaPublico {
  descripcion: string | null;
  articulo: string | null;
  medios: MedioPublico[];
  historial: RegistroHistorial[];
  /** false si no se pudo consultar el historial (la página debe avisarlo, no mostrarlo vacío). */
  historialDisponible: boolean;
}
