/**
 * CORE - Sistema Portável e Reutilizável
 * 
 * Este é o core completo que pode ser copiado para qualquer projeto.
 * Inclui sistema de módulos, UI components, permissões e bootstrap.
 * 
 * @example
 * ```bash
 * # Copiar para novo projeto
 * cp -r src/core novo-projeto/src/core
 * ```
 */

// Module System
export * from './module-loader';

// Bootstrap
export * from './bootstrap';

// Users & Permissions - Export specific types to avoid conflicts
export type { UserRole, UserStatus, UserPermissions } from './users/types';
export { AccessLevelService, ModuleAccessService } from './users/services';

// UI Hooks
export * from './ui/hooks';

// Page System Hooks
export * from './page-system/hooks';

// UI Components
export * from './ui';

// Auth
export { useAuth, AuthProvider, LoginPage, AtivacaoParceiroPage } from './auth';

// Users - Export pages and components, hooks separately to avoid conflicts
export * from './users/pages';
export * from './users/components';
export { 
  useUserPermissions, 
  useAllUsers, 
  usePendingUsers,
  useIsAdmin,
  useIsSuperAdmin,
  useCanAccessModule,
  useUpdateUserPermissions
} from './users/hooks';

// Permissions
export * from './permissions';

// Infrastructure Modules
export * from './page-system';
export * from './kanban';
export * from './debug-control';

// Generic Systems
export * from './settings-system';
export * from './database-config';

