import { SetMetadata } from '@nestjs/common';

export const COMPANY_SCOPE_KEY = 'company_scope';
/**
 * Decorator to mark a controller or method for automated company ID injection.
 * When applied, the CompanyScopeInterceptor will automatically inject
 * hub_company_id into the request body from the authenticated user context.
 */
export const CompanyScope = () => SetMetadata(COMPANY_SCOPE_KEY, true);
