import { HttpStatus, Injectable } from '@nestjs/common';
import type { UpdateProfileInput } from '@pawsconnect/shared';
import { AppError } from '../common/app-error';
import { PrismaService } from '../prisma/prisma.service';
import { toAuthUserView, type AuthUserView } from '../auth/auth.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async updateProfile(
    userId: string,
    input: UpdateProfileInput,
  ): Promise<AuthUserView> {
    const existingWithPhone = await this.prisma.user.findUnique({
      where: { phone: input.phone },
    });
    if (existingWithPhone && existingWithPhone.id !== userId) {
      throw new AppError(
        'PHONE_IN_USE',
        'This mobile number is already linked to another account.',
        HttpStatus.CONFLICT,
      );
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        name: input.name,
        city: input.city,
        phone: input.phone,
      },
    });
    return toAuthUserView(updated);
  }

  async softDeleteAccount(userId: string): Promise<void> {
    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { deletedAt: now },
      });

      const activePets = await tx.pet.findMany({
        where: {
          ownerId: userId,
          status: { in: ['available', 'reserved'] },
        },
        select: { id: true },
      });

      if (activePets.length > 0) {
        const petIds = activePets.map((p) => p.id);
        await tx.pet.updateMany({
          where: { id: { in: petIds } },
          data: {
            status: 'removed',
            removedReason: 'by_owner',
          },
        });
        await tx.visitRequest.updateMany({
          where: {
            petId: { in: petIds },
            status: 'pending',
          },
          data: {
            status: 'declined',
            decidedAt: now,
          },
        });
      }

      await tx.visitRequest.updateMany({
        where: {
          requesterId: userId,
          status: 'pending',
        },
        data: {
          status: 'cancelled',
          decidedAt: now,
        },
      });
    });
  }
}
