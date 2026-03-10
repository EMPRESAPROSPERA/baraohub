/**
 * Module Page Patterns
 *
 * Standard, reusable patterns for all module pages across Barão Hub
 * Ensures visual and functional consistency across comercial, operacional, financeiro, gestao, and plataforma modules
 *
 * Components:
 * - ModulePageLayout: Standard layout wrapper with sidebar, header, tabs, toolbar, content
 *
 * Hooks:
 * - useModulePageState: Manage active section, view mode, sidebar collapse, modals
 * - useModuleFilters: Manage search, filters, pagination with debounced search
 *
 * Usage Example:
 *
 * import { ModulePageLayout, useModulePageState, useModuleFilters } from '@/core/ui/patterns';
 *
 * export function FinanceiroPage() {
 *   const pageState = useModulePageState('dashboard');
 *   const filters = useModuleFilters(50);
 *
 *   return (
 *     <ModulePageLayout
 *       title="Gestão Financeira"
 *       subtitle="Madeireira"
 *       icon={<DollarSign />}
 *       sections={[
 *         { id: 'dashboard', label: 'Dashboard', icon: <BarChart /> },
 *         { id: 'contas', label: 'Contas', icon: <FileText /> },
 *       ]}
 *       activeSection={pageState.activeSection}
 *       onSectionChange={pageState.setActiveSection}
 *       sidebar={<CustomSidebar />}
 *       toolbar={<SearchAndFilters filters={filters} />}
 *     >
 *       {/* Content based on activeSection */}
 *     </ModulePageLayout>
 *   );
 * }
 */

export { ModulePageLayout } from './ModulePageLayout';
export type { ModulePageLayoutProps, ModuleSection } from './ModulePageLayout';

export { useModulePageState } from './useModulePageState';
export type { ModulePageState } from './useModulePageState';

export { useModuleFilters } from './useModuleFilters';
export type { ModuleFiltersState } from './useModuleFilters';
