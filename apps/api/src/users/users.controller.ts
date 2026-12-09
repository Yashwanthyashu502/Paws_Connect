import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import type { User } from '@prisma/client';
import { UpdateProfileSchema, type UpdateProfileInput } from '@pawsconnect/shared';
import { AuthGuard, CurrentUser } from '../auth/auth.guards';
import {
  SESSION_COOKIE_NAME,
  toAuthUserView,
  type AuthUserView,
} from '../auth/auth.service';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { UsersService } from './users.service';

@Controller('me')
@UseGuards(AuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  getMe(@CurrentUser() user: User): { user: AuthUserView } {
    return { user: toAuthUserView(user) };
  }

  @Patch()
  async updateMe(
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(UpdateProfileSchema)) body: UpdateProfileInput,
  ): Promise<{ user: AuthUserView }> {
    const updated = await this.usersService.updateProfile(user.id, body);
    return { user: updated };
  }

  @Delete()
  async deleteMe(
    @CurrentUser() user: User,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ ok: true }> {
    await this.usersService.softDeleteAccount(user.id);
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
