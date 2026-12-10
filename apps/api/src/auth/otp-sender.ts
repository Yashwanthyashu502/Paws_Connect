import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { AppError } from '../common/app-error';

export const OTP_SENDER = Symbol('OTP_SENDER');

export interface OtpSender {
  sendOtp(email: string, code: string): Promise<void>;
}

@Injectable()
export class ConsoleOtpSender implements OtpSender {
  private readonly logger = new Logger(ConsoleOtpSender.name);

  async sendOtp(email: string, code: string): Promise<void> {
    if (process.env.NODE_ENV === 'production') {
      throw new AppError(
        'OTP_PROVIDER_NOT_CONFIGURED',
        'Email verification is not configured on the server yet.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
    this.logger.log(`[DEV OTP] Email: ${email} | Code: ${code}`);
  }
}

@Injectable()
export class ResendOtpSender implements OtpSender {
  private readonly logger = new Logger(ResendOtpSender.name);

  async sendOtp(email: string, code: string): Promise<void> {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      throw new AppError(
        'OTP_PROVIDER_NOT_CONFIGURED',
        'RESEND_API_KEY is not configured.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    const from =
      process.env.RESEND_FROM_EMAIL ?? 'PawsConnect <onboarding@resend.dev>';

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [email],
        subject: 'Your PawsConnect verification code',
        text: `Your PawsConnect verification code is ${code}. It expires in 5 minutes. If you did not request this, you can safely ignore this email.`,
        html: `
          <div style="font-family:Inter,system-ui,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#1c1917;">
            <h2 style="margin:0 0 8px;">PawsConnect Verification</h2>
            <p style="margin:0 0 16px;color:#57534e;">Use this 6-digit code to sign in. It expires in 5 minutes.</p>
            <div style="font-size:32px;font-weight:700;letter-spacing:8px;padding:16px;background:#faf7f4;border:1px solid #e7e5e4;border-radius:12px;text-align:center;">
              ${code}
            </div>
            <p style="margin:16px 0 0;font-size:12px;color:#78716c;">PawsConnect Mangaluru — Free adoption &amp; rehoming. Pets are never sold here.</p>
          </div>
        `,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      this.logger.error(
        `Resend API returned ${res.status}: ${errText.slice(0, 200)}`,
      );
      throw new AppError(
        'OTP_DELIVERY_FAILED',
        'Could not send verification email right now. Please try again.',
        HttpStatus.BAD_GATEWAY,
      );
    }
  }
}
