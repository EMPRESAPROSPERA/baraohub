/**
 * Core Hooks
 * 
 * Hooks compartilhados do sistema core que podem ser usados por qualquer módulo.
 * Estes hooks fornecem funcionalidades básicas de autenticação, empresas e escopos.
 */

export * from './useCompanyScope';
export * from './useCurrentCompany';
export * from './useUserCompany';
export * from './useScopes';
// useScopeOptions já exportado por useScopes
export * from './useMobile';
export * from './useDebounce';
export * from './useOptimizedFilter';
export * from './useMultiTenantQuery';
export * from './useSidebarPreference';
export * from './useMediaDecrypt';
export * from './useMediaFallback';

