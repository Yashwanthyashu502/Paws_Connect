import { Global, Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AdminGuard, AuthGuard, OptionalAuthGuard } from './auth.guards';
import { AuthService } from './auth.service';
import { ConsoleOtpSender, OTP_SENDER } from './otp-sender';

@Global()
@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthGuard,
    OptionalAuthGuard,
    AdminGuard,
    {
      provide: OTP_SENDER,
      useClass: ConsoleOtpSender,
    },
  ],
  exports: [AuthService, AuthGuard, OptionalAuthGuard, AdminGuard, OTP_SENDER],
})
export class AuthModule {}
