import { Body, Controller, HttpCode, HttpStatus, Post, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import {
  RequestOtpSchema,
  VerifyOtpSchema,
  type RequestOtpInput,
  type VerifyOtpInput,
} from '@pawsconnect/shared';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { AuthGuard } from './auth.guards';
import { AuthService, SESSION_COOKIE_NAME } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('otp/request')
  @HttpCode(HttpStatus.OK)
  async requestOtp(
    @Body(new ZodValidationPipe(RequestOtpSchema)) body: RequestOtpInput,
  ): Promise<{ message: string; expiresInSeconds: number }> {
    return this.authService.requestOtp(body.phone);
  }

  @Post('otp/verify')
  @HttpCode(HttpStatus.OK)
  async verifyOtp(
    @Body(new ZodValidationPipe(VerifyOtpSchema)) body: VerifyOtpInput,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: ReturnType<AuthService['verifyOtp']> extends Promise<infer R> ? R extends { user: infer U } ? U : never : never; needsOnboarding: boolean }> {
    const result = await this.authService.verifyOtp(body.phone, body.code);
    res.cookie(
      SESSION_COOKIE_NAME,
      result.token,
      this.authService.getCookieOptions(),
    );
    return {
      user: result.user,
      needsOnboarding: result.needsOnboarding,
    };
  }

  @Post('logout')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  logout(@Res({ passthrough: true }) res: Response): { ok: true } {
    const isProd = process.env.NODE_ENV === 'production';
    res.clearCookie(SESSION_COOKIE_NAME, {
      path: '/',
      httpOnly: true,
      sameSite: isProd ? 'none' : 'lax',
      secure: isProd,
    });
    return { ok: true };
  }
}
