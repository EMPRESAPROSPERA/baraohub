/**
 * Common Module
 * 
 * Shared utilities, decorators, filters, and interceptors.
 */

export * from './supabase.module';
export * from './decorators/company-scope.decorator';
export * from './decorators/user-payload.decorator';
export * from './domain/tenant-aware.entity';
export * from './filters/http-exception.filter';
export * from './interceptors/company-scope.interceptor';
export * from './types/data-shape';
export * from './types/jwt-payload.type';
