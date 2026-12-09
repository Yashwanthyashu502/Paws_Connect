import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { OTP_SENDER, type OtpSender } from '../src/auth/otp-sender';
import { GlobalExceptionFilter } from '../src/common/http-exception.filter';
import { PrismaService } from '../src/prisma/prisma.service';
import { InMemoryPrismaService } from './in-memory-prisma';

class MemoryOtpSender implements OtpSender {
  public sent: Array<{ phone: string; code: string }> = [];

  async sendOtp(phone: string, code: string): Promise<void> {
    this.sent.push({ phone, code });
  }

  lastCodeFor(phone: string): string {
    const entry = [...this.sent].reverse().find((s) => s.phone === phone);
    if (!entry) throw new Error(`No OTP sent for ${phone}`);
    return entry.code;
  }
}

describe('Auth & Profile /me (e2e)', () => {
  let app: INestApplication;
  let prisma: InMemoryPrismaService;
  let otpSender: MemoryOtpSender;

  beforeAll(async () => {
    prisma = new InMemoryPrismaService();
    otpSender = new MemoryOtpSender();

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(OTP_SENDER)
      .useValue(otpSender)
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

  it('rejects invalid Indian mobile numbers', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/otp/request')
      .send({ phone: '1234567890' })
      .expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('verifies OTP, sets httpOnly cookie, onboards user, logs out, and soft deletes', async () => {
    const agent = request.agent(app.getHttpServer());

    await agent
      .post('/api/v1/auth/otp/request')
      .send({ phone: '9876543210' })
      .expect(200);

    const code = otpSender.lastCodeFor('+919876543210');

    const verifyRes = await agent
      .post('/api/v1/auth/otp/verify')
      .send({ phone: '9876543210', code })
      .expect(200);

    expect(verifyRes.body.needsOnboarding).toBe(true);
    expect(verifyRes.body.user.phoneVerified).toBe(true);
    expect(verifyRes.headers['set-cookie']?.[0]).toContain('HttpOnly');

    const patchRes = await agent
      .patch('/api/v1/me')
      .send({ name: 'Yashwanth S', city: 'Mangaluru' })
      .expect(200);
    expect(patchRes.body.user.name).toBe('Yashwanth S');
    expect(patchRes.body.user.city).toBe('Mangaluru');

    const meRes = await agent.get('/api/v1/me').expect(200);
    expect(meRes.body.user.name).toBe('Yashwanth S');

    await agent.post('/api/v1/auth/logout').expect(200);
    await agent.get('/api/v1/me').expect(401);

    // Log back in and test soft delete removes active pets
    await agent
      .post('/api/v1/auth/otp/request')
      .send({ phone: '9876543210' })
      .expect(200);
    const code2 = otpSender.lastCodeFor('+919876543210');
    const login2 = await agent
      .post('/api/v1/auth/otp/verify')
      .send({ phone: '9876543210', code: code2 })
      .expect(200);
    expect(login2.body.needsOnboarding).toBe(false);

    const pet = await prisma.pet.create({
      data: {
        ownerId: login2.body.user.id,
        name: 'Bruno',
        type: 'dog',
        breed: 'Indie',
        ageMonths: 8,
        gender: 'male',
        vaccinated: 'yes',
        neutered: 'no',
        temperament: ['friendly'],
        reason: 'Moving abroad next month and looking for a caring family.',
        city: 'Mangaluru',
        area: 'Kadri',
      },
    });

    await agent.delete('/api/v1/me').expect(200);
    const deletedPet = await prisma.pet.findUnique({ where: { id: pet.id } });
    expect(deletedPet?.status).toBe('removed');
    expect(deletedPet?.removedReason).toBe('by_owner');
    await agent.get('/api/v1/me').expect(401);
  });

  it('invalidates OTP after 5 wrong attempts', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/otp/request')
      .send({ phone: '9876500001' })
      .expect(200);

    const realCode = otpSender.lastCodeFor('+919876500001');
    const wrongCode = realCode === '000000' ? '111111' : '000000';

    for (let i = 0; i < 4; i++) {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/otp/verify')
        .send({ phone: '9876500001', code: wrongCode })
        .expect(400);
      expect(res.body.error.code).toBe('OTP_INVALID');
    }

    const fifth = await request(app.getHttpServer())
      .post('/api/v1/auth/otp/verify')
      .send({ phone: '9876500001', code: wrongCode })
      .expect(400);
    expect(fifth.body.error.code).toBe('OTP_MAX_ATTEMPTS');

    // Real code must now also fail because OTP was invalidated
    await request(app.getHttpServer())
      .post('/api/v1/auth/otp/verify')
      .send({ phone: '9876500001', code: realCode })
      .expect(400);
  });

  it('rate limits after 5 OTP requests per number per hour', async () => {
    const phone = '9876500002';
    for (let i = 0; i < 5; i++) {
      await request(app.getHttpServer())
        .post('/api/v1/auth/otp/request')
        .send({ phone })
        .expect(200);
    }

    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/otp/request')
      .send({ phone })
      .expect(429);
    expect(res.body.error.code).toBe('OTP_RATE_LIMITED');
  });
});
