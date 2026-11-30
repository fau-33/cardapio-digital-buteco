import { NotFoundException } from '@nestjs/common';
import { CategoriesService } from './categories.service.js';
import { createDrizzleMock } from '../../test/utils/drizzle-mock.js';

const createdAt = new Date('2026-01-01T15:00:00Z');

describe('CategoriesService', () => {
  let mock: ReturnType<typeof createDrizzleMock>;
  let service: CategoriesService;

  beforeEach(() => {
    mock = createDrizzleMock();
    service = new CategoriesService(mock.db as never);
  });

  it('getMenu agrupa os produtos ativos dentro de cada categoria', async () => {
    mock.queueResult(
      [
        { id: 'cat-petiscos', name: 'Petiscos', order: 1, createdAt },
        { id: 'cat-caldos', name: 'Caldos', order: 2, createdAt },
        { id: 'cat-vazia', name: 'Vazia', order: 3, createdAt },
      ],
      [
        { id: 'p1', categoryId: 'cat-petiscos', name: 'Arrumadinho', createdAt },
        { id: 'p2', categoryId: 'cat-caldos', name: 'Caldo Verde', createdAt },
        { id: 'p3', categoryId: 'cat-petiscos', name: 'Escondidinho', createdAt },
        { id: 'p4', categoryId: 'cat-orfa', name: 'Órfão', createdAt },
      ],
    );

    const menu = await service.getMenu();

    expect(menu.map((c) => c.id)).toEqual([
      'cat-petiscos',
      'cat-caldos',
      'cat-vazia',
    ]);
    expect(menu[0].products.map((p) => p.id)).toEqual(['p1', 'p3']);
    expect(menu[1].products.map((p) => p.id)).toEqual(['p2']);
    expect(menu[2].products).toEqual([]);
    expect(typeof menu[0].createdAt).toBe('string');
    expect(typeof menu[0].products[0].createdAt).toBe('string');
  });

  it('getMenu dispara as duas consultas em paralelo', async () => {
    mock.queueResult([], []);
    await service.getMenu();
    expect(mock.db.select).toHaveBeenCalledTimes(2);
  });

  it('findAll formata createdAt para o horário de Brasília', async () => {
    mock.queueResult([{ id: 'c1', name: 'Petiscos', order: 1, createdAt }]);
    const [category] = await service.findAll();
    expect(category.createdAt).toBe(
      createdAt.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }),
    );
  });

  it('create converte ordem em texto para inteiro e gera id', async () => {
    mock.queueResult([{ id: 'cat-x', name: 'Drinks', order: 4, createdAt }]);
    await service.create({ name: 'Drinks', order: '4' });
    const [[values]] = mock.argsOf('values') as [[Record<string, unknown>]];
    expect(values.order).toBe(4);
    expect(String(values.id)).toMatch(/^cat-/);
  });

  it('create usa ordem 0 quando o valor é inválido', async () => {
    mock.queueResult([{ id: 'cat-x', name: 'Drinks', order: 0, createdAt }]);
    await service.create({ name: 'Drinks', order: 'abc' });
    const [[values]] = mock.argsOf('values') as [[Record<string, unknown>]];
    expect(values.order).toBe(0);
  });

  it('update lança 404 quando a categoria não existe', async () => {
    mock.queueResult([]);
    await expect(
      service.update('nope', { name: 'X' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('update mantém a ordem atual quando o novo valor é inválido', async () => {
    mock.queueResult(
      [{ id: 'c1', name: 'Petiscos', order: 7, createdAt }],
      [{ id: 'c1', name: 'Petiscos', order: 7, createdAt }],
    );
    await service.update('c1', { order: 'abc' });
    const [[setArgs]] = mock.argsOf('set') as [[Record<string, unknown>]];
    expect(setArgs).toEqual({ order: 7 });
  });

  it('remove lança 404 quando a categoria não existe', async () => {
    mock.queueResult([]);
    await expect(service.remove('nope')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('remove exclui a categoria existente', async () => {
    mock.queueResult([{ id: 'c1', name: 'Petiscos', order: 1, createdAt }], []);
    await expect(service.remove('c1')).resolves.toEqual({
      message: 'Categoria removida com sucesso!',
    });
    expect(mock.db.delete).toHaveBeenCalledTimes(1);
  });
});
