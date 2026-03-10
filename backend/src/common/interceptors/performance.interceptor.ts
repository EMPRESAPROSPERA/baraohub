/**
 * Interceptor de Performance — Mede e loga tempo de resposta de cada request
 *
 * Registra automaticamente:
 * - Tempo de resposta em ms
 * - Rota e método HTTP
 * - Status code de resposta
 * - Alertas para requests lentos (> 1000ms)
 */
import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import type { Request, Response } from 'express';

@Injectable()
export class PerformanceInterceptor implements NestInterceptor {
  private readonly logger = new Logger('Performance');
  private readonly SLOW_THRESHOLD_MS = 1000; // Requests > 1s são "lentos"
  private readonly VERY_SLOW_THRESHOLD_MS = 3000; // > 3s são "críticos"

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();
    const res = context.switchToHttp().getResponse<Response>();
    const { method, url } = req;
    const start = Date.now();

    return next.handle().pipe(
      tap(() => {
        const elapsed = Date.now() - start;
        const statusCode = res.statusCode;

        if (elapsed >= this.VERY_SLOW_THRESHOLD_MS) {
          this.logger.error(
            `🔴 CRÍTICO ${method} ${url} → ${statusCode} | ${elapsed}ms`,
          );
        } else if (elapsed >= this.SLOW_THRESHOLD_MS) {
          this.logger.warn(
            `🟡 LENTO ${method} ${url} → ${statusCode} | ${elapsed}ms`,
          );
        } else {
          this.logger.debug(
            `✅ ${method} ${url} → ${statusCode} | ${elapsed}ms`,
          );
        }
      }),
    );
  }
}
