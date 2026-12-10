import { Global, Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AdminGuard, AuthGuard, OptionalAuthGuard } from './auth.guards';
import { AuthService } from './auth.service';
import {
  ConsoleOtpSender,
  OTP_SENDER,
  ResendOtpSender,
} from './otp-sender';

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
      useFactory: () => {
        const provider = process.env.OTP_PROVIDER;
        if (
          provider === 'resend' ||
          (provider !== 'console' && process.env.RESEND_API_KEY)
        ) {
          return new ResendOtpSender();
        }
        return new ConsoleOtpSender();
      },
    },
  ],
  exports: [AuthService, AuthGuard, OptionalAuthGuard, AdminGuard, OTP_SENDER],
})
export class AuthModule {}
