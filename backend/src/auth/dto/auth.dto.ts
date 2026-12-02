import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class LoginDto {
  @IsString({ message: 'O e-mail é obrigatório.' })
  @IsNotEmpty({ message: 'O e-mail é obrigatório.' })
  @MaxLength(255)
  email: string;

  @IsString({ message: 'A senha é obrigatória.' })
  @IsNotEmpty({ message: 'A senha é obrigatória.' })
  password: string;
}

export class RegisterDto {
  @IsString({ message: 'O e-mail é obrigatório.' })
  @IsNotEmpty({ message: 'O e-mail é obrigatório.' })
  @MaxLength(255)
  email: string;

  @IsString({ message: 'A senha é obrigatória.' })
  @IsNotEmpty({ message: 'A senha é obrigatória.' })
  @MaxLength(128)
  password: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string;
}

export class UpdateProfileDto {
  @IsString({ message: 'O nome é obrigatório.' })
  @IsNotEmpty({ message: 'O nome é obrigatório.' })
  @MaxLength(255, { message: 'O nome deve ter no máximo 255 caracteres.' })
  name: string;
}

export class ForgotPasswordDto {
  @IsString({ message: 'O e-mail é obrigatório.' })
  @IsNotEmpty({ message: 'O e-mail é obrigatório.' })
  @MaxLength(255)
  email: string;
}

export class ResetPasswordDto {
  @IsString({ message: 'O e-mail é obrigatório.' })
  @IsNotEmpty({ message: 'O e-mail é obrigatório.' })
  @MaxLength(255)
  email: string;

  @IsString({ message: 'O token é obrigatório.' })
  @IsNotEmpty({ message: 'O token é obrigatório.' })
  @MaxLength(256)
  token: string;

  @IsString({ message: 'A nova senha é obrigatória.' })
  @IsNotEmpty({ message: 'A nova senha é obrigatória.' })
  @MaxLength(128)
  newPassword: string;
}
