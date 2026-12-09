import { Injectable, Logger } from '@nestjs/common';

export const OTP_SENDER = Symbol('OTP_SENDER');

export interface OtpSender {
  sendOtp(phone: string, code: string): Promise<void>;
}

@Injectable()
export class ConsoleOtpSender implements OtpSender {
  private readonly logger = new Logger(ConsoleOtpSender.name);

  async sendOtp(phone: string, code: string): Promise<void> {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        'ConsoleOtpSender cannot be used in production. Configure an SMS provider.',
      );
    }
    this.logger.log(`[DEV OTP] Phone: ${phone} | Code: ${code}`);
  }
}
