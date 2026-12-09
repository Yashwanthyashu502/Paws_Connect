import { HttpStatus, Injectable } from '@nestjs/common';
import type { ResolveReportInput } from '@pawsconnect/shared';
import { AppError } from '../common/app-error';
import { PrismaService } from '../prisma/prisma.service';

export interface AdminReportView {
  id: string;
  petId: string;
  petName: string;
  petType: string;
  petCity: string;
  petArea: string | null;
  petStatus: string;
  petRemovedReason: string | null;
  petFirstPhotoUrl: string | null;
  ownerFirstName: string;
  reporterFirstName: string;
  reason: string;
  details: string | null;
  createdAt: Date;
}

export interface AdminMetricsView {
  activeListings: number;
  visitRequestsTotal: number;
  visitRequestsApproved: number;
  petsAdopted: number;
  openReports: number;
}

function firstName(name: string | null | undefined): string {
  const t = name?.trim();
  return t ? (t.split(/\s+/)[0] ?? 'User') : 'User';
}

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async getReportsAndMetrics(): Promise<{
    reports: AdminReportView[];
    metrics: AdminMetricsView;
  }> {
    const [
      openReportsRaw,
      activeListings,
      visitRequestsTotal,
      visitRequestsApproved,
      petsAdopted,
    ] = await Promise.all([
      this.prisma.report.findMany({
        where: { resolvedAt: null },
        include: {
          pet: {
            include: {
              photos: { orderBy: { position: 'asc' } },
              owner: true,
            },
          },
          reporter: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.pet.count({
        where: { status: { in: ['available', 'reserved'] } },
      }),
      this.prisma.visitRequest.count({ where: {} }),
      this.prisma.visitRequest.count({ where: { status: 'approved' } }),
      this.prisma.pet.count({ where: { status: 'adopted' } }),
    ]);

    // PRD 9: Prioritize "selling_money" reports first
    const sorted = [...openReportsRaw].sort((a, b) => {
      const aPriority = a.reason === 'selling_money' ? 0 : 1;
      const bPriority = b.reason === 'selling_money' ? 0 : 1;
      if (aPriority !== bPriority) return aPriority - bPriority;
      return b.createdAt.getTime() - a.createdAt.getTime();
    });

    const reports: AdminReportView[] = sorted.map((r) => ({
      id: r.id,
      petId: r.petId,
      petName: r.pet?.name ?? 'Unknown',
      petType: r.pet?.type ?? 'other',
      petCity: r.pet?.city ?? 'Mangaluru',
      petArea: r.pet?.area ?? null,
      petStatus: r.pet?.status ?? 'removed',
      petRemovedReason: r.pet?.removedReason ?? null,
      petFirstPhotoUrl: r.pet?.photos?.[0]?.url ?? null,
      ownerFirstName: firstName(r.pet?.owner?.name),
      reporterFirstName: firstName(r.reporter?.name),
      reason: r.reason,
      details: r.details,
      createdAt: r.createdAt,
    }));

    return {
      reports,
      metrics: {
        activeListings,
        visitRequestsTotal,
        visitRequestsApproved,
        petsAdopted,
        openReports: reports.length,
      },
    };
  }

  async resolveReport(
    reportId: string,
    input: ResolveReportInput,
  ): Promise<{ ok: true; action: ResolveReportInput['action'] }> {
    const report = await this.prisma.report.findUnique({
      where: { id: reportId },
    });
    if (!report) {
      throw new AppError(
        'REPORT_NOT_FOUND',
        'Report not found.',
        HttpStatus.NOT_FOUND,
      );
    }

    const pet = await this.prisma.pet.findUnique({
      where: { id: report.petId },
    });
    if (!pet) {
      throw new AppError(
        'PET_NOT_FOUND',
        'Associated pet listing not found.',
        HttpStatus.NOT_FOUND,
      );
    }

    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      await tx.report.updateMany({
        where: { petId: report.petId, resolvedAt: null },
        data: { resolvedAt: now },
      });

      if (input.action === 'dismiss') {
        if (pet.status === 'removed' && pet.removedReason === 'auto_hidden') {
          await tx.pet.update({
            where: { id: pet.id },
            data: { status: 'available', removedReason: null },
          });
        }
      } else if (input.action === 'remove_listing') {
        await tx.pet.update({
          where: { id: pet.id },
          data: { status: 'removed', removedReason: 'by_admin' },
        });
        await tx.visitRequest.updateMany({
          where: { petId: pet.id, status: 'pending' },
          data: { status: 'declined', decidedAt: now },
        });
      } else if (input.action === 'block_user') {
        await tx.user.update({
          where: { id: pet.ownerId },
          data: { isBlocked: true },
        });
        const ownerPets = await tx.pet.findMany({
          where: {
            ownerId: pet.ownerId,
            status: { in: ['available', 'reserved'] },
          },
        });
        const petIds = ownerPets.map((p) => p.id);
        if (petIds.length > 0) {
          await tx.pet.updateMany({
            where: { id: { in: petIds } },
            data: { status: 'removed', removedReason: 'by_admin' },
          });
          await tx.visitRequest.updateMany({
            where: { petId: { in: petIds }, status: 'pending' },
            data: { status: 'declined', decidedAt: now },
          });
        }
      }
    });

    return { ok: true, action: input.action };
  }
}
