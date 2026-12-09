import {
  CanActivate,
  ExecutionContext,
  HttpStatus,
  Injectable,
  createParamDecorator,
} from '@nestjs/common';
import type { Request } from 'express';
import type { User } from '@prisma/client';
import { AppError } from '../common/app-error';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService, SESSION_COOKIE_NAME } from './auth.service';

export interface AuthenticatedRequest extends Request {
  user?: User;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): User => {
    const req = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!req.user) {
      throw new AppError(
        'UNAUTHORIZED',
        'Authentication required.',
        HttpStatus.UNAUTHORIZED,
      );
    }
    return req.user;
  },
);

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly authService: AuthService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    if (!token) {
      throw new AppError(
        'UNAUTHORIZED',
        'Please log in to continue.',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const payload = this.authService.verifySessionToken(token);
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });

    if (!user || user.deletedAt !== null) {
      throw new AppError(
        'UNAUTHORIZED',
        'Account not found or deleted.',
        HttpStatus.UNAUTHORIZED,
      );
    }
    if (user.isBlocked) {
      throw new AppError(
        'ACCOUNT_BLOCKED',
        'Your account has been blocked.',
        HttpStatus.FORBIDDEN,
      );
    }

    req.user = user;
    return true;
  }
}

@Injectable()
export class OptionalAuthGuard implements CanActivate {
  constructor(
    private readonly authService: AuthService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    if (!token) return true;

    try {
      const payload = this.authService.verifySessionToken(token);
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
      });
      if (user && !user.deletedAt && !user.isBlocked) {
        req.user = user;
      }
    } catch {
      // Ignore invalid optional cookie on public routes
    }
    return true;
  }
}

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!req.user || req.user.role !== 'admin') {
      throw new AppError(
        'FORBIDDEN',
        'Admin access required.',
        HttpStatus.FORBIDDEN,
      );
    }
    return true;
  }
}
