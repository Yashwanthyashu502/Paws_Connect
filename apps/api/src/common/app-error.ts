import { HttpException, HttpStatus } from '@nestjs/common';

export class AppError extends HttpException {
  public readonly code: string;

  constructor(code: string, message: string, status: HttpStatus) {
    super({ error: { code, message } }, status);
    this.code = code;
  }
}
