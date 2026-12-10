import { HttpStatus, Injectable } from '@nestjs/common';
import type { Pet, PetPhoto, PetStatus, User } from '@prisma/client';
import type {
  AgeRange,
  BrowsePetsQuery,
  CreatePetInput,
  UpdatePetInput,
  UpdatePetStatusInput,
} from '@pawsconnect/shared';
import { AppError } from '../common/app-error';
import {
  MAX_PHOTOS_PER_PET,
  PhotosService,
} from '../photos/photos.service';
import { PrismaService } from '../prisma/prisma.service';

export const MAX_ACTIVE_LISTINGS = 5;
export const BROWSE_PAGE_SIZE = 20;

export interface PetPhotoView {
  id: string;
  url: string;
  position: number;
}

export interface PetSummaryView {
  id: string;
  name: string;
  type: Pet['type'];
  breed: string | null;
  ageMonths: number;
  gender: Pet['gender'];
  city: string;
  area: string | null;
  status: Pet['status'];
  firstPhotoUrl: string | null;
  createdAt: Date;
}

export interface PetDetailView {
  id: string;
  name: string;
  type: Pet['type'];
  breed: string | null;
  ageMonths: number;
  gender: Pet['gender'];
  vaccinated: Pet['vaccinated'];
  neutered: Pet['neutered'];
  temperament: string[];
  reason: string;
  city: string;
  area: string | null;
  status: Pet['status'];
  adoptedAt: Date | null;
  createdAt: Date;
  listedDaysAgo: number;
  ownerFirstName: string;
  photos: PetPhotoView[];
  isOwner: boolean;
  hasPendingRequest: boolean;
}

export interface MyPetView extends PetSummaryView {
  breed: string | null;
  vaccinated: Pet['vaccinated'];
  neutered: Pet['neutered'];
  temperament: string[];
  reason: string;
  adoptedAt: Date | null;
  photos: PetPhotoView[];
  pendingRequestCount: number;
  approvedRequestCount: number;
}

function getAgeMonthsFilter(
  age?: AgeRange,
): { gte?: number; lte?: number; lt?: number } | undefined {
  switch (age) {
    case 'puppy_kitten':
      return { lt: 12 };
    case 'young':
      return { gte: 12, lte: 35 };
    case 'adult':
      return { gte: 36, lte: 95 };
    case 'senior':
      return { gte: 96 };
    default:
      return undefined;
  }
}

function getFirstName(fullName: string | null | undefined): string {
  const trimmed = fullName?.trim();
  if (!trimmed) return 'Pet Owner';
  return trimmed.split(/\s+/)[0] ?? 'Pet Owner';
}

function toPhotoView(photo: PetPhoto): PetPhotoView {
  return {
    id: photo.id,
    url: photo.url,
    position: photo.position,
  };
}

@Injectable()
export class PetsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly photosService: PhotosService,
  ) {}

  private async getOwnedPetOrThrow(petId: string, userId: string): Promise<Pet> {
    const pet = await this.prisma.pet.findUnique({ where: { id: petId } });
    if (!pet) {
      throw new AppError(
        'PET_NOT_FOUND',
        'Pet listing not found.',
        HttpStatus.NOT_FOUND,
      );
    }
    if (pet.ownerId !== userId) {
      throw new AppError(
        'FORBIDDEN',
        'You do not have permission to modify this listing.',
        HttpStatus.FORBIDDEN,
      );
    }
    return pet;
  }

  async createPet(user: User, input: CreatePetInput): Promise<PetDetailView> {
    if (!user.emailVerified && !user.phoneVerified) {
      throw new AppError(
        'ACCOUNT_NOT_VERIFIED',
        'Verify your email before posting a pet.',
        HttpStatus.FORBIDDEN,
      );
    }
    if (!user.name || !user.city || !user.phone) {
      throw new AppError(
        'PROFILE_INCOMPLETE',
        'Complete your profile (name, city, and mobile number) before posting a pet.',
        HttpStatus.BAD_REQUEST,
      );
    }

    const activeCount = await this.prisma.pet.count({
      where: {
        ownerId: user.id,
        status: { in: ['available', 'reserved'] },
      },
    });
    if (activeCount >= MAX_ACTIVE_LISTINGS) {
      throw new AppError(
        'MAX_ACTIVE_LISTINGS',
        'You can have at most 5 active listings at a time.',
        HttpStatus.BAD_REQUEST,
      );
    }

    const city = input.city ?? user.city ?? 'Mangaluru';
    const created = await this.prisma.pet.create({
      data: {
        ownerId: user.id,
        name: input.name,
        type: input.type,
        breed: input.breed ?? null,
        ageMonths: input.ageMonths,
        gender: input.gender,
        vaccinated: input.vaccinated,
        neutered: input.neutered,
        temperament: input.temperament,
        reason: input.reason,
        city,
        area: input.area ?? null,
        status: 'available',
      },
    });

    return this.getPetDetail(created.id, user);
  }

  async updatePet(
    petId: string,
    user: User,
    input: UpdatePetInput,
  ): Promise<PetDetailView> {
    const pet = await this.getOwnedPetOrThrow(petId, user.id);
    if (pet.status === 'removed') {
      throw new AppError(
        'PET_REMOVED',
        'Removed listings cannot be edited.',
        HttpStatus.BAD_REQUEST,
      );
    }

    await this.prisma.pet.update({
      where: { id: petId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.type !== undefined ? { type: input.type } : {}),
        ...(input.breed !== undefined ? { breed: input.breed ?? null } : {}),
        ...(input.ageMonths !== undefined ? { ageMonths: input.ageMonths } : {}),
        ...(input.gender !== undefined ? { gender: input.gender } : {}),
        ...(input.vaccinated !== undefined ? { vaccinated: input.vaccinated } : {}),
        ...(input.neutered !== undefined ? { neutered: input.neutered } : {}),
        ...(input.temperament !== undefined
          ? { temperament: input.temperament }
          : {}),
        ...(input.reason !== undefined ? { reason: input.reason } : {}),
        ...(input.city !== undefined ? { city: input.city } : {}),
        ...(input.area !== undefined ? { area: input.area ?? null } : {}),
      },
    });

    return this.getPetDetail(petId, user);
  }

  async addPhotos(
    petId: string,
    user: User,
    files: Express.Multer.File[],
  ): Promise<{ photos: PetPhotoView[] }> {
    const pet = await this.getOwnedPetOrThrow(petId, user.id);
    if (pet.status === 'removed') {
      throw new AppError(
        'PET_REMOVED',
        'Cannot upload photos to a removed listing.',
        HttpStatus.BAD_REQUEST,
      );
    }

    if (!files || files.length === 0) {
      throw new AppError(
        'NO_FILES',
        'Please select at least 1 photo to upload.',
        HttpStatus.BAD_REQUEST,
      );
    }

    const existing = await this.prisma.petPhoto.findMany({
      where: { petId },
      orderBy: { position: 'asc' },
    });

    if (existing.length + files.length > MAX_PHOTOS_PER_PET) {
      throw new AppError(
        'TOO_MANY_PHOTOS',
        `A listing can have at most ${MAX_PHOTOS_PER_PET} photos.`,
        HttpStatus.BAD_REQUEST,
      );
    }

    // Validate all files first before saving any
    for (const file of files) {
      this.photosService.validateUploadFile(file);
    }

    const startPos =
      existing.length > 0
        ? Math.max(...existing.map((p) => p.position)) + 1
        : 0;

    const savedUrls: string[] = [];
    try {
      for (const file of files) {
        const url = await this.photosService.processAndStore(file);
        savedUrls.push(url);
      }

      for (let i = 0; i < savedUrls.length; i++) {
        await this.prisma.petPhoto.create({
          data: {
            petId,
            url: savedUrls[i]!,
            position: startPos + i,
          },
        });
      }
    } catch (err) {
      await Promise.all(savedUrls.map((u) => this.photosService.removeStored(u)));
      throw err;
    }

    const updated = await this.prisma.petPhoto.findMany({
      where: { petId },
      orderBy: { position: 'asc' },
    });

    return { photos: updated.map(toPhotoView) };
  }

  async removePhoto(
    petId: string,
    photoId: string,
    user: User,
  ): Promise<{ photos: PetPhotoView[] }> {
    await this.getOwnedPetOrThrow(petId, user.id);

    const existing = await this.prisma.petPhoto.findMany({
      where: { petId },
      orderBy: { position: 'asc' },
    });

    const target = existing.find((p) => p.id === photoId);
    if (!target) {
      throw new AppError(
        'PHOTO_NOT_FOUND',
        'Photo not found on this listing.',
        HttpStatus.NOT_FOUND,
      );
    }

    if (existing.length <= 1) {
      throw new AppError(
        'MIN_PHOTOS_REQUIRED',
        'A listing must keep at least 1 photo. Upload another photo before removing this one.',
        HttpStatus.BAD_REQUEST,
      );
    }

    await this.prisma.petPhoto.delete({ where: { id: photoId } });
    await this.photosService.removeStored(target.url);

    const remaining = await this.prisma.petPhoto.findMany({
      where: { petId },
      orderBy: { position: 'asc' },
    });

    // Re-index positions sequentially (0, 1, 2, ...)
    for (let i = 0; i < remaining.length; i++) {
      if (remaining[i]!.position !== i) {
        await this.prisma.petPhoto.update({
          where: { id: remaining[i]!.id },
          data: { position: i },
        });
      }
    }

    const normalized = await this.prisma.petPhoto.findMany({
      where: { petId },
      orderBy: { position: 'asc' },
    });

    return { photos: normalized.map(toPhotoView) };
  }

  async reorderPhotos(
    petId: string,
    photoIds: string[],
    user: User,
  ): Promise<{ photos: PetPhotoView[] }> {
    await this.getOwnedPetOrThrow(petId, user.id);

    const existing = await this.prisma.petPhoto.findMany({
      where: { petId },
      orderBy: { position: 'asc' },
    });

    if (
      photoIds.length !== existing.length ||
      new Set(photoIds).size !== existing.length ||
      !existing.every((p) => photoIds.includes(p.id))
    ) {
      throw new AppError(
        'INVALID_PHOTO_ORDER',
        'Photo order must include all current photos for this listing.',
        HttpStatus.BAD_REQUEST,
      );
    }

    await this.prisma.$transaction(async (tx) => {
      // Shift to temporary negative/offset positions to avoid unique (petId, position) collisions
      for (let i = 0; i < photoIds.length; i++) {
        await tx.petPhoto.update({
          where: { id: photoIds[i]! },
          data: { position: 1000 + i },
        });
      }
      for (let i = 0; i < photoIds.length; i++) {
        await tx.petPhoto.update({
          where: { id: photoIds[i]! },
          data: { position: i },
        });
      }
    });

    const updated = await this.prisma.petPhoto.findMany({
      where: { petId },
      orderBy: { position: 'asc' },
    });

    return { photos: updated.map(toPhotoView) };
  }

  async browsePets(query: BrowsePetsQuery): Promise<{
    items: PetSummaryView[];
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  }> {
    const where = {
      status: { in: ['available', 'reserved'] as PetStatus[] },
      ...(query.city ? { city: query.city } : {}),
      ...(query.type ? { type: query.type } : {}),
      ...(query.age ? { ageMonths: getAgeMonthsFilter(query.age) } : {}),
    };

    const [total, pets] = await Promise.all([
      this.prisma.pet.count({ where }),
      this.prisma.pet.findMany({
        where,
        include: { photos: { orderBy: { position: 'asc' } } },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * BROWSE_PAGE_SIZE,
        take: BROWSE_PAGE_SIZE,
      }),
    ]);

    const items: PetSummaryView[] = pets.map((pet) => ({
      id: pet.id,
      name: pet.name,
      type: pet.type,
      breed: pet.breed,
      ageMonths: pet.ageMonths,
      gender: pet.gender,
      city: pet.city,
      area: pet.area,
      status: pet.status,
      firstPhotoUrl: pet.photos?.[0]?.url ?? null,
      createdAt: pet.createdAt,
    }));

    return {
      items,
      page: query.page,
      pageSize: BROWSE_PAGE_SIZE,
      total,
      totalPages: Math.max(1, Math.ceil(total / BROWSE_PAGE_SIZE)),
    };
  }

  async getPetDetail(petId: string, viewer?: User): Promise<PetDetailView> {
    const pet = await this.prisma.pet.findUnique({
      where: { id: petId },
      include: {
        photos: { orderBy: { position: 'asc' } },
        owner: true,
      },
    });

    if (!pet) {
      throw new AppError(
        'PET_NOT_FOUND',
        'Pet listing not found.',
        HttpStatus.NOT_FOUND,
      );
    }

    const isOwner = viewer?.id === pet.ownerId;
    const isAdmin = viewer?.role === 'admin';
    if (pet.status === 'removed' && !isOwner && !isAdmin) {
      throw new AppError(
        'PET_NOT_FOUND',
        'This listing is no longer available.',
        HttpStatus.NOT_FOUND,
      );
    }

    let hasPendingRequest = false;
    if (viewer && !isOwner) {
      const pending = await this.prisma.visitRequest.findFirst({
        where: {
          petId: pet.id,
          requesterId: viewer.id,
          status: 'pending',
        },
      });
      hasPendingRequest = Boolean(pending);
    }

    const listedDaysAgo = Math.max(
      0,
      Math.floor((Date.now() - pet.createdAt.getTime()) / (24 * 60 * 60 * 1000)),
    );

    return {
      id: pet.id,
      name: pet.name,
      type: pet.type,
      breed: pet.breed,
      ageMonths: pet.ageMonths,
      gender: pet.gender,
      vaccinated: pet.vaccinated,
      neutered: pet.neutered,
      temperament: pet.temperament,
      reason: pet.reason,
      city: pet.city,
      area: pet.area,
      status: pet.status,
      adoptedAt: pet.adoptedAt,
      createdAt: pet.createdAt,
      listedDaysAgo,
      ownerFirstName: getFirstName(pet.owner?.name),
      photos: (pet.photos ?? []).map(toPhotoView),
      isOwner,
      hasPendingRequest,
    };
  }

  async getMyPets(userId: string): Promise<{ items: MyPetView[] }> {
    const pets = await this.prisma.pet.findMany({
      where: {
        ownerId: userId,
        status: { in: ['available', 'reserved', 'adopted'] },
      },
      include: { photos: { orderBy: { position: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });

    const items: MyPetView[] = await Promise.all(
      pets.map(async (pet) => {
        const [pendingRequestCount, approvedRequestCount] = await Promise.all([
          this.prisma.visitRequest.count({
            where: { petId: pet.id, status: 'pending' },
          }),
          this.prisma.visitRequest.count({
            where: { petId: pet.id, status: 'approved' },
          }),
        ]);

        return {
          id: pet.id,
          name: pet.name,
          type: pet.type,
          breed: pet.breed,
          ageMonths: pet.ageMonths,
          gender: pet.gender,
          vaccinated: pet.vaccinated,
          neutered: pet.neutered,
          temperament: pet.temperament,
          reason: pet.reason,
          city: pet.city,
          area: pet.area,
          status: pet.status,
          adoptedAt: pet.adoptedAt,
          firstPhotoUrl: pet.photos?.[0]?.url ?? null,
          photos: (pet.photos ?? []).map(toPhotoView),
          createdAt: pet.createdAt,
          pendingRequestCount,
          approvedRequestCount,
        };
      }),
    );

    return { items };
  }

  async updateStatus(
    petId: string,
    user: User,
    input: UpdatePetStatusInput,
  ): Promise<PetDetailView> {
    const pet = await this.getOwnedPetOrThrow(petId, user.id);

    if (
      pet.status === 'removed' &&
      (pet.removedReason === 'by_admin' || pet.removedReason === 'auto_hidden')
    ) {
      throw new AppError(
        'MODERATION_LOCKED',
        'This listing was hidden for review and cannot be reactivated directly.',
        HttpStatus.FORBIDDEN,
      );
    }

    if (pet.status === 'adopted' && input.status !== 'adopted') {
      throw new AppError(
        'ALREADY_ADOPTED',
        'Adopted listings cannot be reopened.',
        HttpStatus.BAD_REQUEST,
      );
    }

    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      if (input.status === 'adopted') {
        if (input.adoptedRequestId) {
          const req = await tx.visitRequest.findUnique({
            where: { id: input.adoptedRequestId },
          });
          if (!req || req.petId !== petId || req.status !== 'approved') {
            throw new AppError(
              'INVALID_ADOPTED_REQUEST',
              'Selected visit request must be an approved request for this pet.',
              HttpStatus.BAD_REQUEST,
            );
          }
        }

        await tx.pet.update({
          where: { id: petId },
          data: {
            status: 'adopted',
            adoptedAt: now,
          },
        });

        // PRD 5.7: All remaining pending requests become declined automatically
        await tx.visitRequest.updateMany({
          where: { petId, status: 'pending' },
          data: { status: 'declined', decidedAt: now },
        });
      } else if (input.status === 'removed') {
        await tx.pet.update({
          where: { id: petId },
          data: {
            status: 'removed',
            removedReason: 'by_owner',
          },
        });
        await tx.visitRequest.updateMany({
          where: { petId, status: 'pending' },
          data: { status: 'declined', decidedAt: now },
        });
      } else {
        await tx.pet.update({
          where: { id: petId },
          data: {
            status: input.status,
            removedReason: null,
          },
        });
      }
    });

    return this.getPetDetail(petId, user);
  }
}
