import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

const PRICE_REGEX = /^\d{1,8}(\.\d{1,2})?$/;
const PRICE_MESSAGE =
  'O preço deve ser um valor numérico positivo com até 2 casas decimais (ex.: "17.00").';

export class CreateProductDto {
  @IsString({ message: 'O nome do produto é obrigatório.' })
  @IsNotEmpty({ message: 'O nome do produto é obrigatório.' })
  @MaxLength(200)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsString({ message: PRICE_MESSAGE })
  @Matches(PRICE_REGEX, { message: PRICE_MESSAGE })
  price: string;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  imageUrl?: string | null;

  @IsString({ message: 'A categoria é obrigatória.' })
  @IsNotEmpty({ message: 'A categoria é obrigatória.' })
  @MaxLength(64)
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
  @MaxLength(200)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsOptional()
  @IsString({ message: PRICE_MESSAGE })
  @Matches(PRICE_REGEX, { message: PRICE_MESSAGE })
  price?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  imageUrl?: string | null;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'A categoria não pode ficar vazia.' })
  @MaxLength(64)
  categoryId?: string;

  @IsOptional()
  @IsBoolean()
  isNovelty?: boolean;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
