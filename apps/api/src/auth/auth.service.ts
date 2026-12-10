import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import type { CookieOptions } from 'express';
import jwt from 'jsonwebtoken';
import type { User } from '@prisma/client';
import { AppError } from '../common/app-error';
import { PrismaService } from '../prisma/prisma.service';
import { OTP_SENDER, type OtpSender } from './otp-sender';

export const SESSION_COOKIE_NAME = 'pawsconnect_session';
export const OTP_EXPIRY_MINUTES = 5;
export const OTP_MAX_REQUESTS_PER_HOUR = 5;
export const OTP_MAX_ATTEMPTS = 5;
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface JwtPayload {
  sub: string;
  role: 'user' | 'admin';
}

export interface AuthUserView {
  id: string;
  email: string | null;
  phone: string | null;
  name: string | null;
  city: string | null;
  role: 'user' | 'admin';
  emailVerified: boolean;
  phoneVerified: boolean;
  createdAt: Date;
}

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET must be configured in production.');
    }
    return 'dev-only-pawsconnect-secret-change-in-production';
  }
  return secret;
}

export function toAuthUserView(user: User): AuthUserView {
  return {
    id: user.id,
    email: user.email,
    phone: user.phone,
    name: user.name,
    city: user.city,
    role: user.role,
    emailVerified: user.emailVerified,
    phoneVerified: user.phoneVerified,
    createdAt: user.createdAt,
  };
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(OTP_SENDER) private readonly otpSender: OtpSender,
  ) {}

  private hashOtp(email: string, code: string): string {
    return createHmac('sha256', getJwtSecret())
      .update(`${email}:${code}`)
      .digest('hex');
  }

  private verifyOtpHash(email: string, code: string, expectedHex: string): boolean {
    const actual = Buffer.from(this.hashOtp(email, code), 'hex');
    const expected = Buffer.from(expectedHex, 'hex');
    if (actual.length !== expected.length) return false;
    return timingSafeEqual(actual, expected);
  }

  async requestOtp(
    email: string,
  ): Promise<{ message: string; expiresInSeconds: number }> {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentCount = await this.prisma.otpCode.count({
      where: {
        email,
        createdAt: { gte: oneHourAgo },
      },
    });

    if (recentCount >= OTP_MAX_REQUESTS_PER_HOUR) {
      throw new AppError(
        'OTP_RATE_LIMITED',
        'Too many OTP requests. Please wait an hour and try again.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const code = String(randomInt(100000, 1000000));
    const codeHash = this.hashOtp(email, code);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    await this.prisma.otpCode.updateMany({
      where: { email, usedAt: null },
      data: { usedAt: new Date() },
    });

    await this.prisma.otpCode.create({
      data: {
        email,
        codeHash,
        expiresAt,
      },
    });

    await this.otpSender.sendOtp(email, code);

    return {
      message: 'OTP sent.',
      expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
    };
  }

  async verifyOtp(
    email: string,
    code: string,
  ): Promise<{ token: string; user: AuthUserView; needsOnboarding: boolean }> {
    const now = new Date();
    const otpRecord = await this.prisma.otpCode.findFirst({
      where: {
        email,
        usedAt: null,
        expiresAt: { gt: now },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!otpRecord) {
      throw new AppError(
        'OTP_INVALID',
        'OTP is invalid or has expired. Please request a new code.',
        HttpStatus.BAD_REQUEST,
      );
    }

    if (otpRecord.attempts >= OTP_MAX_ATTEMPTS) {
      await this.prisma.otpCode.update({
        where: { id: otpRecord.id },
        data: { usedAt: now },
      });
      throw new AppError(
        'OTP_MAX_ATTEMPTS',
        'Too many incorrect attempts. Please request a new OTP.',
        HttpStatus.BAD_REQUEST,
      );
    }

    const valid = this.verifyOtpHash(email, code, otpRecord.codeHash);
    if (!valid) {
      const nextAttempts = otpRecord.attempts + 1;
      await this.prisma.otpCode.update({
        where: { id: otpRecord.id },
        data: {
          attempts: nextAttempts,
          ...(nextAttempts >= OTP_MAX_ATTEMPTS ? { usedAt: now } : {}),
        },
      });

      if (nextAttempts >= OTP_MAX_ATTEMPTS) {
        throw new AppError(
          'OTP_MAX_ATTEMPTS',
          'Too many incorrect attempts. Please request a new OTP.',
          HttpStatus.BAD_REQUEST,
        );
      }

      throw new AppError(
        'OTP_INVALID',
        'Incorrect OTP code. Please try again.',
        HttpStatus.BAD_REQUEST,
      );
    }

    await this.prisma.otpCode.update({
      where: { id: otpRecord.id },
      data: { usedAt: now },
    });

    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing?.isBlocked) {
      throw new AppError(
        'ACCOUNT_BLOCKED',
        'This account has been blocked for violating PawsConnect safety rules.',
        HttpStatus.FORBIDDEN,
      );
    }
    if (existing?.deletedAt) {
      throw new AppError(
        'ACCOUNT_DELETED',
        'This account has been deleted.',
        HttpStatus.FORBIDDEN,
      );
    }

    const user = existing
      ? await this.prisma.user.update({
          where: { id: existing.id },
          data: { emailVerified: true },
        })
      : await this.prisma.user.create({
          data: {
            email,
            emailVerified: true,
          },
        });

    const payload: JwtPayload = { sub: user.id, role: user.role };
    const token = jwt.sign(payload, getJwtSecret(), { expiresIn: '7d' });

    return {
      token,
      user: toAuthUserView(user),
      needsOnboarding: !user.name || !user.city || !user.phone,
    };
  }

  verifySessionToken(token: string): JwtPayload {
    try {
      const decoded = jwt.verify(token, getJwtSecret()) as JwtPayload;
      if (!decoded.sub) {
        throw new Error('Missing subject');
      }
      return decoded;
    } catch {
      throw new AppError(
        'UNAUTHORIZED',
        'Your session has expired. Please log in again.',
        HttpStatus.UNAUTHORIZED,
      );
    }
  }

  getCookieOptions(): CookieOptions {
    const isProd = process.env.NODE_ENV === 'production';
    return {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
      maxAge: SESSION_TTL_MS,
      path: '/',
    };
  }
}
