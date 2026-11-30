import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  isForeignKeyViolation,
  omitUndefined,
} from './validation.js';
import { LoginDto, RegisterDto } from '../../auth/dto/auth.dto.js';
import { CreateCategoryDto } from '../../categories/dto/category.dto.js';
import {
  CreateProductDto,
  UpdateProductDto,
} from '../../products/dto/product.dto.js';

async function errorsFor<T extends object>(cls: new () => T, plain: object) {
  const errors = await validate(plainToInstance(cls, plain));
  return errors.map((e) => e.property);
}

describe('validação de entrada', () => {
  it.each([
    ['17.00', true],
    ['5', true],
    ['0.5', true],
    ['abc', false],
    ['-1.00', false],
    ['10.999', false],
    ['', false],
  ])('preço "%s" válido? %s', async (price, valid) => {
    const errors = await errorsFor(CreateProductDto, {
      name: 'Heineken',
      price,
      categoryId: 'cat-1',
    });
    expect(errors.includes('price')).toBe(!valid);
  });

  it('login não limita o tamanho da senha (senhas antigas continuam válidas)', async () => {
    const password = 'x'.repeat(200);
    expect(await errorsFor(LoginDto, { email: 'a@b.com', password })).toEqual([]);
    expect(await errorsFor(RegisterDto, { email: 'a@b.com', password })).toEqual([
      'password',
    ]);
  });

  it('edição aceita textos longos já salvos no banco', async () => {
    const errors = await errorsFor(UpdateProductDto, {
      name: 'n'.repeat(300),
      description: 'd'.repeat(5000),
      price: '12.00',
    });
    expect(errors).toEqual([]);
  });

  it('exige nome e categoria ao criar produto', async () => {
    const errors = await errorsFor(CreateProductDto, { price: '10.00' });
    expect(errors).toEqual(expect.arrayContaining(['name', 'categoryId']));
  });

  it('aceita atualização parcial apenas com isActive', async () => {
    await expect(
      errorsFor(UpdateProductDto, { isActive: false }),
    ).resolves.toEqual([]);
  });

  it('rejeita isActive não booleano', async () => {
    await expect(
      errorsFor(UpdateProductDto, { isActive: 'sim' }),
    ).resolves.toEqual(['isActive']);
  });

  it.each([
    [3, true],
    ['4', true],
    ['-1', true],
    [1.5, false],
    ['abc', false],
  ])('ordem de categoria %s válida? %s', async (order, valid) => {
    const errors = await errorsFor(CreateCategoryDto, { name: 'Drinks', order });
    expect(errors.includes('order')).toBe(!valid);
  });

  it('isForeignKeyViolation reconhece o código 23503 direto ou em cause', () => {
    expect(isForeignKeyViolation({ code: '23503' })).toBe(true);
    expect(isForeignKeyViolation({ cause: { code: '23503' } })).toBe(true);
    expect(isForeignKeyViolation({ code: '23505' })).toBe(false);
    expect(isForeignKeyViolation(null)).toBe(false);
  });

  it('omitUndefined remove apenas chaves indefinidas', () => {
    expect(omitUndefined({ a: 1, b: undefined, c: null, d: false })).toEqual({
      a: 1,
      c: null,
      d: false,
    });
  });
});
