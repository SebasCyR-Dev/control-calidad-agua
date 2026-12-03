/**
 * Entidades de TypeORM: modelo de PERSISTENCIA (distinto del de dominio).
 * Las tablas las crea db/init.sql. No hay claves foráneas hacia otros schemas
 * (tecnico_id, cuerpo_agua_id, creado_por son UUID que apuntan a auth y geo).
 */
import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

/** PostgreSQL devuelve `numeric` como texto: lo convertimos a number. */
export const numerico = {
  to: (v: number | null) => v,
  from: (v: string | null) => (v === null ? null : Number(v)),
};

@Entity({ schema: 'field', name: 'salidas_campo' })
export class SalidaCampoOrm {
  @PrimaryColumn('uuid')
  id: string;

  @Column()
  descripcion: string;

  /** type date → string 'YYYY-MM-DD' (sin zona horaria) */
  @Column({ name: 'fecha_inicio', type: 'date' })
  fechaInicio: string;

  @Column({ name: 'fecha_fin', type: 'date' })
  fechaFin: string;

  @Column({ name: 'creado_por', type: 'uuid' })
  creadoPor: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

@Entity({ schema: 'field', name: 'salida_tecnicos' })
export class SalidaTecnicoOrm {
  @PrimaryColumn({ name: 'salida_id', type: 'uuid' })
  salidaId: string;

  @PrimaryColumn({ name: 'tecnico_id', type: 'uuid' })
  tecnicoId: string;
}

@Entity({ schema: 'field', name: 'salida_cuerpos_agua' })
export class SalidaCuerpoAguaOrm {
  @PrimaryColumn({ name: 'salida_id', type: 'uuid' })
  salidaId: string;

  @PrimaryColumn({ name: 'cuerpo_agua_id', type: 'uuid' })
  cuerpoAguaId: string;
}

@Entity({ schema: 'field', name: 'muestreos' })
export class MuestreoOrm {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ name: 'salida_id', type: 'uuid' })
  salidaId: string;

  @Column({ name: 'cuerpo_agua_id', type: 'uuid' })
  cuerpoAguaId: string;

  @Column({ name: 'tecnico_id', type: 'uuid' })
  tecnicoId: string;

  @Column({ type: 'text' })
  tipo: string;

  @Column({ type: 'timestamptz' })
  fecha: Date;

  @Column({ type: 'text' })
  estado: string;

  @Column({ name: 'publicado_por', type: 'uuid', nullable: true })
  publicadoPor: string | null;

  @Column({ name: 'publicado_en', type: 'timestamptz', nullable: true })
  publicadoEn: Date | null;

  @Column({ type: 'text', nullable: true })
  observaciones: string | null;
}

@Entity({ schema: 'field', name: 'analisis_turbidez' })
export class AnalisisTurbidezOrm {
  @PrimaryColumn({ name: 'muestreo_id', type: 'uuid' })
  muestreoId: string;

  @Column({ type: 'numeric', precision: 8, scale: 2, transformer: numerico })
  ntu: number;

  @Column({ type: 'text' })
  clasificacion: string;
}

@Entity({ schema: 'field', name: 'analisis_caudal' })
export class AnalisisCaudalOrm {
  @PrimaryColumn({ name: 'muestreo_id', type: 'uuid' })
  muestreoId: string;

  @Column({ type: 'numeric', precision: 8, scale: 2, transformer: numerico })
  ancho: number;

  @Column({ name: 'profundidad_media', type: 'numeric', precision: 8, scale: 2, transformer: numerico })
  profundidadMedia: number;

  @Column({ type: 'numeric', precision: 8, scale: 3, transformer: numerico })
  velocidad: number;

  @Column({ type: 'numeric', precision: 10, scale: 4, transformer: numerico })
  area: number;

  @Column({ type: 'numeric', precision: 12, scale: 4, transformer: numerico })
  caudal: number;
}

/** pH, oxígeno disuelto (mg/L) y temperatura (°C): un valor y, si aplica, su clasificación. */
@Entity({ schema: 'field', name: 'analisis_parametro' })
export class AnalisisParametroOrm {
  @PrimaryColumn({ name: 'muestreo_id', type: 'uuid' })
  muestreoId: string;

  @Column({ type: 'numeric', precision: 8, scale: 2, transformer: numerico })
  valor: number;

  @Column({ type: 'text', nullable: true })
  clasificacion: string | null;
}

@Entity({ schema: 'field', name: 'muestreo_medios' })
export class MuestreoMedioOrm {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ name: 'muestreo_id', type: 'uuid' })
  muestreoId: string;

  @Column({ type: 'text' })
  tipo: string;

  @Column()
  url: string;
}

export const ENTIDADES_ORM = [
  SalidaCampoOrm,
  SalidaTecnicoOrm,
  SalidaCuerpoAguaOrm,
  MuestreoOrm,
  AnalisisTurbidezOrm,
  AnalisisCaudalOrm,
  AnalisisParametroOrm,
  MuestreoMedioOrm,
];
