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

// ═══════════════════════════════════════════════════════════
// SYSTEMS - Infraestrutura fundamental
// ═══════════════════════════════════════════════════════════

// Module System
export * from './systems/module-loader';

// Bootstrap
export * from './systems/bootstrap';

// Auth
export { useAuth, AuthProvider, LoginPage, AtivacaoParceiroPage } from './systems/auth';

// Routing
export * from './systems/routing';

// Permissions
export * from './systems/permissions';

// Database
export * from './systems/database-config';

// ═══════════════════════════════════════════════════════════
// MODULES - Funcionalidades core
// ═══════════════════════════════════════════════════════════

// Users & Access Management
// export type { UserRole, UserStatus, UserPermissions } from './modules/users/types';
// export { AccessLevelService, ModuleAccessService } from './modules/users/services';
// export * from './modules/users/pages';
// export * from './modules/users/components';
// export { 
//   useUserPermissions, 
//   useAllUsers, 
//   usePendingUsers,
//   useIsAdmin,
//   useIsSuperAdmin,
//   useCanAccessModule,
//   useUpdateUserPermissions
// } from './modules/users/hooks';

// Debug & Control
export * from './modules/debug-control';

// Settings System
export * from './modules/settings-system';

// Page System
export * from './modules/page-system';
export * from './modules/page-system/hooks';

// Automation
export * from './modules/automation';

// Kanban
export * from './modules/kanban';

// Company Management
// export * from './modules/company-management';

// Installation
// export * from './modules/installation';

// Documentation/Wiki
// export * from './modules/documentation';

// ═══════════════════════════════════════════════════════════
// LIBRARIES - Clientes e bibliotecas
// ═══════════════════════════════════════════════════════════

export * from './lib';

// ═══════════════════════════════════════════════════════════
// TYPES - Tipos compartilhados do core
// ═══════════════════════════════════════════════════════════

export * from './types';

// ═══════════════════════════════════════════════════════════
// CONSTANTS - Constantes compartilhadas do core
// ═══════════════════════════════════════════════════════════

export * from './constants';

// ═══════════════════════════════════════════════════════════
// HOOKS - Hooks compartilhados do core
// ═══════════════════════════════════════════════════════════

export * from './hooks';

// ═══════════════════════════════════════════════════════════
// CONTEXTS - Contextos compartilhados do core
// ═══════════════════════════════════════════════════════════

export * from './contexts';

// ═══════════════════════════════════════════════════════════
// UTILS - Utilitários compartilhados do core
// ═══════════════════════════════════════════════════════════

export * from './utils';

// ═══════════════════════════════════════════════════════════
// PAGES - Páginas compartilhadas do core
// ═══════════════════════════════════════════════════════════

export * from './pages';

// ═══════════════════════════════════════════════════════════
// UI - Componentes de interface
// ═══════════════════════════════════════════════════════════

export * from './ui';

