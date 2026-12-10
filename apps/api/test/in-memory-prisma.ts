import { randomUUID } from 'node:crypto';
import type {
  OtpCode,
  Pet,
  PetPhoto,
  PetStatus,
  Report,
  RequestStatus,
  User,
  VisitRequest,
} from '@prisma/client';

function clone<T>(val: T): T {
  return structuredClone(val);
}

/**
 * Lightweight in-memory Prisma double for Supertest HTTP e2e tests
 * covering real NestJS routing, guards, validation, cookies, and business rules.
 */
export class InMemoryPrismaService {
  public users: User[] = [];
  public otpCodes: OtpCode[] = [];
  public pets: Pet[] = [];
  public petPhotos: PetPhoto[] = [];
  public visitRequests: VisitRequest[] = [];
  public reports: Report[] = [];

  async $connect(): Promise<void> {}
  async $disconnect(): Promise<void> {}

  async $transaction<T>(fn: (tx: this) => Promise<T>): Promise<T> {
    return fn(this);
  }

  user = {
    findUnique: async ({
      where,
    }: {
      where: { id?: string; phone?: string; email?: string };
    }): Promise<User | null> => {
      const found = this.users.find(
        (u) =>
          (where.id !== undefined && u.id === where.id) ||
          (where.phone !== undefined && u.phone === where.phone) ||
          (where.email !== undefined && u.email === where.email),
      );
      return found ? clone(found) : null;
    },
    create: async ({
      data,
    }: {
      data: Partial<User>;
    }): Promise<User> => {
      const now = new Date();
      const user: User = {
        id: data.id ?? randomUUID(),
        email: data.email ?? null,
        phone: data.phone ?? null,
        name: data.name ?? null,
        city: data.city ?? null,
        role: data.role ?? 'user',
        emailVerified: data.emailVerified ?? false,
        phoneVerified: data.phoneVerified ?? false,
        isBlocked: data.isBlocked ?? false,
        deletedAt: data.deletedAt ?? null,
        createdAt: data.createdAt ?? now,
        updatedAt: now,
      };
      this.users.push(user);
      return clone(user);
    },
    update: async ({
      where,
      data,
    }: {
      where: { id: string };
      data: Partial<User>;
    }): Promise<User> => {
      const idx = this.users.findIndex((u) => u.id === where.id);
      if (idx === -1) throw new Error('User not found');
      const updated: User = {
        ...this.users[idx]!,
        ...data,
        updatedAt: new Date(),
      };
      this.users[idx] = updated;
      return clone(updated);
    },
  };

  otpCode = {
    count: async ({
      where,
    }: {
      where: { email?: string; phone?: string; createdAt?: { gte: Date } };
    }): Promise<number> => {
      return this.otpCodes.filter(
        (o) =>
          (where.email === undefined || o.email === where.email) &&
          (where.phone === undefined || o.phone === where.phone) &&
          (!where.createdAt?.gte || o.createdAt >= where.createdAt.gte),
      ).length;
    },
    findFirst: async ({
      where,
    }: {
      where: { email?: string; phone?: string; usedAt: null; expiresAt?: { gt: Date } };
      orderBy?: { createdAt: 'desc' | 'asc' };
    }): Promise<OtpCode | null> => {
      const matches = this.otpCodes
        .filter(
          (o) =>
            (where.email === undefined || o.email === where.email) &&
            (where.phone === undefined || o.phone === where.phone) &&
            o.usedAt === null &&
            (!where.expiresAt?.gt || o.expiresAt > where.expiresAt.gt),
        )
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      return matches[0] ? clone(matches[0]) : null;
    },
    create: async ({
      data,
    }: {
      data: { email?: string; phone?: string; codeHash: string; expiresAt: Date };
    }): Promise<OtpCode> => {
      const record: OtpCode = {
        id: randomUUID(),
        email: data.email ?? null,
        phone: data.phone ?? null,
        codeHash: data.codeHash,
        attempts: 0,
        expiresAt: data.expiresAt,
        usedAt: null,
        createdAt: new Date(),
      };
      this.otpCodes.push(record);
      return clone(record);
    },
    update: async ({
      where,
      data,
    }: {
      where: { id: string };
      data: Partial<OtpCode>;
    }): Promise<OtpCode> => {
      const idx = this.otpCodes.findIndex((o) => o.id === where.id);
      if (idx === -1) throw new Error('OtpCode not found');
      this.otpCodes[idx] = { ...this.otpCodes[idx]!, ...data };
      return clone(this.otpCodes[idx]!);
    },
    updateMany: async ({
      where,
      data,
    }: {
      where: { email?: string; phone?: string; usedAt: null };
      data: Partial<OtpCode>;
    }): Promise<{ count: number }> => {
      let count = 0;
      this.otpCodes = this.otpCodes.map((o) => {
        const matchEmail = where.email === undefined || o.email === where.email;
        const matchPhone = where.phone === undefined || o.phone === where.phone;
        if (matchEmail && matchPhone && o.usedAt === null) {
          count += 1;
          return { ...o, ...data };
        }
        return o;
      });
      return { count };
    },
  };

  pet = {
    findMany: async (args?: {
      where?: {
        ownerId?: string;
        status?: PetStatus | { in: PetStatus[] };
        city?: string;
        type?: Pet['type'];
        ageMonths?: { gte?: number; lte?: number; lt?: number };
      };
      include?: { photos?: boolean | { orderBy?: { position: 'asc' } }; owner?: boolean };
      orderBy?: { createdAt: 'desc' | 'asc' };
      skip?: number;
      take?: number;
    }): Promise<Array<Pet & { photos?: PetPhoto[]; owner?: User }>> => {
      const w = args?.where ?? {};
      let list = this.pets.filter((p) => {
        if (w.ownerId !== undefined && p.ownerId !== w.ownerId) return false;
        if (w.city !== undefined && p.city !== w.city) return false;
        if (w.type !== undefined && p.type !== w.type) return false;
        if (w.status !== undefined) {
          if (typeof w.status === 'string' && p.status !== w.status) return false;
          if (typeof w.status === 'object' && 'in' in w.status && !w.status.in.includes(p.status)) {
            return false;
          }
        }
        if (w.ageMonths !== undefined) {
          if (w.ageMonths.gte !== undefined && p.ageMonths < w.ageMonths.gte) return false;
          if (w.ageMonths.lte !== undefined && p.ageMonths > w.ageMonths.lte) return false;
          if (w.ageMonths.lt !== undefined && p.ageMonths >= w.ageMonths.lt) return false;
        }
        return true;
      });
      if (args?.orderBy?.createdAt === 'desc') {
        list = [...list].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      }
      if (args?.skip !== undefined || args?.take !== undefined) {
        const start = args.skip ?? 0;
        const end = args.take !== undefined ? start + args.take : undefined;
        list = list.slice(start, end);
      }
      return list.map((p) => ({
        ...clone(p),
        ...(args?.include?.photos
          ? {
              photos: this.petPhotos
                .filter((ph) => ph.petId === p.id)
                .sort((a, b) => a.position - b.position)
                .map(clone),
            }
          : {}),
        ...(args?.include?.owner
          ? { owner: clone(this.users.find((u) => u.id === p.ownerId)!) }
          : {}),
      }));
    },
    findUnique: async ({
      where,
      include,
    }: {
      where: { id: string };
      include?: { photos?: boolean | { orderBy?: { position: 'asc' } }; owner?: boolean };
    }): Promise<(Pet & { photos?: PetPhoto[]; owner?: User }) | null> => {
      const found = this.pets.find((p) => p.id === where.id);
      if (!found) return null;
      return {
        ...clone(found),
        ...(include?.photos
          ? {
              photos: this.petPhotos
                .filter((ph) => ph.petId === found.id)
                .sort((a, b) => a.position - b.position)
                .map(clone),
            }
          : {}),
        ...(include?.owner
          ? { owner: clone(this.users.find((u) => u.id === found.ownerId)!) }
          : {}),
      };
    },
    count: async (args?: {
      where?: {
        ownerId?: string;
        status?: PetStatus | { in: PetStatus[] };
        city?: string;
        type?: Pet['type'];
        ageMonths?: { gte?: number; lte?: number; lt?: number };
      };
    }): Promise<number> => {
      const list = await this.pet.findMany({ where: args?.where });
      return list.length;
    },
    create: async ({
      data,
    }: {
      data: Omit<Pet, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'removedReason' | 'adoptedAt'> &
        Partial<Pick<Pet, 'id' | 'status' | 'removedReason' | 'adoptedAt'>>;
    }): Promise<Pet> => {
      const now = new Date();
      const pet: Pet = {
        id: data.id ?? randomUUID(),
        ownerId: data.ownerId,
        name: data.name,
        type: data.type,
        breed: data.breed ?? null,
        ageMonths: data.ageMonths,
        gender: data.gender,
        vaccinated: data.vaccinated,
        neutered: data.neutered,
        temperament: data.temperament ?? [],
        reason: data.reason,
        city: data.city,
        area: data.area ?? null,
        status: data.status ?? 'available',
        removedReason: data.removedReason ?? null,
        adoptedAt: data.adoptedAt ?? null,
        createdAt: now,
        updatedAt: now,
      };
      this.pets.push(pet);
      return clone(pet);
    },
    update: async ({
      where,
      data,
    }: {
      where: { id: string };
      data: Partial<Pet>;
    }): Promise<Pet> => {
      const idx = this.pets.findIndex((p) => p.id === where.id);
      if (idx === -1) throw new Error('Pet not found');
      this.pets[idx] = { ...this.pets[idx]!, ...data, updatedAt: new Date() };
      return clone(this.pets[idx]!);
    },
    updateMany: async ({
      where,
      data,
    }: {
      where: { id?: { in: string[] }; ownerId?: string; status?: { in: PetStatus[] } };
      data: Partial<Pet>;
    }): Promise<{ count: number }> => {
      let count = 0;
      this.pets = this.pets.map((p) => {
        const matchId = !where.id?.in || where.id.in.includes(p.id);
        const matchOwner = !where.ownerId || p.ownerId === where.ownerId;
        const matchStatus = !where.status?.in || where.status.in.includes(p.status);
        if (matchId && matchOwner && matchStatus) {
          count += 1;
          return { ...p, ...data, updatedAt: new Date() };
        }
        return p;
      });
      return { count };
    },
  };

  petPhoto = {
    findMany: async ({
      where,
    }: {
      where: { petId: string };
      orderBy?: { position: 'asc' };
    }): Promise<PetPhoto[]> => {
      return this.petPhotos
        .filter((p) => p.petId === where.petId)
        .sort((a, b) => a.position - b.position)
        .map(clone);
    },
    findFirst: async ({
      where,
    }: {
      where: { id?: string; petId?: string };
    }): Promise<PetPhoto | null> => {
      const found = this.petPhotos.find(
        (p) =>
          (where.id === undefined || p.id === where.id) &&
          (where.petId === undefined || p.petId === where.petId),
      );
      return found ? clone(found) : null;
    },
    create: async ({
      data,
    }: {
      data: { petId: string; url: string; position: number };
    }): Promise<PetPhoto> => {
      const photo: PetPhoto = {
        id: randomUUID(),
        petId: data.petId,
        url: data.url,
        position: data.position,
      };
      this.petPhotos.push(photo);
      return clone(photo);
    },
    update: async ({
      where,
      data,
    }: {
      where: { id: string };
      data: Partial<PetPhoto>;
    }): Promise<PetPhoto> => {
      const idx = this.petPhotos.findIndex((p) => p.id === where.id);
      if (idx === -1) throw new Error('Photo not found');
      this.petPhotos[idx] = { ...this.petPhotos[idx]!, ...data };
      return clone(this.petPhotos[idx]!);
    },
    delete: async ({ where }: { where: { id: string } }): Promise<PetPhoto> => {
      const idx = this.petPhotos.findIndex((p) => p.id === where.id);
      if (idx === -1) throw new Error('Photo not found');
      const [removed] = this.petPhotos.splice(idx, 1);
      return clone(removed!);
    },
  };

  visitRequest = {
    findFirst: async ({
      where,
    }: {
      where: { petId?: string; requesterId?: string; status?: RequestStatus };
    }): Promise<VisitRequest | null> => {
      const found = this.visitRequests.find(
        (r) =>
          (where.petId === undefined || r.petId === where.petId) &&
          (where.requesterId === undefined || r.requesterId === where.requesterId) &&
          (where.status === undefined || r.status === where.status),
      );
      return found ? clone(found) : null;
    },
    findUnique: async ({
      where,
      include,
    }: {
      where: { id: string };
      include?: { pet?: boolean | { include?: { owner?: boolean } }; requester?: boolean };
    }): Promise<
      (VisitRequest & { pet?: Pet & { owner?: User }; requester?: User }) | null
    > => {
      const found = this.visitRequests.find((r) => r.id === where.id);
      if (!found) return null;
      const pet = this.pets.find((p) => p.id === found.petId);
      const owner = pet ? this.users.find((u) => u.id === pet.ownerId) : undefined;
      return {
        ...clone(found),
        ...(include?.pet && pet
          ? {
              pet: {
                ...clone(pet),
                ...(typeof include.pet === 'object' && include.pet.include?.owner && owner
                  ? { owner: clone(owner) }
                  : {}),
              },
            }
          : {}),
        ...(include?.requester
          ? { requester: clone(this.users.find((u) => u.id === found.requesterId)!) }
          : {}),
      };
    },
    findMany: async (args?: {
      where?: {
        petId?: string | { in: string[] };
        requesterId?: string;
        status?: RequestStatus;
      };
      include?: {
        pet?: boolean | { include?: { photos?: boolean; owner?: boolean } };
        requester?: boolean;
      };
      orderBy?: { createdAt: 'desc' | 'asc' };
    }): Promise<
      Array<
        VisitRequest & {
          pet?: Pet & { photos?: PetPhoto[]; owner?: User };
          requester?: User;
        }
      >
    > => {
      const w = args?.where ?? {};
      let list = this.visitRequests.filter((r) => {
        if (w.petId !== undefined) {
          if (typeof w.petId === 'string' && r.petId !== w.petId) return false;
          if (typeof w.petId === 'object' && !w.petId.in.includes(r.petId)) return false;
        }
        if (w.requesterId !== undefined && r.requesterId !== w.requesterId) return false;
        if (w.status !== undefined && r.status !== w.status) return false;
        return true;
      });
      if (args?.orderBy?.createdAt === 'desc') {
        list = [...list].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      }
      return list.map((r) => {
        const pet = this.pets.find((p) => p.id === r.petId);
        const owner = pet ? this.users.find((u) => u.id === pet.ownerId) : undefined;
        return {
          ...clone(r),
          ...(args?.include?.pet && pet
            ? {
                pet: {
                  ...clone(pet),
                  ...(typeof args.include.pet === 'object' && args.include.pet.include?.photos
                    ? {
                        photos: this.petPhotos
                          .filter((ph) => ph.petId === pet.id)
                          .sort((a, b) => a.position - b.position)
                          .map(clone),
                      }
                    : {}),
                  ...(typeof args.include.pet === 'object' &&
                  args.include.pet.include?.owner &&
                  owner
                    ? { owner: clone(owner) }
                    : {}),
                },
              }
            : {}),
          ...(args?.include?.requester
            ? { requester: clone(this.users.find((u) => u.id === r.requesterId)!) }
            : {}),
        };
      });
    },
    count: async ({
      where,
    }: {
      where: {
        petId?: string;
        requesterId?: string;
        status?: RequestStatus;
      };
    }): Promise<number> => {
      const list = await this.visitRequest.findMany({ where });
      return list.length;
    },
    create: async ({
      data,
    }: {
      data: Omit<VisitRequest, 'id' | 'status' | 'decidedAt' | 'createdAt'>;
    }): Promise<VisitRequest> => {
      const req: VisitRequest = {
        id: randomUUID(),
        ...data,
        status: 'pending',
        decidedAt: null,
        createdAt: new Date(),
      };
      this.visitRequests.push(req);
      return clone(req);
    },
    update: async ({
      where,
      data,
    }: {
      where: { id: string };
      data: Partial<VisitRequest>;
    }): Promise<VisitRequest> => {
      const idx = this.visitRequests.findIndex((r) => r.id === where.id);
      if (idx === -1) throw new Error('VisitRequest not found');
      this.visitRequests[idx] = { ...this.visitRequests[idx]!, ...data };
      return clone(this.visitRequests[idx]!);
    },
    updateMany: async ({
      where,
      data,
    }: {
      where: {
        petId?: string | { in: string[] };
        requesterId?: string;
        status?: RequestStatus;
        id?: { not: string };
      };
      data: Partial<VisitRequest>;
    }): Promise<{ count: number }> => {
      let count = 0;
      this.visitRequests = this.visitRequests.map((r) => {
        const matchPet =
          where.petId === undefined ||
          (typeof where.petId === 'string'
            ? r.petId === where.petId
            : where.petId.in.includes(r.petId));
        const matchReq =
          where.requesterId === undefined || r.requesterId === where.requesterId;
        const matchStatus = where.status === undefined || r.status === where.status;
        const matchNotId = !where.id?.not || r.id !== where.id.not;
        if (matchPet && matchReq && matchStatus && matchNotId) {
          count += 1;
          return { ...r, ...data };
        }
        return r;
      });
      return { count };
    },
  };

  report = {
    findUnique: async ({
      where,
    }: {
      where: {
        id?: string;
        petId_reporterId?: { petId: string; reporterId: string };
      };
    }): Promise<Report | null> => {
      const found = this.reports.find(
        (r) =>
          (where.id !== undefined && r.id === where.id) ||
          (where.petId_reporterId !== undefined &&
            r.petId === where.petId_reporterId.petId &&
            r.reporterId === where.petId_reporterId.reporterId),
      );
      return found ? clone(found) : null;
    },
    findMany: async (args?: {
      where?: { petId?: string; resolvedAt?: null | { not: null }; createdAt?: { gte: Date } };
      include?: { pet?: boolean | { include?: { photos?: boolean; owner?: boolean } }; reporter?: boolean };
      orderBy?: { createdAt: 'desc' | 'asc' };
    }): Promise<
      Array<
        Report & {
          pet?: Pet & { photos?: PetPhoto[]; owner?: User };
          reporter?: User;
        }
      >
    > => {
      const w = args?.where ?? {};
      let list = this.reports.filter((r) => {
        if (w.petId !== undefined && r.petId !== w.petId) return false;
        if (w.resolvedAt === null && r.resolvedAt !== null) return false;
        if (w.createdAt?.gte && r.createdAt < w.createdAt.gte) return false;
        return true;
      });
      if (args?.orderBy?.createdAt === 'desc') {
        list = [...list].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      }
      return list.map((r) => {
        const pet = this.pets.find((p) => p.id === r.petId);
        const owner = pet ? this.users.find((u) => u.id === pet.ownerId) : undefined;
        return {
          ...clone(r),
          ...(args?.include?.pet && pet
            ? {
                pet: {
                  ...clone(pet),
                  ...(typeof args.include.pet === 'object' && args.include.pet.include?.photos
                    ? {
                        photos: this.petPhotos
                          .filter((ph) => ph.petId === pet.id)
                          .sort((a, b) => a.position - b.position)
                          .map(clone),
                      }
                    : {}),
                  ...(typeof args.include.pet === 'object' &&
                  args.include.pet.include?.owner &&
                  owner
                    ? { owner: clone(owner) }
                    : {}),
                },
              }
            : {}),
          ...(args?.include?.reporter
            ? { reporter: clone(this.users.find((u) => u.id === r.reporterId)!) }
            : {}),
        };
      });
    },
    count: async ({
      where,
    }: {
      where?: { petId?: string; reporterId?: string; resolvedAt?: null; createdAt?: { gte: Date } };
    }): Promise<number> => {
      return this.reports.filter((r) => {
        if (where?.petId !== undefined && r.petId !== where.petId) return false;
        if (where?.reporterId !== undefined && r.reporterId !== where.reporterId) return false;
        if (where?.resolvedAt === null && r.resolvedAt !== null) return false;
        if (where?.createdAt?.gte && r.createdAt < where.createdAt.gte) return false;
        return true;
      }).length;
    },
    create: async ({
      data,
    }: {
      data: { petId: string; reporterId: string; reason: string; details?: string | null };
    }): Promise<Report> => {
      const report: Report = {
        id: randomUUID(),
        petId: data.petId,
        reporterId: data.reporterId,
        reason: data.reason,
        details: data.details ?? null,
        resolvedAt: null,
        createdAt: new Date(),
      };
      this.reports.push(report);
      return clone(report);
    },
    updateMany: async ({
      where,
      data,
    }: {
      where: { id?: string; petId?: string; resolvedAt?: null };
      data: Partial<Report>;
    }): Promise<{ count: number }> => {
      let count = 0;
      this.reports = this.reports.map((r) => {
        const matchId = where.id === undefined || r.id === where.id;
        const matchPet = where.petId === undefined || r.petId === where.petId;
        const matchResolved = where.resolvedAt !== null || r.resolvedAt === null;
        if (matchId && matchPet && matchResolved) {
          count += 1;
          return { ...r, ...data };
        }
        return r;
      });
      return { count };
    },
  };
}
