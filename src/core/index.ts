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

// Users & Permissions
export * from './users/types';
export * from './users/services';

// UI Hooks
export * from './ui/hooks';

// Page System Hooks
export * from './page-system/hooks';

// UI Components
export * from './ui';

// Auth & Users
export * from './auth';
export * from './users';

// Permissions
export * from './permissions';

// Infrastructure Modules
export * from './page-system';
export * from './kanban';
export * from './debug-control';

// Generic Systems
export * from './settings-system';
export * from './database-config';

