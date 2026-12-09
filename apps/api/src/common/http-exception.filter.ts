import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import type { ApiErrorBody } from '@pawsconnect/shared';
import { AppError } from './app-error';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let body: ApiErrorBody = {
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Something went wrong. Please try again.',
      },
    };

    if (exception instanceof AppError) {
      status = exception.getStatus();
      body = exception.getResponse() as ApiErrorBody;
    } else if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();
      if (
        typeof res === 'object' &&
        res !== null &&
        'error' in res &&
        typeof (res as ApiErrorBody).error?.code === 'string'
      ) {
        body = res as ApiErrorBody;
      } else {
        const message =
          typeof res === 'string'
            ? res
            : typeof res === 'object' && res !== null && 'message' in res
              ? Array.isArray((res as { message: unknown }).message)
                ? String((res as { message: unknown[] }).message[0])
                : String((res as { message: unknown }).message)
              : exception.message;
        body = {
          error: {
            code: HttpStatus[status] ?? 'HTTP_ERROR',
            message,
          },
        };
      }
    } else if (exception instanceof Error) {
      // Log method, path, and error name only (never log request body / PII)
      this.logger.error(
        `Unhandled error on ${request.method} ${request.path}: ${exception.name}`,
      );
    }

    response.status(status).json(body);
  }
}
