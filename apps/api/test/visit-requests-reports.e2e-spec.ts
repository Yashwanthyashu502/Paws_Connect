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
  public codes = new Map<string, string>();
  async sendOtp(phone: string, code: string): Promise<void> {
    this.codes.set(phone, code);
  }
}

async function loginAs(
  app: INestApplication,
  otpSender: MemoryOtpSender,
  phone: string,
  name: string,
) {
  const email = `${phone}@example.com`;
  const agent = request.agent(app.getHttpServer());
  await agent.post('/api/v1/auth/otp/request').send({ email }).expect(200);
  const code = otpSender.codes.get(email)!;
  const res = await agent
    .post('/api/v1/auth/otp/verify')
    .send({ email, code })
    .expect(200);
  await agent
    .patch('/api/v1/me')
    .send({ name, city: 'Mangaluru', phone })
    .expect(200);
  return { agent, userId: res.body.user.id as string };
}

describe('Visit Requests, Lifecycle, Reports & Admin (e2e)', () => {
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

  it('handles visit request flow, contact gating, reserve, and auto-decline on adopted', async () => {
    const { agent: lister } = await loginAs(
      app,
      otpSender,
      '9890000001',
      'Divya Pai',
    );
    const { agent: adopter1 } = await loginAs(
      app,
      otpSender,
      '9890000002',
      'Arjun Kini',
    );
    const { agent: adopter2 } = await loginAs(
      app,
      otpSender,
      '9890000003',
      'Meera Alva',
    );

    const petRes = await lister
      .post('/api/v1/pets')
      .send({
        name: 'Lucy',
        type: 'cat',
        ageMonths: 6,
        gender: 'female',
        vaccinated: 'yes',
        neutered: 'unknown',
        reason: 'Relocating next week and want Lucy to be in a safe indoor home.',
        city: 'Mangaluru',
        area: 'Bejai',
      })
      .expect(201);
    const petId = petRes.body.id as string;

    // Unauthenticated cannot request
    await request(app.getHttpServer())
      .post(`/api/v1/pets/${petId}/visit-requests`)
      .send({
        homeType: 'apartment',
        hasOtherPets: false,
        experience: 'some',
        message: 'We have a netted balcony and experience with cats.',
      })
      .expect(401);

    // Owner cannot request own pet
    await lister
      .post(`/api/v1/pets/${petId}/visit-requests`)
      .send({
        homeType: 'apartment',
        hasOtherPets: false,
        experience: 'some',
        message: 'Trying to request my own pet should be rejected.',
      })
      .expect(400);

    // Adopter 1 & 2 submit requests
    const req1 = await adopter1
      .post(`/api/v1/pets/${petId}/visit-requests`)
      .send({
        homeType: 'apartment',
        hasOtherPets: false,
        experience: 'some',
        message: 'We live near Bejai and have a quiet, cat-proofed flat.',
      })
      .expect(201);

    // Duplicate pending request blocked
    await adopter1
      .post(`/api/v1/pets/${petId}/visit-requests`)
      .send({
        homeType: 'apartment',
        hasOtherPets: false,
        experience: 'some',
        message: 'Second pending request for the same pet should fail.',
      })
      .expect(409);

    const req2 = await adopter2
      .post(`/api/v1/pets/${petId}/visit-requests`)
      .send({
        homeType: 'independent_house',
        hasOtherPets: false,
        experience: 'experienced',
        message: 'We have had two cats before and would love to meet Lucy.',
      })
      .expect(201);

    // Lister sees requests WITHOUT phone numbers
    const petRequests = await lister
      .get(`/api/v1/pets/${petId}/visit-requests`)
      .expect(200);
    expect(petRequests.body.items).toHaveLength(2);
    expect(JSON.stringify(petRequests.body)).not.toContain('9890000002');

    // Non-owner cannot read pet's requests
    await adopter1.get(`/api/v1/pets/${petId}/visit-requests`).expect(403);

    // Contact is blocked while pending
    await adopter1
      .get(`/api/v1/visit-requests/${req1.body.id}/contact`)
      .expect(403);
    await lister
      .get(`/api/v1/visit-requests/${req1.body.id}/contact`)
      .expect(403);

    // Lister approves req1 -> pet becomes reserved; both parties get contact
    await lister
      .patch(`/api/v1/visit-requests/${req1.body.id}`)
      .send({ action: 'approve' })
      .expect(200);

    const reservedPet = await request(app.getHttpServer())
      .get(`/api/v1/pets/${petId}`)
      .expect(200);
    expect(reservedPet.body.status).toBe('reserved');

    const adopterContact = await adopter1
      .get(`/api/v1/visit-requests/${req1.body.id}/contact`)
      .expect(200);
    expect(adopterContact.body.phone).toBe('+919890000001');
    expect(adopterContact.body.whatsappUrl).toBe('https://wa.me/919890000001');

    const listerContact = await lister
      .get(`/api/v1/visit-requests/${req1.body.id}/contact`)
      .expect(200);
    expect(listerContact.body.phone).toBe('+919890000002');

    // Mark adopted -> remaining pending request (req2) is auto-declined
    await lister
      .patch(`/api/v1/pets/${petId}/status`)
      .send({ status: 'adopted', adoptedRequestId: req1.body.id })
      .expect(200);

    const adopter2Requests = await adopter2
      .get('/api/v1/me/visit-requests')
      .expect(200);
    const req2Item = adopter2Requests.body.items.find(
      (r: { id: string }) => r.id === req2.body.id,
    );
    expect(req2Item.status).toBe('declined');
  });

  it('auto-hides listing at 3 reports and supports admin moderation', async () => {
    const { agent: badOwner, userId: badOwnerId } = await loginAs(
      app,
      otpSender,
      '9890000010',
      'Seller One',
    );
    const { agent: r1 } = await loginAs(app, otpSender, '9890000011', 'Rep 1');
    const { agent: r2 } = await loginAs(app, otpSender, '9890000012', 'Rep 2');
    const { agent: r3 } = await loginAs(app, otpSender, '9890000013', 'Rep 3');
    const { agent: adminAgent, userId: adminId } = await loginAs(
      app,
      otpSender,
      '9890000099',
      'Admin Yash',
    );

    // Promote admin in DB
    await prisma.user.update({ where: { id: adminId }, data: { role: 'admin' } });

    const petRes = await badOwner
      .post('/api/v1/pets')
      .send({
        name: 'Rocky',
        type: 'dog',
        ageMonths: 10,
        gender: 'male',
        vaccinated: 'yes',
        neutered: 'no',
        reason: 'Message me directly on Instagram for adoption arrangements.',
        city: 'Mangaluru',
      })
      .expect(201);
    const petId = petRes.body.id as string;

    // Non-admin blocked from /admin/reports
    await r1.get('/api/v1/admin/reports').expect(403);

    const rep1 = await r1
      .post(`/api/v1/pets/${petId}/reports`)
      .send({ reason: 'selling_money', details: 'Asked for 5000 on phone.' })
      .expect(201);
    expect(rep1.body.autoHidden).toBe(false);

    // Duplicate report by same user blocked
    await r1
      .post(`/api/v1/pets/${petId}/reports`)
      .send({ reason: 'selling_money' })
      .expect(409);

    await r2
      .post(`/api/v1/pets/${petId}/reports`)
      .send({ reason: 'fake_spam' })
      .expect(201);

    const rep3 = await r3
      .post(`/api/v1/pets/${petId}/reports`)
      .send({ reason: 'selling_money' })
      .expect(201);
    expect(rep3.body.autoHidden).toBe(true);

    // Hidden pet disappears from browse
    const browse = await request(app.getHttpServer())
      .get('/api/v1/pets')
      .expect(200);
    expect(
      browse.body.items.some((p: { id: string }) => p.id === petId),
    ).toBe(false);

    // Admin inspects reports & blocks user
    const adminList = await adminAgent.get('/api/v1/admin/reports').expect(200);
    expect(adminList.body.reports[0].reason).toBe('selling_money');
    const reportId = adminList.body.reports[0].id as string;

    await adminAgent
      .patch(`/api/v1/admin/reports/${reportId}`)
      .send({ action: 'block_user' })
      .expect(200);

    const blockedOwner = await prisma.user.findUnique({
      where: { id: badOwnerId },
    });
    expect(blockedOwner?.isBlocked).toBe(true);
    await badOwner.get('/api/v1/me').expect(403);
  });
});
