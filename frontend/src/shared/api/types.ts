/** Tipos de la API (reflejan los DTO de los microservicios). */

export type Rol = 'ADMIN' | 'TECNICO';
export type TipoCuerpoAgua = 'RIO' | 'ARROYO' | 'LAGO' | 'HUMEDAL';
export type Clasificacion = 'MUY_CLARA' | 'CLARA' | 'LIGERAMENTE_TURBIA' | 'TURBIA' | 'MUY_TURBIA';
export type EstadoPublico = Clasificacion | 'SIN_DATOS' | 'NO_DISPONIBLE';
export type TipoMuestreo = 'TURBIDEZ' | 'CAUDAL' | 'PH' | 'OXIGENO_DISUELTO' | 'TEMPERATURA';
export type TipoParametro = Exclude<TipoMuestreo, 'TURBIDEZ' | 'CAUDAL'>;
export type ClasificacionPh = 'ACIDA' | 'ADECUADA' | 'ALCALINA';
export type ClasificacionOxigeno = 'CRITICO' | 'BAJO' | 'ACEPTABLE' | 'BUENO';
export type EstadoMuestreo = 'BORRADOR' | 'PUBLICADO';

export interface Referencia {
  id: string;
  nombre: string;
}

// ───── auth ─────
export interface Usuario {
  id: string;
  nombre: string;
  email: string;
  rol: Rol;
  activo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Sesion {
  accessToken: string;
  usuario: Usuario;
}

// ───── geo ─────
export interface Departamento extends Referencia {}
export interface Municipio extends Referencia {
  departamentoId: string;
}
export interface Comunidad extends Referencia {
  municipioId: string;
}

export interface Medio {
  id: string;
  tipo: 'IMAGEN' | 'VIDEO';
  url: string;
}

export interface CuerpoAguaResumen {
  id: string;
  nombre: string;
  tipo: TipoCuerpoAgua;
  activo: boolean;
  latitud: number;
  longitud: number;
  imagenPrincipal: string | null;
  comunidad: Referencia;
  municipio: Referencia;
  departamento: Referencia;
}

export interface CuerpoAguaDetalle extends CuerpoAguaResumen {
  descripcion: string | null;
  articulo: string | null;
  medios: Medio[];
}

export interface DatosCuerpoAgua {
  comunidadId: string;
  nombre: string;
  tipo: TipoCuerpoAgua;
  descripcion?: string | null;
  articulo?: string | null;
  latitud: number;
  longitud: number;
}

// ───── field ─────
export interface TecnicoVista {
  id: string;
  nombre: string;
  activo: boolean;
}

export interface CuerpoAguaEnSalida {
  id: string;
  nombre: string;
  tipo: string;
  comunidad: Referencia;
  municipio: Referencia;
  departamento: Referencia;
}

export interface SalidaVista {
  id: string;
  descripcion: string;
  fechaInicio: string;
  fechaFin: string;
  creadoPor: string;
  createdAt: string;
  tecnicos: TecnicoVista[];
  cuerposAgua: CuerpoAguaEnSalida[];
  totalMuestreos: number;
  editable: boolean;
}

export interface ResultadoTurbidez {
  tipo: 'TURBIDEZ';
  ntu: number;
  clasificacion: Clasificacion;
}

export interface ResultadoCaudal {
  tipo: 'CAUDAL';
  ancho: number;
  profundidadMedia: number;
  velocidad: number;
  area: number;
  caudal: number;
}

/** pH, oxígeno disuelto (mg/L) y temperatura (°C): un valor y, salvo la temperatura, su clasificación. */
export interface ResultadoParametro {
  tipo: TipoParametro;
  valor: number;
  clasificacion?: ClasificacionPh | ClasificacionOxigeno;
}

export type Resultado = ResultadoTurbidez | ResultadoCaudal | ResultadoParametro;

export interface MuestreoVista {
  id: string;
  salidaId: string;
  cuerpoAgua: { id: string; nombre: string };
  tecnico: { id: string; nombre: string };
  tipo: TipoMuestreo;
  fecha: string;
  estado: EstadoMuestreo;
  observaciones: string | null;
  resultado: Resultado;
  publicadoPor: string | null;
  publicadoEn: string | null;
  medios: Medio[];
}

export interface SalidaDetalleVista extends SalidaVista {
  muestreos: MuestreoVista[];
}

export interface MuestreoPendienteVista extends MuestreoVista {
  salida: { id: string; descripcion: string; fechaInicio: string; fechaFin: string };
}

export interface DatosSalida {
  descripcion: string;
  fechaInicio: string;
  fechaFin: string;
  tecnicoIds: string[];
  cuerpoAguaIds: string[];
}

export interface DatosMuestreo {
  cuerpoAguaId: string;
  tipo: TipoMuestreo;
  ntu?: number;
  ancho?: number;
  profundidadMedia?: number;
  velocidad?: number;
  /** pH, oxígeno disuelto (mg/L) o temperatura (°C) */
  valor?: number;
  observaciones?: string;
}

export interface FilaReporteComunidad {
  comunidad: Referencia;
  municipio: Referencia;
  departamento: Referencia;
  totalMuestreos: number;
  turbidez: number;
  caudal: number;
  /** pH, oxígeno disuelto y temperatura */
  otros: number;
  publicados: number;
  borradores: number;
  cuerposAgua: { id: string; nombre: string; totalMuestreos: number }[];
}

export interface ReporteComunidades {
  desde: string | null;
  hasta: string | null;
  comunidades: FilaReporteComunidad[];
  totalMuestreos: number;
}

// ───── página pública (gateway) ─────
export interface CuerpoAguaPublico {
  id: string;
  nombre: string;
  tipo: TipoCuerpoAgua;
  imagenPrincipal: string | null;
  estado: EstadoPublico;
  ntu: number | null;
  ultimaMedicion: string | null;
  ubicacion: { latitud: number; longitud: number };
  comunidad: Referencia;
  municipio: Referencia;
  departamento: Referencia;
}

export interface RegistroHistorial {
  id: string;
  tipo: TipoMuestreo;
  fecha: string;
  resultado: Resultado;
}

export interface DetalleCuerpoAguaPublico extends CuerpoAguaPublico {
  descripcion: string | null;
  articulo: string | null;
  medios: Medio[];
  historial: RegistroHistorial[];
  historialDisponible: boolean;
}
