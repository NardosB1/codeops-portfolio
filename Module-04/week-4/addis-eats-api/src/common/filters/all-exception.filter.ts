import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { REQUEST_ID_HEADER } from '../middleware/request-id.middleware';

interface NormalizedError {
  statusCode: number;
  error: string;
  message: string | string[];
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();
    const requestId = String(req.headers[REQUEST_ID_HEADER] ?? 'unknown');

    const normalized = this.translate(exception);

    if (normalized.statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(
        JSON.stringify({
          requestId,
          method: req.method,
          path: req.originalUrl,
          statusCode: normalized.statusCode,
          error: exception instanceof Error ? exception.message : String(exception),
        }),
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    res.status(normalized.statusCode).json({
      success: false,
      requestId,
      statusCode: normalized.statusCode,
      error: normalized.error,
      message: normalized.message,
      path: req.originalUrl,
      timestamp: new Date().toISOString(),
    });
  }

  private translate(exception: unknown): NormalizedError {
    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const response = exception.getResponse();

      if (typeof response === 'string') {
        return {
          statusCode,
          error: exception.name,
          message: response,
        };
      }

      if (typeof response === 'object' && response !== null) {
        const body = response as Record<string, unknown>;
        const message =
          typeof body.message === 'string' || Array.isArray(body.message)
            ? (body.message as string | string[])
            : exception.message;
        const error =
          typeof body.error === 'string' ? body.error : exception.name;

        return { statusCode, error, message };
      }
    }

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'InternalServerError',
      message: 'An unexpected error occurred',
    };
  }
}