import { HttpStatus, PipeTransform } from '@nestjs/common';
import type { ZodSchema } from 'zod';
import { AppError } from './app-error';

export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodSchema<T>) {}

  transform(value: unknown): T {
    const parsed = this.schema.safeParse(value);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      throw new AppError(
        'VALIDATION_ERROR',
        firstIssue?.message ?? 'Invalid request input.',
        HttpStatus.BAD_REQUEST,
      );
    }
    return parsed.data;
  }
}
