import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { TipoCuerpoAgua } from '../../domain/cuerpo-agua';

export class CrearCuerpoAguaDto {
  @IsUUID()
  comunidadId: string;

  @IsString() @IsNotEmpty() @MaxLength(120)
  nombre: string;

  @IsEnum(TipoCuerpoAgua)
  tipo: TipoCuerpoAgua;

  @IsOptional() @IsString() @MaxLength(2_000)
  descripcion?: string | null;

  /** Artículo informativo que redacta el administrador. */
  @IsOptional() @IsString() @MaxLength(20_000)
  articulo?: string | null;

  @IsNumber() @Min(-90) @Max(90)
  latitud: number;

  @IsNumber() @Min(-180) @Max(180)
  longitud: number;
}

export class EditarCuerpoAguaDto {
  @IsOptional() @IsUUID()
  comunidadId?: string;

  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(120)
  nombre?: string;

  @IsOptional() @IsEnum(TipoCuerpoAgua)
  tipo?: TipoCuerpoAgua;

  @IsOptional() @IsString() @MaxLength(2_000)
  descripcion?: string | null;

  @IsOptional() @IsString() @MaxLength(20_000)
  articulo?: string | null;

  @IsOptional() @IsNumber() @Min(-90) @Max(90)
  latitud?: number;

  @IsOptional() @IsNumber() @Min(-180) @Max(180)
  longitud?: number;

  /** false = dar de baja, true = reactivar */
  @IsOptional() @IsBoolean()
  activo?: boolean;
}

export class ListarCuerposAguaQuery {
  @IsOptional() @IsUUID()
  comunidadId?: string;

  @IsOptional() @IsUUID()
  municipioId?: string;

  @IsOptional() @IsUUID()
  departamentoId?: string;

  @IsOptional() @IsEnum(TipoCuerpoAgua)
  tipo?: TipoCuerpoAgua;

  /** Lista separada por comas: ?ids=uuid1,uuid2 (la usan otros servicios para resolver nombres). */
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.split(',').filter(Boolean) : value))
  @IsArray() @ArrayMaxSize(200) @IsUUID('all', { each: true })
  ids?: string[];

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  inactivos?: boolean;
}
