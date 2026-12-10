import { HttpStatus, Injectable } from '@nestjs/common';
import type { User } from '@prisma/client';
import type {
  CreateVisitRequestInput,
  DecideVisitRequestInput,
} from '@pawsconnect/shared';
import { AppError } from '../common/app-error';
import { PrismaService } from '../prisma/prisma.service';

export const MAX_PENDING_REQUESTS_PER_USER = 10;

function firstNameOf(name: string | null | undefined): string {
  const trimmed = name?.trim();
  if (!trimmed) return 'User';
  return trimmed.split(/\s+/)[0] ?? 'User';
}

export interface PetVisitRequestView {
  id: string;
  petId: string;
  requesterFirstName: string;
  requesterCity: string | null;
  homeType: string;
  hasOtherPets: boolean;
  otherPetsNote: string | null;
  experience: string;
  message: string;
  status: string;
  decidedAt: Date | null;
  createdAt: Date;
}

export interface MyVisitRequestView {
  id: string;
  petId: string;
  petName: string;
  petType: string;
  petCity: string;
  petArea: string | null;
  petStatus: string;
  petFirstPhotoUrl: string | null;
  ownerFirstName: string;
  homeType: string;
  hasOtherPets: boolean;
  otherPetsNote: string | null;
  experience: string;
  message: string;
  status: string;
  decidedAt: Date | null;
  createdAt: Date;
}

@Injectable()
export class VisitRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async createRequest(
    petId: string,
    user: User,
    input: CreateVisitRequestInput,
  ): Promise<MyVisitRequestView> {
    if (!user.name || !user.phone) {
      throw new AppError(
        'PROFILE_INCOMPLETE',
        'Complete your profile with your name and mobile number before requesting a visit.',
        HttpStatus.BAD_REQUEST,
      );
    }

    const pet = await this.prisma.pet.findUnique({
      where: { id: petId },
      include: {
        photos: { orderBy: { position: 'asc' } },
        owner: true,
      },
    });

    if (!pet || pet.status === 'removed') {
      throw new AppError(
        'PET_NOT_FOUND',
        'Pet listing not found.',
        HttpStatus.NOT_FOUND,
      );
    }

    if (pet.ownerId === user.id) {
      throw new AppError(
        'CANNOT_REQUEST_OWN_PET',
        'You cannot request a visit for your own listing.',
        HttpStatus.BAD_REQUEST,
      );
    }

    if (pet.status === 'adopted') {
      throw new AppError(
        'PET_NOT_AVAILABLE',
        'This pet has already found a home.',
        HttpStatus.BAD_REQUEST,
      );
    }

    if (pet.status === 'reserved') {
      throw new AppError(
        'PET_RESERVED',
        'This pet is currently reserved for an approved visit.',
        HttpStatus.BAD_REQUEST,
      );
    }

    const existingPending = await this.prisma.visitRequest.findFirst({
      where: {
        petId,
        requesterId: user.id,
        status: 'pending',
      },
    });
    if (existingPending) {
      throw new AppError(
        'DUPLICATE_PENDING_REQUEST',
        'You already have a pending visit request for this pet.',
        HttpStatus.CONFLICT,
      );
    }

    const totalPending = await this.prisma.visitRequest.count({
      where: {
        requesterId: user.id,
        status: 'pending',
      },
    });
    if (totalPending >= MAX_PENDING_REQUESTS_PER_USER) {
      throw new AppError(
        'MAX_PENDING_REQUESTS',
        'You can have at most 10 pending visit requests at a time.',
        HttpStatus.BAD_REQUEST,
      );
    }

    const created = await this.prisma.visitRequest.create({
      data: {
        petId,
        requesterId: user.id,
        homeType: input.homeType,
        hasOtherPets: input.hasOtherPets,
        otherPetsNote: input.otherPetsNote ?? null,
        experience: input.experience,
        message: input.message,
      },
    });

    return {
      id: created.id,
      petId: pet.id,
      petName: pet.name,
      petType: pet.type,
      petCity: pet.city,
      petArea: pet.area,
      petStatus: pet.status,
      petFirstPhotoUrl: pet.photos?.[0]?.url ?? null,
      ownerFirstName: firstNameOf(pet.owner?.name),
      homeType: created.homeType,
      hasOtherPets: created.hasOtherPets,
      otherPetsNote: created.otherPetsNote,
      experience: created.experience,
      message: created.message,
      status: created.status,
      decidedAt: created.decidedAt,
      createdAt: created.createdAt,
    };
  }

  async getRequestsForPet(
    petId: string,
    user: User,
  ): Promise<{ items: PetVisitRequestView[] }> {
    const pet = await this.prisma.pet.findUnique({ where: { id: petId } });
    if (!pet) {
      throw new AppError(
        'PET_NOT_FOUND',
        'Pet listing not found.',
        HttpStatus.NOT_FOUND,
      );
    }
    if (pet.ownerId !== user.id) {
      throw new AppError(
        'FORBIDDEN',
        'You can only view requests for your own listings.',
        HttpStatus.FORBIDDEN,
      );
    }

    const rows = await this.prisma.visitRequest.findMany({
      where: { petId },
      include: { requester: true },
      orderBy: { createdAt: 'desc' },
    });

    return {
      items: rows.map((r) => ({
        id: r.id,
        petId: r.petId,
        requesterFirstName: firstNameOf(r.requester?.name),
        requesterCity: r.requester?.city ?? null,
        homeType: r.homeType,
        hasOtherPets: r.hasOtherPets,
        otherPetsNote: r.otherPetsNote,
        experience: r.experience,
        message: r.message,
        status: r.status,
        decidedAt: r.decidedAt,
        createdAt: r.createdAt,
      })),
    };
  }

  async getMyRequests(userId: string): Promise<{ items: MyVisitRequestView[] }> {
    const rows = await this.prisma.visitRequest.findMany({
      where: { requesterId: userId },
      include: {
        pet: {
          include: {
            photos: { orderBy: { position: 'asc' } },
            owner: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      items: rows.map((r) => ({
        id: r.id,
        petId: r.petId,
        petName: r.pet?.name ?? 'Pet',
        petType: r.pet?.type ?? 'other',
        petCity: r.pet?.city ?? 'Mangaluru',
        petArea: r.pet?.area ?? null,
        petStatus: r.pet?.status ?? 'removed',
        petFirstPhotoUrl: r.pet?.photos?.[0]?.url ?? null,
        ownerFirstName: firstNameOf(r.pet?.owner?.name),
        homeType: r.homeType,
        hasOtherPets: r.hasOtherPets,
        otherPetsNote: r.otherPetsNote,
        experience: r.experience,
        message: r.message,
        status: r.status,
        decidedAt: r.decidedAt,
        createdAt: r.createdAt,
      })),
    };
  }

  async decideRequest(
    requestId: string,
    user: User,
    input: DecideVisitRequestInput,
  ): Promise<{ id: string; status: string; decidedAt: Date | null }> {
    const req = await this.prisma.visitRequest.findUnique({
      where: { id: requestId },
      include: { pet: true },
    });

    if (!req || !req.pet) {
      throw new AppError(
        'VISIT_REQUEST_NOT_FOUND',
        'Visit request not found.',
        HttpStatus.NOT_FOUND,
      );
    }

    if (input.action === 'cancel') {
      if (req.requesterId !== user.id) {
        throw new AppError(
          'FORBIDDEN',
          'Only the adopter who sent this request can cancel it.',
          HttpStatus.FORBIDDEN,
        );
      }
      if (req.status !== 'pending') {
        throw new AppError(
          'INVALID_REQUEST_STATUS',
          'Only pending requests can be cancelled.',
          HttpStatus.BAD_REQUEST,
        );
      }

      const updated = await this.prisma.visitRequest.update({
        where: { id: requestId },
        data: { status: 'cancelled', decidedAt: new Date() },
      });
      return {
        id: updated.id,
        status: updated.status,
        decidedAt: updated.decidedAt,
      };
    }

    // approve or decline: owner only
    if (req.pet.ownerId !== user.id) {
      throw new AppError(
        'FORBIDDEN',
        'Only the pet owner can approve or decline visit requests.',
        HttpStatus.FORBIDDEN,
      );
    }
    if (req.status !== 'pending') {
      throw new AppError(
        'INVALID_REQUEST_STATUS',
        'Only pending requests can be approved or declined.',
        HttpStatus.BAD_REQUEST,
      );
    }

    const now = new Date();
    if (input.action === 'approve') {
      if (req.pet.status === 'adopted' || req.pet.status === 'removed') {
        throw new AppError(
          'PET_NOT_AVAILABLE',
          'Cannot approve a request for an adopted or removed listing.',
          HttpStatus.BAD_REQUEST,
        );
      }
      const updated = await this.prisma.$transaction(async (tx) => {
        const res = await tx.visitRequest.update({
          where: { id: requestId },
          data: { status: 'approved', decidedAt: now },
        });
        await tx.pet.update({
          where: { id: req.petId },
          data: { status: 'reserved' },
        });
        return res;
      });
      return {
        id: updated.id,
        status: updated.status,
        decidedAt: updated.decidedAt,
      };
    }

    const updated = await this.prisma.visitRequest.update({
      where: { id: requestId },
      data: { status: 'declined', decidedAt: now },
    });
    return {
      id: updated.id,
      status: updated.status,
      decidedAt: updated.decidedAt,
    };
  }

  async getApprovedContact(
    requestId: string,
    user: User,
  ): Promise<{ phone: string; firstName: string; whatsappUrl: string }> {
    const req = await this.prisma.visitRequest.findUnique({
      where: { id: requestId },
      include: {
        pet: { include: { owner: true } },
        requester: true,
      },
    });

    if (!req || !req.pet) {
      throw new AppError(
        'VISIT_REQUEST_NOT_FOUND',
        'Visit request not found.',
        HttpStatus.NOT_FOUND,
      );
    }

    const isOwner = req.pet.ownerId === user.id;
    const isRequester = req.requesterId === user.id;
    if (!isOwner && !isRequester) {
      throw new AppError(
        'FORBIDDEN',
        'You do not have access to this visit request.',
        HttpStatus.FORBIDDEN,
      );
    }

    if (req.status !== 'approved') {
      throw new AppError(
        'CONTACT_NOT_APPROVED',
        'Contact details are only shared after the visit request is approved.',
        HttpStatus.FORBIDDEN,
      );
    }

    const otherParty = isOwner ? req.requester : req.pet.owner;
    if (!otherParty || !otherParty.phone) {
      throw new AppError(
        'USER_NOT_FOUND',
        'Contact information unavailable.',
        HttpStatus.NOT_FOUND,
      );
    }

    const waDigits = otherParty.phone.replace(/\D/g, '');
    return {
      phone: otherParty.phone,
      firstName: firstNameOf(otherParty.name),
      whatsappUrl: `https://wa.me/${waDigits}`,
    };
  }
}
