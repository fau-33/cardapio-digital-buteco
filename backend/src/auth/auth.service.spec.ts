import {
  BadRequestException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import * as dns from 'dns';
import { AuthService } from './auth.service.js';
import { createDrizzleMock } from '../../test/utils/drizzle-mock.js';

const JWT_SECRET = 'test-secret-only-for-unit-tests';

function makeService(config: Record<string, string | undefined> = {}) {
  const mock = createDrizzleMock();
  const jwtService = new JwtService({ secret: JWT_SECRET });
  const configService = {
    get: (key: string) => config[key],
  } as unknown as ConfigService;
  const service = new AuthService(mock.db as never, jwtService, configService);
  return { service, mock, jwtService };
}

describe('AuthService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('assertValidRegistrationSecret', () => {
    it('libera cadastro normalmente quando ADMIN_REGISTRATION_SECRET não está configurado', () => {
      const { service } = makeService();
      expect(() =>
        service.assertValidRegistrationSecret(undefined),
      ).not.toThrow();
      expect(() =>
        service.assertValidRegistrationSecret('qualquer'),
      ).not.toThrow();
    });

    it('rejeita código ausente ou incorreto quando ADMIN_REGISTRATION_SECRET está configurado', () => {
      const { service } = makeService({ ADMIN_REGISTRATION_SECRET: 'segredo' });
      expect(() => service.assertValidRegistrationSecret(undefined)).toThrow(
        ForbiddenException,
      );
      expect(() => service.assertValidRegistrationSecret('errado')).toThrow(
        ForbiddenException,
      );
    });

    it('aceita o código correto quando ADMIN_REGISTRATION_SECRET está configurado', () => {
      const { service } = makeService({ ADMIN_REGISTRATION_SECRET: 'segredo' });
      expect(() =>
        service.assertValidRegistrationSecret(' segredo '),
      ).not.toThrow();
    });
  });

  describe('validateGoogleUser', () => {
    it('retorna usuário existente sem criar duplicado', async () => {
      const { service, mock } = makeService();
      const existing = {
        id: 'u1',
        name: 'Dono do Bar',
        email: 'dono.bar@gmail.com',
        password: 'hash',
        createdAt: new Date(),
      };
      mock.queueResult([existing]);

      const user = await service.validateGoogleUser({
        email: '  DONO.BAR@gmail.com ',
        name: 'Dono do Bar',
      });

      expect(user).toEqual(existing);
      expect(mock.db.insert).not.toHaveBeenCalled();
    });

    it('permite login e cria conta Google normalmente quando ALLOWED_ADMIN_EMAILS não está definido', async () => {
      const { service, mock } = makeService();
      const created = {
        id: 'u-google-1',
        name: 'Dono do Bar',
        email: 'dono.buteco@gmail.com',
        password: 'hashed-random-password',
        createdAt: new Date(),
      };
      mock.queueResult([], [created]);

      const user = await service.validateGoogleUser({
        email: 'Dono.Buteco@Gmail.com',
        name: 'Dono do Bar',
      });

      expect(user).toEqual(created);
      const [[values]] = mock.argsOf('values') as [[Record<string, string>]];
      expect(values.email).toBe('dono.buteco@gmail.com');
      expect(values.name).toBe('Dono do Bar');
      expect(values.password).toEqual(expect.any(String));
    });

    it('permite e-mail listado quando ALLOWED_ADMIN_EMAILS está configurado', async () => {
      const { service, mock } = makeService({
        ALLOWED_ADMIN_EMAILS:
          'flavioleandrovasco@gmail.com, dono.buteco@gmail.com',
      });
      const created = {
        id: 'u-google-2',
        name: 'Dono do Bar',
        email: 'dono.buteco@gmail.com',
        password: 'hash',
        createdAt: new Date(),
      };
      mock.queueResult([], [created]);

      const user = await service.validateGoogleUser({
        email: 'dono.buteco@gmail.com',
        name: 'Dono do Bar',
      });

      expect(user).toEqual(created);
    });

    it('bloqueia e-mail fora da lista quando ALLOWED_ADMIN_EMAILS está configurado', async () => {
      const { service, mock } = makeService({
        ALLOWED_ADMIN_EMAILS: 'flavioleandrovasco@gmail.com',
      });
      mock.queueResult([]);

      await expect(
        service.validateGoogleUser({
          email: 'estranho@gmail.com',
          name: 'Estranho',
        }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(mock.db.insert).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('retorna JWT válido para credenciais corretas', async () => {
      const { service, mock, jwtService } = makeService();
      mock.queueResult([
        {
          id: 'u1',
          name: 'Papá',
          email: 'admin@gmail.com',
          password: await bcrypt.hash('Senha123', 4),
          createdAt: new Date(),
        },
      ]);

      const result = await service.login({
        email: '  ADMIN@gmail.com ',
        password: 'Senha123',
      });

      expect(result.admin).toMatchObject({ id: 'u1', email: 'admin@gmail.com' });
      expect(result.admin).not.toHaveProperty('password');
      const payload = jwtService.verify<{ sub: string; email: string }>(
        result.accessToken,
      );
      expect(payload).toMatchObject({ sub: 'u1', email: 'admin@gmail.com' });
    });

    it('rejeita senha incorreta com 401', async () => {
      const { service, mock } = makeService();
      mock.queueResult([
        {
          id: 'u1',
          name: 'Papá',
          email: 'admin@gmail.com',
          password: await bcrypt.hash('Senha123', 4),
          createdAt: new Date(),
        },
      ]);
      await expect(
        service.login({ email: 'admin@gmail.com', password: 'errada' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('rejeita e-mail inexistente com a mesma mensagem genérica', async () => {
      const { service, mock } = makeService();
      mock.queueResult([]);
      await expect(
        service.login({ email: 'ninguem@gmail.com', password: 'x' }),
      ).rejects.toThrow('E-mail ou senha inválidos.');
    });
  });

  describe('register', () => {
    const mockMx = (records: dns.MxRecord[] | Error) =>
      vi
        .spyOn(dns.promises, 'resolveMx')
        .mockImplementation(() =>
          records instanceof Error
            ? Promise.reject(records)
            : Promise.resolve(records),
        );

    it('cadastra administrador com e-mail real e senha forte', async () => {
      mockMx([{ exchange: 'gmail-smtp-in.l.google.com', priority: 5 }]);
      const { service, mock } = makeService();
      mock.queueResult([], [
        {
          id: 'u1',
          name: 'novo.admin',
          email: 'novo.admin@gmail.com',
          createdAt: new Date(),
        },
      ]);

      const result = await service.register({
        email: 'Novo.Admin@Gmail.com',
        password: 'Senha123',
      });

      expect(result.accessToken).toEqual(expect.any(String));
      const [[values]] = mock.argsOf('values') as [[Record<string, string>]];
      expect(values.email).toBe('novo.admin@gmail.com');
      expect(values.name).toBe('novo.admin');
      expect(values.password).not.toBe('Senha123');
      await expect(bcrypt.compare('Senha123', values.password)).resolves.toBe(
        true,
      );
    });

    it.each(['email-invalido', 'a@b', 'admin@teste.com', 'x@mailinator.com'])(
      'rejeita e-mail inválido ou descartável: %s',
      async (email) => {
        mockMx([{ exchange: 'mx.example.net', priority: 1 }]);
        const { service } = makeService();
        await expect(
          service.register({ email, password: 'Senha123' }),
        ).rejects.toBeInstanceOf(BadRequestException);
      },
    );

    it('rejeita domínio sem registro MX', async () => {
      mockMx(new Error('ENOTFOUND'));
      const { service } = makeService();
      await expect(
        service.register({ email: 'admin@dominio-inexistente.com.br', password: 'Senha123' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejeita senha fraca', async () => {
      mockMx([{ exchange: 'mx.google.com', priority: 1 }]);
      const { service } = makeService();
      await expect(
        service.register({ email: 'admin@gmail.com', password: 'fraca' }),
      ).rejects.toThrow(/no mínimo 6 caracteres/);
    });

    it('rejeita e-mail já cadastrado', async () => {
      mockMx([{ exchange: 'mx.google.com', priority: 1 }]);
      const { service, mock } = makeService();
      mock.queueResult([{ id: 'u1' }]);
      await expect(
        service.register({ email: 'admin@gmail.com', password: 'Senha123' }),
      ).rejects.toThrow('E-mail já cadastrado no sistema.');
    });
  });

  describe('recuperação de senha', () => {
    it('responde igual para e-mail inexistente (sem enumeração de contas)', async () => {
      const { service, mock } = makeService({ NODE_ENV: 'production' });
      mock.queueResult([]);
      const result = await service.forgotPassword({ email: 'x@gmail.com' });
      expect(result).toEqual({
        message: 'Se o e-mail existir, as instruções de recuperação foram enviadas.',
      });
    });

    it('nunca devolve o token em produção', async () => {
      const { service, mock } = makeService({ NODE_ENV: 'production' });
      mock.queueResult([{ id: 'u1', email: 'admin@gmail.com' }], []);
      const result = await service.forgotPassword({ email: 'admin@gmail.com' });
      expect(result).not.toHaveProperty('resetToken');
      expect(mock.db.update).toHaveBeenCalledTimes(1);
    });

    it('rejeita token inválido', async () => {
      const { service, mock } = makeService();
      mock.queueResult([
        { id: 'u1', resetToken: 'abc', resetTokenExpiry: new Date(Date.now() + 60_000) },
      ]);
      await expect(
        service.resetPassword({ email: 'admin@gmail.com', token: 'xyz', newPassword: 'Senha123' }),
      ).rejects.toThrow('Token inválido ou e-mail incorreto.');
    });

    it('rejeita token expirado', async () => {
      const { service, mock } = makeService();
      mock.queueResult([
        { id: 'u1', resetToken: 'abc', resetTokenExpiry: new Date(Date.now() - 1000) },
      ]);
      await expect(
        service.resetPassword({ email: 'admin@gmail.com', token: 'abc', newPassword: 'Senha123' }),
      ).rejects.toThrow('O token de recuperação expirou.');
    });

    it('redefine a senha e limpa o token', async () => {
      const { service, mock } = makeService();
      mock.queueResult(
        [{ id: 'u1', resetToken: 'abc', resetTokenExpiry: new Date(Date.now() + 60_000) }],
        [],
      );
      await service.resetPassword({ email: 'admin@gmail.com', token: 'abc', newPassword: 'NovaSenha1' });
      const [[setArgs]] = mock.argsOf('set') as [[Record<string, unknown>]];
      expect(setArgs).toMatchObject({ resetToken: null, resetTokenExpiry: null });
      await expect(
        bcrypt.compare('NovaSenha1', setArgs.password as string),
      ).resolves.toBe(true);
    });
  });
});
