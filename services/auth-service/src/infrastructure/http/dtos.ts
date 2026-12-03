import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Rol } from '../../domain/rol';

export class CrearUsuarioDto {
  @IsString() @IsNotEmpty() @MaxLength(100)
  nombre: string;

  @IsEmail()
  email: string;

  @IsString() @MinLength(8) @MaxLength(72)
  password: string;

  @IsEnum(Rol)
  rol: Rol;
}

export class EditarUsuarioDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(100)
  nombre?: string;

  @IsOptional() @IsEmail()
  email?: string;

  @IsOptional() @IsString() @MinLength(8) @MaxLength(72)
  password?: string;

  @IsOptional() @IsEnum(Rol)
  rol?: Rol;

  /** false = dar de baja, true = reactivar */
  @IsOptional() @IsBoolean()
  activo?: boolean;
}

export class LoginDto {
  @IsEmail()
  email: string;

  @IsString() @IsNotEmpty() @MaxLength(72)
  password: string;
}
