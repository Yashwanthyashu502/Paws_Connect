import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import sharp from 'sharp';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { OTP_SENDER, type OtpSender } from '../src/auth/otp-sender';
import { GlobalExceptionFilter } from '../src/common/http-exception.filter';
import { PHOTO_STORAGE, type PhotoStorage } from '../src/photos/photo-storage';
import { PrismaService } from '../src/prisma/prisma.service';
import { InMemoryPrismaService } from './in-memory-prisma';

class MemoryOtpSender implements OtpSender {
  public codes = new Map<string, string>();
  async sendOtp(phone: string, code: string): Promise<void> {
    this.codes.set(phone, code);
  }
}

class MemoryPhotoStorage implements PhotoStorage {
  public files = new Map<string, Buffer>();
  async save(buffer: Buffer, filename: string): Promise<string> {
    const url = `/uploads/test-${this.files.size + 1}-${filename}`;
    this.files.set(url, buffer);
    return url;
  }
  async remove(url: string): Promise<void> {
    this.files.delete(url);
  }
}

async function loginAgent(
  app: INestApplication,
  otpSender: MemoryOtpSender,
  phone: string,
  name: string,
) {
  const email = `${phone}@example.com`;
  const agent = request.agent(app.getHttpServer());
  await agent.post('/api/v1/auth/otp/request').send({ email }).expect(200);
  const code = otpSender.codes.get(email)!;
  await agent
    .post('/api/v1/auth/otp/verify')
    .send({ email, code })
    .expect(200);
  await agent
    .patch('/api/v1/me')
    .send({ name, city: 'Mangaluru', phone })
    .expect(200);
  return agent;
}

describe('Pets, Photos & Browse (e2e)', () => {
  let app: INestApplication;
  let prisma: InMemoryPrismaService;
  let otpSender: MemoryOtpSender;
  let storage: MemoryPhotoStorage;

  beforeAll(async () => {
    prisma = new InMemoryPrismaService();
    otpSender = new MemoryOtpSender();
    storage = new MemoryPhotoStorage();

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(OTP_SENDER)
      .useValue(otpSender)
      .overrideProvider(PHOTO_STORAGE)
      .useValue(storage)
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.use(cookieParser());
    app.useGlobalFilters(new GlobalExceptionFilter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('blocks price patterns in listing reason', async () => {
    const owner = await loginAgent(app, otpSender, '9880000001', 'Asha Rao');
    const res = await owner
      .post('/api/v1/pets')
      .send({
        name: 'Milo',
        type: 'dog',
        ageMonths: 5,
        gender: 'male',
        vaccinated: 'yes',
        neutered: 'no',
        reason: 'Asking Rs. 3000 for puppy food and shots.',
        city: 'Mangaluru',
      })
      .expect(400);

    expect(res.body.error.message).toContain("pets can't be sold here");
  });

  it('uploads & resizes photos, enforces ownership, and never exposes phone in browse/detail', async () => {
    const owner = await loginAgent(app, otpSender, '9880000002', 'Rahul Shetty');
    const other = await loginAgent(app, otpSender, '9880000003', 'Neha Kamath');

    const created = await owner
      .post('/api/v1/pets')
      .send({
        name: 'Poppy',
        type: 'dog',
        breed: 'Indie',
        ageMonths: 4,
        gender: 'female',
        vaccinated: 'partially',
        neutered: 'no',
        temperament: ['friendly', 'playful'],
        reason: 'Relocating to a smaller hostel room where pets are not allowed.',
        city: 'Mangaluru',
        area: 'Kadri',
      })
      .expect(201);

    const petId = created.body.id as string;

    const samplePng = await sharp({
      create: {
        width: 1600,
        height: 900,
        channels: 3,
        background: { r: 220, g: 160, b: 100 },
      },
    })
      .png()
      .toBuffer();

    // Non-owner cannot upload photos or edit listing
    await other
      .post(`/api/v1/pets/${petId}/photos`)
      .attach('photos', samplePng, { filename: 'poppy.png', contentType: 'image/png' })
      .expect(403);

    await other
      .patch(`/api/v1/pets/${petId}`)
      .send({ area: 'Bejai' })
      .expect(403);

    const uploadRes = await owner
      .post(`/api/v1/pets/${petId}/photos`)
      .attach('photos', samplePng, { filename: 'poppy1.png', contentType: 'image/png' })
      .attach('photos', samplePng, { filename: 'poppy2.png', contentType: 'image/png' })
      .expect(201);

    expect(uploadRes.body.photos).toHaveLength(2);
    const storedBuf = storage.files.get(uploadRes.body.photos[0].url)!;
    const meta = await sharp(storedBuf).metadata();
    expect(meta.format).toBe('webp');
    expect(meta.width).toBe(1200);

    // Reorder & remove one photo
    const photoIds = uploadRes.body.photos.map((p: { id: string }) => p.id);
    const reordered = await owner
      .patch(`/api/v1/pets/${petId}/photos/reorder`)
      .send({ photoIds: [photoIds[1], photoIds[0]] })
      .expect(200);
    expect(reordered.body.photos[0].id).toBe(photoIds[1]);

    await owner
      .delete(`/api/v1/pets/${petId}/photos/${photoIds[0]}`)
      .expect(200);

    // Cannot delete the last remaining photo
    await owner
      .delete(`/api/v1/pets/${petId}/photos/${photoIds[1]}`)
      .expect(400);

    // Public browse & detail work without login and never leak phone numbers
    const browseRes = await request(app.getHttpServer())
      .get('/api/v1/pets?city=Mangaluru&type=dog&age=puppy_kitten')
      .expect(200);
    expect(browseRes.body.items).toHaveLength(1);
    expect(JSON.stringify(browseRes.body)).not.toContain('9880000002');

    const detailRes = await request(app.getHttpServer())
      .get(`/api/v1/pets/${petId}`)
      .expect(200);
    expect(detailRes.body.ownerFirstName).toBe('Rahul');
    expect(detailRes.body.photos).toHaveLength(1);
    expect(JSON.stringify(detailRes.body)).not.toContain('9880000002');
  });

  it('enforces max 5 active listings per user and excludes adopted/removed from browse', async () => {
    const lister = await loginAgent(app, otpSender, '9880000004', 'Kiran Hegde');

    const ids: string[] = [];
    for (let i = 1; i <= 5; i++) {
      const res = await lister
        .post('/api/v1/pets')
        .send({
          name: `Cat-${i}`,
          type: 'cat',
          ageMonths: 18,
          gender: 'female',
          vaccinated: 'yes',
          neutered: 'yes',
          reason: 'Rescued kitten ready for a loving indoor home in Mangaluru.',
          city: 'Mangaluru',
        })
        .expect(201);
      ids.push(res.body.id);
    }

    // 6th active listing blocked
    await lister
      .post('/api/v1/pets')
      .send({
        name: 'Cat-6',
        type: 'cat',
        ageMonths: 18,
        gender: 'male',
        vaccinated: 'yes',
        neutered: 'yes',
        reason: 'Rescued kitten ready for a loving indoor home in Mangaluru.',
        city: 'Mangaluru',
      })
      .expect(400);

    // Mark Cat-1 adopted and Cat-2 removed -> excluded from browse
    await lister
      .patch(`/api/v1/pets/${ids[0]}/status`)
      .send({ status: 'adopted' })
      .expect(200);
    await lister
      .patch(`/api/v1/pets/${ids[1]}/status`)
      .send({ status: 'removed' })
      .expect(200);

    const browse = await request(app.getHttpServer())
      .get('/api/v1/pets?type=cat')
      .expect(200);
    const names = browse.body.items.map((p: { name: string }) => p.name);
    expect(names).not.toContain('Cat-1');
    expect(names).not.toContain('Cat-2');
    expect(names).toContain('Cat-3');
  });
});
