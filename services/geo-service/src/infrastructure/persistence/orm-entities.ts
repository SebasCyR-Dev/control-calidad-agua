/**
 * Entidades de TypeORM: modelo de PERSISTENCIA, distinto del modelo de dominio.
 * Los repositorios traducen entre ambos, así el dominio no depende del ORM.
 */
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
} from 'typeorm';

export interface PuntoGeoJson {
  type: 'Point';
  coordinates: [number, number]; // [longitud, latitud]
}

@Entity({ schema: 'geo', name: 'departamentos' })
export class DepartamentoOrm {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ unique: true })
  nombre: string;
}

@Entity({ schema: 'geo', name: 'municipios' })
export class MunicipioOrm {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ name: 'departamento_id' })
  departamentoId: string;

  @ManyToOne(() => DepartamentoOrm, { nullable: false })
  @JoinColumn({ name: 'departamento_id' })
  departamento: DepartamentoOrm;

  @Column()
  nombre: string;
}

@Entity({ schema: 'geo', name: 'comunidades' })
export class ComunidadOrm {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ name: 'municipio_id' })
  municipioId: string;

  @ManyToOne(() => MunicipioOrm, { nullable: false })
  @JoinColumn({ name: 'municipio_id' })
  municipio: MunicipioOrm;

  @Column()
  nombre: string;
}

@Entity({ schema: 'geo', name: 'cuerpos_agua' })
export class CuerpoAguaOrm {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ name: 'comunidad_id' })
  comunidadId: string;

  @ManyToOne(() => ComunidadOrm, { nullable: false })
  @JoinColumn({ name: 'comunidad_id' })
  comunidad: ComunidadOrm;

  @Column()
  nombre: string;

  @Column({ type: 'text' })
  tipo: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string | null;

  @Column({ type: 'text', nullable: true })
  articulo: string | null;

  @Column({ type: 'geography', spatialFeatureType: 'Point', srid: 4326 })
  ubicacion: PuntoGeoJson;

  @Column({ default: true })
  activo: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @OneToMany(() => MedioOrm, (medio) => medio.cuerpoAgua)
  medios: MedioOrm[];
}

@Entity({ schema: 'geo', name: 'medios' })
export class MedioOrm {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ name: 'cuerpo_agua_id' })
  cuerpoAguaId: string;

  @ManyToOne(() => CuerpoAguaOrm, (cuerpo) => cuerpo.medios, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'cuerpo_agua_id' })
  cuerpoAgua: CuerpoAguaOrm;

  @Column({ type: 'text' })
  tipo: string;

  @Column()
  url: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

export const ENTIDADES_ORM = [
  DepartamentoOrm,
  MunicipioOrm,
  ComunidadOrm,
  CuerpoAguaOrm,
  MedioOrm,
];
