/**
 * Interceptor de Cache-Control — Adiciona headers HTTP de cache em respostas GET
 *
 * Estática: endpoints tipicamente lentos de buscar mas que mudam pouco
 *   ex: catalog, materials, companies → 5 minutos de cache no browser
 *
 * Dinâmica: endpoints que mudam com frequência
 *   ex: stock movements, finance, crm → no-cache (sempre busca frescos)
 *
 * Isso permite que o browser faça cache eficiente de assets repetidos.
 */
import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import type { Request, Response } from 'express';

const STATIC_PATHS_REGEX = /\/(catalog|materials|units|dimension-schemas|categories|companies|health)/;
const NO_CACHE_PATHS_REGEX = /\/(movements|transactions|stats|contacts|leads|auth|users)/;

@Injectable()
export class CacheControlInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();
    const res = context.switchToHttp().getResponse<Response>();

    return next.handle().pipe(
      tap(() => {
        // Apenas em GETs bem-sucedidos (2xx)
        if (req.method !== 'GET' || res.statusCode >= 300) return;

        const url = req.url;

        if (NO_CACHE_PATHS_REGEX.test(url)) {
          // Dados dinâmicos — não cachear
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          res.setHeader('Pragma', 'no-cache');
        } else if (STATIC_PATHS_REGEX.test(url)) {
          // Dados semi-estáticos — cachear por 5 minutos
          res.setHeader('Cache-Control', 'private, max-age=300, stale-while-revalidate=60');
        } else {
          // Default: verificar sempre mas usar cache se não mudou
          res.setHeader('Cache-Control', 'private, no-cache');
        }
      }),
    );
  }
}
