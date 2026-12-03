import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { TipoMuestreo } from '../../domain/muestreo';

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const MENSAJE_FECHA = 'La fecha debe tener formato AAAA-MM-DD';

export class CrearSalidaCampoDto {
  @IsString() @IsNotEmpty() @MaxLength(1_000)
  descripcion: string;

  @Matches(FECHA, { message: MENSAJE_FECHA })
  fechaInicio: string;

  @Matches(FECHA, { message: MENSAJE_FECHA })
  fechaFin: string;

  @IsArray() @ArrayNotEmpty() @ArrayMaxSize(50) @IsUUID('all', { each: true })
  tecnicoIds: string[];

  @IsArray() @ArrayNotEmpty() @ArrayMaxSize(50) @IsUUID('all', { each: true })
  cuerpoAguaIds: string[];
}

export class EditarSalidaCampoDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(1_000)
  descripcion?: string;

  @IsOptional() @Matches(FECHA, { message: MENSAJE_FECHA })
  fechaInicio?: string;

  @IsOptional() @Matches(FECHA, { message: MENSAJE_FECHA })
  fechaFin?: string;

  @IsOptional() @IsArray() @ArrayNotEmpty() @ArrayMaxSize(50) @IsUUID('all', { each: true })
  tecnicoIds?: string[];

  @IsOptional() @IsArray() @ArrayNotEmpty() @ArrayMaxSize(50) @IsUUID('all', { each: true })
  cuerpoAguaIds?: string[];
}

export class ListarSalidasQuery {
  @IsOptional() @IsUUID() departamentoId?: string;
  @IsOptional() @IsUUID() cuerpoAguaId?: string;
  @IsOptional() @IsUUID() tecnicoId?: string;
  @IsOptional() @Matches(FECHA, { message: MENSAJE_FECHA }) desde?: string;
  @IsOptional() @Matches(FECHA, { message: MENSAJE_FECHA }) hasta?: string;
}

export class RegistrarMuestreoDto {
  @IsUUID()
  cuerpoAguaId: string;

  @IsEnum(TipoMuestreo)
  tipo: TipoMuestreo;

  /** TURBIDEZ: turbidez en NTU */
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) @Max(100_000)
  ntu?: number;

  /** CAUDAL: ancho (m), profundidad media (m) y velocidad media (m/s) */
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) @Max(100_000)
  ancho?: number;

  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) @Max(100_000)
  profundidadMedia?: number;

  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) @Max(100_000)
  velocidad?: number;

  /** PH, OXIGENO_DISUELTO (mg/L) o TEMPERATURA (°C). El rango válido lo decide el dominio por tipo. */
  @IsOptional() @Type(() => Number) @IsNumber() @Min(-100) @Max(100_000)
  valor?: number;

  @IsOptional() @IsString() @MaxLength(1_000)
  observaciones?: string;
}

export class ReporteQuery {
  @IsOptional() @Matches(FECHA, { message: MENSAJE_FECHA }) desde?: string;
  @IsOptional() @Matches(FECHA, { message: MENSAJE_FECHA }) hasta?: string;
}
