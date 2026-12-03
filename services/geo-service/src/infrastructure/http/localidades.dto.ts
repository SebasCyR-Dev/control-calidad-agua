import { IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

const NOMBRE_MAX = 120;

export class CrearDepartamentoDto {
  @IsString() @IsNotEmpty() @MaxLength(NOMBRE_MAX)
  nombre: string;
}
export class EditarDepartamentoDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(NOMBRE_MAX)
  nombre?: string;
}

export class CrearMunicipioDto {
  @IsUUID()
  departamentoId: string;

  @IsString() @IsNotEmpty() @MaxLength(NOMBRE_MAX)
  nombre: string;
}
export class EditarMunicipioDto {
  @IsOptional() @IsUUID()
  departamentoId?: string;

  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(NOMBRE_MAX)
  nombre?: string;
}
export class ListarMunicipiosQuery {
  @IsOptional() @IsUUID()
  departamentoId?: string;
}

export class CrearComunidadDto {
  @IsUUID()
  municipioId: string;

  @IsString() @IsNotEmpty() @MaxLength(NOMBRE_MAX)
  nombre: string;
}
export class EditarComunidadDto {
  @IsOptional() @IsUUID()
  municipioId?: string;

  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(NOMBRE_MAX)
  nombre?: string;
}
export class ListarComunidadesQuery {
  @IsOptional() @IsUUID()
  municipioId?: string;

  @IsOptional() @IsUUID()
  departamentoId?: string;
}
