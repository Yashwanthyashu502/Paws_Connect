import { HttpStatus, Injectable } from '@nestjs/common';
import type { User } from '@prisma/client';
import type { CreateReportInput } from '@pawsconnect/shared';
import { AppError } from '../common/app-error';
import { PrismaService } from '../prisma/prisma.service';

export const AUTO_HIDE_REPORT_THRESHOLD = 3;
export const MAX_REPORTS_PER_DAY = 20;

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async createReport(
    petId: string,
    user: User,
    input: CreateReportInput,
  ): Promise<{ id: string; autoHidden: boolean }> {
    const pet = await this.prisma.pet.findUnique({ where: { id: petId } });
    if (!pet || pet.status === 'removed') {
      throw new AppError(
        'PET_NOT_FOUND',
        'Pet listing not found.',
        HttpStatus.NOT_FOUND,
      );
    }

    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const reportsToday = await this.prisma.report.count({
      where: {
        reporterId: user.id,
        createdAt: { gte: oneDayAgo },
      },
    });
    if (reportsToday >= MAX_REPORTS_PER_DAY) {
      throw new AppError(
        'REPORT_RATE_LIMITED',
        'Daily report limit reached. Please try again tomorrow.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const existing = await this.prisma.report.findUnique({
      where: {
        petId_reporterId: {
          petId,
          reporterId: user.id,
        },
      },
    });
    if (existing) {
      throw new AppError(
        'ALREADY_REPORTED',
        'You have already reported this listing.',
        HttpStatus.CONFLICT,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const created = await tx.report.create({
        data: {
          petId,
          reporterId: user.id,
          reason: input.reason,
          details: input.details ?? null,
        },
      });

      const totalReports = await tx.report.count({
        where: { petId, resolvedAt: null },
      });

      let autoHidden = false;
      if (totalReports >= AUTO_HIDE_REPORT_THRESHOLD) {
        await tx.pet.update({
          where: { id: petId },
          data: {
            status: 'removed',
            removedReason: 'auto_hidden',
          },
        });
        autoHidden = true;
      }

      return { id: created.id, autoHidden };
    });
  }
}
