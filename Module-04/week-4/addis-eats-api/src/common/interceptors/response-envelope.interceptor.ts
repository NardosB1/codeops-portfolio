import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Request } from 'express';
import { map, Observable } from 'rxjs';
import { REQUEST_ID_HEADER } from '../middleware/request-id.middleware';

export interface ApiEnvelope<T> {
  success: true;
  requestId: string;
  data: T;
  timestamp: string;
}

@Injectable()
export class ResponseEnvelopeInterceptor<T>
  implements NestInterceptor<T, ApiEnvelope<T>>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ApiEnvelope<T>> {
    const req = context.switchToHttp().getRequest<Request>();
    const requestId = String(req.headers[REQUEST_ID_HEADER] ?? 'unknown');

    return next.handle().pipe(
      map((data) => ({
        success: true as const,
        requestId,
        data,
        timestamp: new Date().toISOString(),
      })),
    );
  }
}