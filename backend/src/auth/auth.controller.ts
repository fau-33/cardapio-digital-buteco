import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service.js';
import {
  ForgotPasswordDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
  UpdateProfileDto,
} from './dto/auth.dto.js';
import {
  GoogleOAuthGuard,
  type GoogleAuthRequest,
} from './guards/google-oauth.guard.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';

type GoogleUser = {
  id: string;
  email: string;
  name: string;
};

type AuthenticatedRequest = Request & {
  user: {
    userId: string;
    email: string;
    name: string;
  };
};

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  private resolveFrontendUrl(): string {
    const configured = this.configService
      .get<string>('FRONTEND_URL')
      ?.trim()
      .replace(/\/+$/, '');

    if (configured) {
      return configured;
    }

    return this.configService.get<string>('NODE_ENV') === 'production'
      ? 'https://cardapio-buteco-papa.vercel.app'
      : 'http://localhost:3001';
  }

  // rota para registrar um novo usuário administrador com e-mail e senha
  @Post('register')
  async register(@Body() body: RegisterDto) {
    return await this.authService.register(body);
  }

  // rota para login de usuário
  @Post('login')
  async login(@Body() body: LoginDto) {
    return await this.authService.login(body);
  }

  // rota autenticada para consultar o perfil do administrador logado
  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getMe(@Req() req: AuthenticatedRequest) {
    return await this.authService.getProfile(req.user.userId);
  }

  // rota autenticada para atualizar o nome de exibição do administrador
  @Patch('profile')
  @UseGuards(JwtAuthGuard)
  async updateProfile(
    @Req() req: AuthenticatedRequest,
    @Body() body: UpdateProfileDto,
  ) {
    return await this.authService.updateProfile(req.user.userId, body);
  }

  // rota para solicitar redefinição de senha
  @Post('forgot-password')
  async forgotPassword(@Body() body: ForgotPasswordDto) {
    return await this.authService.forgotPassword(body);
  }

  // rota para redefinir a senha usando o token
  @Post('reset-password')
  async resetPassword(
    @Body() body: ResetPasswordDto,
  ) {
    return await this.authService.resetPassword(body);
  }

  // Inicia o fluxo OAuth 2.0 redirecionando para o consentimento do Google.
  // Caso as variáveis GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET ainda não estejam
  // configuradas no servidor, redireciona de volta para a tela de login com aviso.
  @Get('google')
  @UseGuards(GoogleOAuthGuard)
  async googleAuth(@Req() req: GoogleAuthRequest, @Res() res: Response) {
    if (req.googleNotConfigured) {
      const frontendUrl = this.resolveFrontendUrl();
      return res.redirect(
        `${frontendUrl}/admin/login?error=google_not_configured`,
      );
    }
  }

  // Callback do Google: gera o JWT e devolve o usuário para o frontend
  @Get('google/callback')
  @UseGuards(GoogleOAuthGuard)
  async googleAuthCallback(
    @Req() req: GoogleAuthRequest,
    @Res() res: Response,
  ) {
    const frontendUrl = this.resolveFrontendUrl();

    if (req.googleNotConfigured) {
      return res.redirect(
        `${frontendUrl}/admin/login?error=google_not_configured`,
      );
    }

    const user = req.user as unknown as GoogleUser | undefined;

    if (!user) {
      return res.redirect(
        `${frontendUrl}/admin/login?error=google_auth_failed`,
      );
    }

    const accessToken = this.authService.generateAccessToken(user);

    return res.redirect(
      `${frontendUrl}/admin/dashboard?token=${encodeURIComponent(accessToken)}`,
    );
  }
}
