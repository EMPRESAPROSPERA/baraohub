/**
 * Core Types
 * 
 * Tipos compartilhados do sistema core
 */

// Exports principais (shared é o mais completo)
export * from './shared';
// global tem duplicatas de ApiResponse/BaseFilters, não exportar tudo
// export * from './global';
export * from './test-globals';

// Re-export explícito de UserPermissions sem conflito
export type { UserPermissions } from '@/core/modules/users/types';



