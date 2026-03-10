import {
  BadRequestException,
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { COMPANY_SCOPE_KEY } from '@/common/decorators/company-scope.decorator';

@Injectable()
export class CompanyScopeInterceptor implements NestInterceptor {
  constructor(private reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const isCompanyScoped = this.reflector.getAllAndOverride<boolean>(
      COMPANY_SCOPE_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!isCompanyScoped) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    // Get company_id from user metadata (injected by SupabaseStrategy)
    const companyId = user?.user_metadata?.company_id;

    if (!companyId && user?.role !== 'service_role') {
      throw new UnauthorizedException('Company ID is required in user context');
    }

    // Security: Prevent client from providing their own hub_company_id if not service_role
    if (
      request.body?.hub_company_id &&
      request.body.hub_company_id !== companyId &&
      user?.role !== 'service_role'
    ) {
      throw new BadRequestException('Cannot override hub_company_id');
    }

    // Security: Prevent client from providing legacy company_id
    if (
      request.body?.company_id &&
      request.body.company_id !== companyId &&
      user?.role !== 'service_role'
    ) {
      throw new BadRequestException('Cannot override legacy company_id');
    }

    // Automatic injection
    if (request.body && typeof request.body === 'object' && companyId) {
      request.body.hub_company_id = companyId;
      request.body.company_id = companyId; // Support legacy fields during transition
    }

    return next.handle();
  }
}
