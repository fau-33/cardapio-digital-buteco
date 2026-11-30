import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { IsIntegerLike } from '../../common/validation/validation.js';

export class CreateCategoryDto {
  @IsOptional()
  @IsString()
  @Matches(/^[a-zA-Z0-9_-]{1,64}$/, {
    message: 'O id da categoria deve conter apenas letras, números, "-" ou "_".',
  })
  id?: string;

  @IsString({ message: 'O nome da categoria é obrigatório.' })
  @IsNotEmpty({ message: 'O nome da categoria é obrigatório.' })
  @MaxLength(120)
  name: string;

  @IsOptional()
  @IsIntegerLike({ message: 'A ordem da categoria deve ser um número inteiro.' })
  order?: number | string;
}

export class UpdateCategoryDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'O nome da categoria não pode ficar vazio.' })
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsIntegerLike({ message: 'A ordem da categoria deve ser um número inteiro.' })
  order?: number | string;
}
