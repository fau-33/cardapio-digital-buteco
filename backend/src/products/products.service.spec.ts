import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ProductsService } from './products.service.js';
import { createDrizzleMock } from '../../test/utils/drizzle-mock.js';

const product = {
  id: 'p1',
  categoryId: 'cat-petiscos',
  name: 'Arrumadinho',
  description: '',
  price: '45.00',
  imageUrl: null,
  isNovelty: false,
  isActive: true,
  createdAt: new Date('2026-01-01T12:00:00Z'),
};

describe('ProductsService', () => {
  let mock: ReturnType<typeof createDrizzleMock>;
  let service: ProductsService;

  beforeEach(() => {
    mock = createDrizzleMock();
    service = new ProductsService(mock.db as never);
  });

  it('findAll lista apenas produtos ativos (cardápio público)', async () => {
    mock.queueResult([product]);
    await expect(service.findAll()).resolves.toEqual([product]);
    expect(mock.argsOf('where')).toHaveLength(1);
    expect(mock.argsOf('orderBy')).toHaveLength(1);
  });

  it('findAllAdmin lista todos os produtos sem filtro de status', async () => {
    mock.queueResult([product, { ...product, id: 'p2', isActive: false }]);
    const result = await service.findAllAdmin();
    expect(result).toHaveLength(2);
    expect(mock.argsOf('where')).toHaveLength(0);
  });

  it('findOne retorna o produto ativo', async () => {
    mock.queueResult([product]);
    await expect(service.findOne('p1')).resolves.toEqual(product);
  });

  it('findOne lança 404 quando o produto não existe ou está pausado', async () => {
    mock.queueResult([]);
    await expect(service.findOne('nope')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('create aplica valores padrão e normaliza imageUrl vazia', async () => {
    mock.queueResult([product]);
    await service.create({
      name: 'Arrumadinho',
      price: '45.00',
      categoryId: 'cat-petiscos',
      imageUrl: '   ',
    });

    const [[values]] = mock.argsOf('values') as [[Record<string, unknown>]];
    expect(values).toMatchObject({
      name: 'Arrumadinho',
      description: '',
      price: '45.00',
      imageUrl: null,
      categoryId: 'cat-petiscos',
      isNovelty: false,
      isActive: true,
    });
    expect(typeof values.id).toBe('string');
  });

  it('create converte violação de FK (categoria inexistente) em 400', async () => {
    mock.queueResult(Object.assign(new Error('fk'), { code: '23503' }));
    await expect(
      service.create({ name: 'X', price: '1.00', categoryId: 'cat-x' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('create propaga erros inesperados do banco', async () => {
    mock.queueResult(new Error('db offline'));
    await expect(
      service.create({ name: 'X', price: '1.00', categoryId: 'cat-x' }),
    ).rejects.toThrow('db offline');
  });

  it('update (pausar) envia apenas os campos definidos', async () => {
    mock.queueResult([{ ...product, isActive: false }]);
    const updated = await service.update('p1', {
      isActive: false,
      name: undefined,
      price: undefined,
    });

    expect(updated.isActive).toBe(false);
    const [[setArgs]] = mock.argsOf('set') as [[Record<string, unknown>]];
    expect(setArgs).toEqual({ isActive: false });
  });

  it('update normaliza imageUrl em branco para null', async () => {
    mock.queueResult([product]);
    await service.update('p1', { imageUrl: '  ' });
    const [[setArgs]] = mock.argsOf('set') as [[Record<string, unknown>]];
    expect(setArgs).toEqual({ imageUrl: null });
  });

  it('update lança 404 quando o produto não existe', async () => {
    mock.queueResult([]);
    await expect(
      service.update('nope', { name: 'Novo' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('update converte violação de FK em 400', async () => {
    const fkError = Object.assign(new Error('wrapped'), {
      cause: { code: '23503' },
    });
    mock.queueResult(fkError);
    await expect(
      service.update('p1', { categoryId: 'cat-x' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('remove exclui e retorna o produto', async () => {
    mock.queueResult([product]);
    await expect(service.remove('p1')).resolves.toEqual(product);
  });

  it('remove lança 404 quando o produto não existe', async () => {
    mock.queueResult([]);
    await expect(service.remove('nope')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
