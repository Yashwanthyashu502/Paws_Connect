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
  public sent: Array<{ email: string; code: string }> = [];

  async sendOtp(email: string, code: string): Promise<void> {
    this.sent.push({ email, code });
  }

  lastCodeFor(email: string): string {
    const entry = [...this.sent].reverse().find((s) => s.email === email);
    if (!entry) throw new Error(`No OTP sent for ${email}`);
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

  it('rejects invalid email addresses', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/otp/request')
      .send({ email: 'not-an-email' })
      .expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('verifies Email OTP, sets httpOnly cookie, onboards user with Indian mobile, logs out, and soft deletes', async () => {
    const agent = request.agent(app.getHttpServer());
    const email = 'yash@example.com';

    await agent
      .post('/api/v1/auth/otp/request')
      .send({ email })
      .expect(200);

    const code = otpSender.lastCodeFor(email);

    const verifyRes = await agent
      .post('/api/v1/auth/otp/verify')
      .send({ email, code })
      .expect(200);

    expect(verifyRes.body.needsOnboarding).toBe(true);
    expect(verifyRes.body.user.emailVerified).toBe(true);
    expect(verifyRes.headers['set-cookie']?.[0]).toContain('HttpOnly');

    // Invalid Indian mobile rejected during onboarding
    await agent
      .patch('/api/v1/me')
      .send({ name: 'Yashwanth S', city: 'Mangaluru', phone: '12345' })
      .expect(400);

    const patchRes = await agent
      .patch('/api/v1/me')
      .send({ name: 'Yashwanth S', city: 'Mangaluru', phone: '9876543210' })
      .expect(200);
    expect(patchRes.body.user.name).toBe('Yashwanth S');
    expect(patchRes.body.user.city).toBe('Mangaluru');
    expect(patchRes.body.user.phone).toBe('+919876543210');

    const meRes = await agent.get('/api/v1/me').expect(200);
    expect(meRes.body.user.email).toBe(email);

    await agent.post('/api/v1/auth/logout').expect(200);
    await agent.get('/api/v1/me').expect(401);

    // Log back in and test soft delete removes active pets
    await agent
      .post('/api/v1/auth/otp/request')
      .send({ email })
      .expect(200);
    const code2 = otpSender.lastCodeFor(email);
    const login2 = await agent
      .post('/api/v1/auth/otp/verify')
      .send({ email, code: code2 })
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
    const email = 'attempts@example.com';
    await request(app.getHttpServer())
      .post('/api/v1/auth/otp/request')
      .send({ email })
      .expect(200);

    const realCode = otpSender.lastCodeFor(email);
    const wrongCode = realCode === '000000' ? '111111' : '000000';

    for (let i = 0; i < 4; i++) {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/otp/verify')
        .send({ email, code: wrongCode })
        .expect(400);
      expect(res.body.error.code).toBe('OTP_INVALID');
    }

    const fifth = await request(app.getHttpServer())
      .post('/api/v1/auth/otp/verify')
      .send({ email, code: wrongCode })
      .expect(400);
    expect(fifth.body.error.code).toBe('OTP_MAX_ATTEMPTS');

    await request(app.getHttpServer())
      .post('/api/v1/auth/otp/verify')
      .send({ email, code: realCode })
      .expect(400);
  });

  it('rate limits after 5 OTP requests per email per hour', async () => {
    const email = 'ratelimit@example.com';
    for (let i = 0; i < 5; i++) {
      await request(app.getHttpServer())
        .post('/api/v1/auth/otp/request')
        .send({ email })
        .expect(200);
    }

    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/otp/request')
      .send({ email })
      .expect(429);
    expect(res.body.error.code).toBe('OTP_RATE_LIMITED');
  });
});
