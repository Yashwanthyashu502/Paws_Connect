import { Module } from '@nestjs/common';
import { AdminModule } from './admin/admin.module';
import { AuthModule } from './auth/auth.module';
import { HealthController } from './health/health.controller';
import { PetsModule } from './pets/pets.module';
import { PhotosModule } from './photos/photos.module';
import { PrismaModule } from './prisma/prisma.module';
import { ReportsModule } from './reports/reports.module';
import { UsersModule } from './users/users.module';
import { VisitRequestsModule } from './visit-requests/visit-requests.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    PhotosModule,
    UsersModule,
    PetsModule,
    VisitRequestsModule,
    ReportsModule,
    AdminModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
