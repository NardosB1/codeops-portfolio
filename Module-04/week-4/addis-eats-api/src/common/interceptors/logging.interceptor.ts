import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Observable, tap } from 'rxjs';
import { REQUEST_ID_HEADER } from '../middleware/request-id.middleware';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();
    const startedAt = Date.now();
    const requestId = String(req.headers[REQUEST_ID_HEADER] ?? 'unknown');
    const handler = `${context.getClass().name}.${context.getHandler().name}`;

    return next.handle().pipe(
      tap({
        next: () => {
          this.writeLog({
            level: 'info',
            requestId,
            method: req.method,
            path: req.originalUrl,
            statusCode: res.statusCode,
            durationMs: Date.now() - startedAt,
            handler,
          });
        },
        error: (err: unknown) => {
          const errorName = err instanceof Error ? err.name : 'UnknownError';
          this.writeLog({
            level: 'warn',
            requestId,
            method: req.method,
            path: req.originalUrl,
            statusCode: res.statusCode,
            durationMs: Date.now() - startedAt,
            handler,
            error: errorName,
          });
        },
      }),
    );
  }

  private writeLog(entry: Record<string, unknown>): void {
    this.logger.log(JSON.stringify(entry));
  }
}