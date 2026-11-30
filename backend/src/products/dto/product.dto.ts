import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
} from 'class-validator';

const PRICE_REGEX = /^\d{1,8}(\.\d{1,2})?$/;
const PRICE_MESSAGE =
  'O preço deve ser um valor positivo com até 8 dígitos inteiros e 2 casas decimais (ex.: "17.00").';

export class CreateProductDto {
  @IsString({ message: 'O nome do produto é obrigatório.' })
  @IsNotEmpty({ message: 'O nome do produto é obrigatório.' })
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString({ message: PRICE_MESSAGE })
  @Matches(PRICE_REGEX, { message: PRICE_MESSAGE })
  price: string;

  @IsOptional()
  @IsString()
  imageUrl?: string | null;

  @IsString({ message: 'A categoria é obrigatória.' })
  @IsNotEmpty({ message: 'A categoria é obrigatória.' })
  categoryId: string;

  @IsOptional()
  @IsBoolean()
  isNovelty?: boolean;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateProductDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'O nome do produto não pode ficar vazio.' })
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString({ message: PRICE_MESSAGE })
  @Matches(PRICE_REGEX, { message: PRICE_MESSAGE })
  price?: string;

  @IsOptional()
  @IsString()
  imageUrl?: string | null;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'A categoria não pode ficar vazia.' })
  categoryId?: string;

  @IsOptional()
  @IsBoolean()
  isNovelty?: boolean;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
