import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AuthController } from './auth/auth.controller.js';
import { AuthService } from './auth/auth.service.js';
import { JwtStrategy } from './auth/strategies/jwt.strategy.js';
import { CategoriesController } from './categories/categories.controller.js';
import { CategoriesService } from './categories/categories.service.js';
import { createValidationPipe } from './common/validation/validation.js';
import { ProductsController } from './products/products.controller.js';
import { ProductsService } from './products/products.service.js';
import { CloudinaryService } from './upload/cloudinary.service.js';

const JWT_SECRET = 'integration-test-secret';

const validProduct = {
  name: 'Heineken Long Neck',
  price: '17.00',
  categoryId: 'cat-cervejas',
  description: 'Gelada',
};

describe('API HTTP (controllers + guards + ValidationPipe)', () => {
  let app: INestApplication<App>;
  let token: string;

  const productsService = {
    findAll: vi.fn(),
    findAllAdmin: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };
  const categoriesService = {
    findAll: vi.fn(),
    getMenu: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };
  const authService = {
    register: vi.fn(),
    login: vi.fn(),
    getProfile: vi.fn(),
    updateProfile: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
    generateAccessToken: vi.fn(),
  };
  const cloudinaryService = { uploadProductImage: vi.fn() };
  const config: Record<string, string> = { JWT_SECRET };
  const configService = {
    get: (key: string) => config[key],
    getOrThrow: (key: string) => {
      if (!config[key]) throw new Error(`missing ${key}`);
      return config[key];
    },
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        PassportModule.register({ defaultStrategy: 'jwt' }),
        JwtModule.register({ secret: JWT_SECRET, signOptions: { expiresIn: '1h' } }),
      ],
      controllers: [ProductsController, CategoriesController, AuthController],
      providers: [
        JwtStrategy,
        { provide: ConfigService, useValue: configService },
        { provide: ProductsService, useValue: productsService },
        { provide: CategoriesService, useValue: categoriesService },
        { provide: AuthService, useValue: authService },
        { provide: CloudinaryService, useValue: cloudinaryService },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(createValidationPipe());
    await app.init();

    token = moduleRef
      .get(JwtService)
      .sign({ sub: 'u1', email: 'admin@gmail.com', name: 'Papá' });
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  const auth = () => ({ Authorization: `Bearer ${token}` });

  describe('cardápio público', () => {
    it('GET /categories/menu é público e retorna categorias com produtos', async () => {
      const menu = [{ id: 'cat-1', name: 'Petiscos', products: [{ id: 'p1' }] }];
      categoriesService.getMenu.mockResolvedValue(menu);
      const res = await request(app.getHttpServer()).get('/categories/menu');
      expect(res.status).toBe(200);
      expect(res.body).toEqual(menu);
    });

    it('GET /products é público', async () => {
      productsService.findAll.mockResolvedValue([{ id: 'p1' }]);
      const res = await request(app.getHttpServer()).get('/products');
      expect(res.status).toBe(200);
      expect(res.body).toEqual([{ id: 'p1' }]);
    });

    it('GET /categories é público', async () => {
      categoriesService.findAll.mockResolvedValue([]);
      await request(app.getHttpServer()).get('/categories').expect(200);
    });
  });

  describe('proteção JwtAuthGuard', () => {
    it.each([
      ['get', '/products/all'],
      ['post', '/products'],
      ['put', '/products/p1'],
      ['patch', '/products/p1'],
      ['delete', '/products/p1'],
      ['post', '/products/upload-image'],
      ['post', '/categories'],
      ['put', '/categories/c1'],
      ['patch', '/categories/c1'],
      ['delete', '/categories/c1'],
    ] as const)('%s %s exige token (401)', async (method, url) => {
      const res = await request(app.getHttpServer())[method](url).send({});
      expect(res.status).toBe(401);
      expect(productsService.create).not.toHaveBeenCalled();
      expect(categoriesService.create).not.toHaveBeenCalled();
    });

    it('rejeita token assinado com outro segredo', async () => {
      const forged = new JwtService({ secret: 'outro' }).sign({ sub: 'x' });
      await request(app.getHttpServer())
        .get('/products/all')
        .set('Authorization', `Bearer ${forged}`)
        .expect(401);
    });

    it('rejeita token expirado', async () => {
      const expired = new JwtService({ secret: JWT_SECRET }).sign(
        { sub: 'u1', exp: Math.floor(Date.now() / 1000) - 60 },
      );
      await request(app.getHttpServer())
        .get('/products/all')
        .set('Authorization', `Bearer ${expired}`)
        .expect(401);
    });

    it('GET /products/all com token válido lista inclusive pausados', async () => {
      productsService.findAllAdmin.mockResolvedValue([{ id: 'p1', isActive: false }]);
      const res = await request(app.getHttpServer()).get('/products/all').set(auth());
      expect(res.status).toBe(200);
      expect(res.body).toEqual([{ id: 'p1', isActive: false }]);
    });
  });

  describe('produtos (admin)', () => {
    it('POST /products cria produto válido e descarta campos desconhecidos', async () => {
      productsService.create.mockResolvedValue({ id: 'p1', ...validProduct });
      const res = await request(app.getHttpServer())
        .post('/products')
        .set(auth())
        .send({ ...validProduct, id: 'forjado', createdAt: '2020-01-01', hacker: true });

      expect(res.status).toBe(201);
      const [payload] = productsService.create.mock.calls[0];
      expect(payload).toMatchObject(validProduct);
      expect(payload).not.toHaveProperty('id');
      expect(payload).not.toHaveProperty('hacker');
      expect(payload).not.toHaveProperty('createdAt');
    });

    it.each([
      [{ ...validProduct, price: 'abc' }, 'preço inválido'],
      [{ ...validProduct, price: '-5' }, 'preço negativo'],
      [{ ...validProduct, name: '' }, 'nome vazio'],
      [{ price: '10.00', categoryId: 'cat-1' }, 'sem nome'],
      [{ name: 'X', price: '10.00' }, 'sem categoria'],
      [{ ...validProduct, isNovelty: 'sim' }, 'isNovelty não booleano'],
    ])('POST /products rejeita %j (%s) com 400', async (body) => {
      const res = await request(app.getHttpServer())
        .post('/products')
        .set(auth())
        .send(body);
      expect(res.status).toBe(400);
      expect(productsService.create).not.toHaveBeenCalled();
    });

    it('PUT /products/:id edita o produto', async () => {
      productsService.update.mockResolvedValue({ id: 'p1', name: 'Novo' });
      const res = await request(app.getHttpServer())
        .put('/products/p1')
        .set(auth())
        .send({ name: 'Novo', price: '20.50' });
      expect(res.status).toBe(200);
      expect(productsService.update).toHaveBeenCalledWith(
        'p1',
        expect.objectContaining({ name: 'Novo', price: '20.50' }),
      );
    });

    it('PATCH /products/:id pausa o produto (isActive=false)', async () => {
      productsService.update.mockResolvedValue({ id: 'p1', isActive: false });
      const res = await request(app.getHttpServer())
        .patch('/products/p1')
        .set(auth())
        .send({ isActive: false });
      expect(res.status).toBe(200);
      expect(res.body.isActive).toBe(false);
      const [, payload] = productsService.update.mock.calls[0];
      expect(payload.isActive).toBe(false);
    });

    it('PATCH /products/:id rejeita isActive inválido', async () => {
      await request(app.getHttpServer())
        .patch('/products/p1')
        .set(auth())
        .send({ isActive: 'pausado' })
        .expect(400);
      expect(productsService.update).not.toHaveBeenCalled();
    });

    it('DELETE /products/:id exclui com token', async () => {
      productsService.remove.mockResolvedValue({ id: 'p1' });
      await request(app.getHttpServer()).delete('/products/p1').set(auth()).expect(200);
      expect(productsService.remove).toHaveBeenCalledWith('p1');
    });
  });

  describe('upload de imagem', () => {
    it('rejeita arquivo que não é imagem', async () => {
      const res = await request(app.getHttpServer())
        .post('/products/upload-image')
        .set(auth())
        .attach('file', Buffer.from('hello'), { filename: 'a.txt', contentType: 'text/plain' });
      expect(res.status).toBe(400);
      expect(cloudinaryService.uploadProductImage).not.toHaveBeenCalled();
    });

    it('rejeita requisição sem arquivo', async () => {
      await request(app.getHttpServer())
        .post('/products/upload-image')
        .set(auth())
        .expect(400);
    });

    it('rejeita arquivo acima de 15 MB (413)', async () => {
      const res = await request(app.getHttpServer())
        .post('/products/upload-image')
        .set(auth())
        .attach('file', Buffer.alloc(15 * 1024 * 1024 + 1), {
          filename: 'big.jpg',
          contentType: 'image/jpeg',
        });
      expect(res.status).toBe(413);
      expect(cloudinaryService.uploadProductImage).not.toHaveBeenCalled();
    });

    it('encaminha imagem válida para o serviço de upload', async () => {
      cloudinaryService.uploadProductImage.mockResolvedValue({ secure_url: 'https://x/y.jpg' });
      const res = await request(app.getHttpServer())
        .post('/products/upload-image')
        .set(auth())
        .attach('file', Buffer.from([0xff, 0xd8, 0xff]), {
          filename: 'foto.jpg',
          contentType: 'image/jpeg',
        });
      expect(res.status).toBe(201);
      expect(cloudinaryService.uploadProductImage).toHaveBeenCalledWith(expect.any(Buffer));
    });
  });

  describe('categorias (admin)', () => {
    it('POST /categories cria com ordem em texto', async () => {
      categoriesService.create.mockResolvedValue({ id: 'cat-1' });
      await request(app.getHttpServer())
        .post('/categories')
        .set(auth())
        .send({ name: 'Drinks', order: '3' })
        .expect(201);
      expect(categoriesService.create).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Drinks', order: '3' }),
      );
    });

    it.each([
      [{ name: '' }],
      [{ name: 'Drinks', order: 'abc' }],
      [{ order: 1 }],
    ])('POST /categories rejeita %j com 400', async (body) => {
      await request(app.getHttpServer())
        .post('/categories')
        .set(auth())
        .send(body)
        .expect(400);
      expect(categoriesService.create).not.toHaveBeenCalled();
    });
  });

  describe('autenticação', () => {
    it('POST /auth/login delega ao serviço com payload válido', async () => {
      authService.login.mockResolvedValue({ accessToken: 'jwt' });
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'admin@gmail.com', password: 'Senha123' });
      expect(res.status).toBe(201);
      expect(res.body).toEqual({ accessToken: 'jwt' });
    });

    it.each([
      [{ email: 'admin@gmail.com' }],
      [{ password: 'Senha123' }],
      [{ email: 123, password: 'Senha123' }],
      [{}],
    ])('POST /auth/login rejeita %j com 400 (antes respondia 500)', async (body) => {
      await request(app.getHttpServer()).post('/auth/login').send(body).expect(400);
      expect(authService.login).not.toHaveBeenCalled();
    });

    it('POST /auth/register cadastra diretamente apenas com email e password sem código secreto', async () => {
      authService.register.mockResolvedValue({ accessToken: 'jwt' });
      const res = await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: 'fau_felix30@hotmail.com', password: '280283Df' })
        .expect(201);
      expect(res.body).toEqual({ accessToken: 'jwt' });
      expect(authService.register).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'fau_felix30@hotmail.com',
          password: '280283Df',
        }),
      );
      const [payload] = authService.register.mock.calls[0];
      expect(payload).not.toHaveProperty('registrationSecret');
    });

    it('POST /auth/register aceita o campo name junto com email e password', async () => {
      authService.register.mockResolvedValue({
        accessToken: 'jwt',
        admin: {
          id: 'u1',
          name: 'Flávio Leandro',
          email: 'fau_felix30@hotmail.com',
        },
      });

      const res = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          name: 'Flávio Leandro',
          email: 'fau_felix30@hotmail.com',
          password: '280283Df',
        })
        .expect(201);

      expect(res.body.admin.name).toBe('Flávio Leandro');
      expect(authService.register).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Flávio Leandro',
          email: 'fau_felix30@hotmail.com',
          password: '280283Df',
        }),
      );
    });

    it('PATCH /auth/profile exige autenticação JWT (401)', async () => {
      await request(app.getHttpServer())
        .patch('/auth/profile')
        .send({ name: 'Flávio Leandro' })
        .expect(401);
      expect(authService.updateProfile).not.toHaveBeenCalled();
    });

    it('PATCH /auth/profile rejeita nome vazio com 400', async () => {
      await request(app.getHttpServer())
        .patch('/auth/profile')
        .set(auth())
        .send({ name: '' })
        .expect(400);
      expect(authService.updateProfile).not.toHaveBeenCalled();
    });

    it('PATCH /auth/profile atualiza o nome do usuário autenticado', async () => {
      authService.updateProfile.mockResolvedValue({
        message: 'Nome atualizado com sucesso!',
        accessToken: 'novo-jwt',
        admin: {
          id: 'u1',
          name: 'Flávio Leandro',
          email: 'admin@gmail.com',
        },
      });

      const res = await request(app.getHttpServer())
        .patch('/auth/profile')
        .set(auth())
        .send({ name: 'Flávio Leandro' })
        .expect(200);

      expect(res.body.admin.name).toBe('Flávio Leandro');
      expect(authService.updateProfile).toHaveBeenCalledWith(
        'u1',
        expect.objectContaining({ name: 'Flávio Leandro' }),
      );
    });

    it('GET /auth/me exige JWT e retorna o perfil autenticado', async () => {
      await request(app.getHttpServer()).get('/auth/me').expect(401);

      authService.getProfile.mockResolvedValue({
        admin: { id: 'u1', name: 'Papá', email: 'admin@gmail.com' },
      });

      const res = await request(app.getHttpServer())
        .get('/auth/me')
        .set(auth())
        .expect(200);

      expect(res.body.admin.name).toBe('Papá');
      expect(authService.getProfile).toHaveBeenCalledWith('u1');
    });

    it('POST /auth/reset-password exige token e nova senha', async () => {
      await request(app.getHttpServer())
        .post('/auth/reset-password')
        .send({ email: 'admin@gmail.com' })
        .expect(400);
      expect(authService.resetPassword).not.toHaveBeenCalled();
    });

    it('GET /auth/google redireciona ao login quando o Google não está configurado', async () => {
      const res = await request(app.getHttpServer()).get('/auth/google');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe(
        'http://localhost:3001/admin/login?error=google_not_configured',
      );
    });
  });
});
