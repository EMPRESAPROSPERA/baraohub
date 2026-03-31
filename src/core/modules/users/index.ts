// @ts-nocheck
/**
 * Core Users Module
 * 
 * Provides user management and permissions functionality
 */

export * from './pages';
export * from './components';
export * from './services';
export * from './adapters';

// Export hooks individually to avoid conflicts
export { 
  useUserPermissions, 
  useAllUsers, 
  usePendingUsers,
  useIsAdmin,
  useIsSuperAdmin,
  useCanAccessModule,
  useUpdateUserPermissions,
  type UserPermissionsData 
} from './hooks/useUserPermissions';

export {
  useUserRole,
  useHasRole,
  useHasAnyRole,
  type UserRole
} from './hooks/useUserRole';

export { useUserHistory } from './hooks/useUserHistory';
export { useApiKeys } from './hooks/useApiKeys';

// Export types from types directory
export type { UserPermissions, UserStatus } from './types';

