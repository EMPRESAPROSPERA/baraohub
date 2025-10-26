/**
 * Multi-tenant metadata for modules.
 *
 * The modules panel will use this registry to expose default scope options
 * (global, per company, per unit, hybrid) and help administrators decide how
 * data should be shared or isolated for each major capability.
 */

export type ModuleTenantScope = 'global' | 'per_company' | 'per_unit' | 'hybrid';

export const MODULE_TENANT_SCOPE_INFO: Record<
  ModuleTenantScope,
  { label: string; description: string }
> = {
  global: {
    label: 'Global',
    description:
      'Shared across every company and unit. Recommended for master data and platform level settings.',
  },
  per_company: {
    label: 'Per company',
    description:
      'Isolated per company (CNPJ). Data from one company is not visible to the other unless replicated manually.',
  },
  per_unit: {
    label: 'Per unit',
    description:
      'Isolated per business unit (for example, store vs sawmill). Use this when operations cannot share records.',
  },
  hybrid: {
    label: 'Hybrid',
    description:
      'Mix of shared and isolated domains. Requires additional rules to keep critical tables in sync.',
  },
};

export interface ModuleTenantDomain {
  name: string;
  scope: ModuleTenantScope;
  description?: string;
}

export interface ModuleTenantConfig {
  moduleId: string;
  moduleName: string;
  defaultScope: ModuleTenantScope;
  /**
   * Scopes supported by this module. Controls which options appear in the UI.
   */
  supportedScopes: ModuleTenantScope[];
  /**
   * Data domains inside the module. Useful for hybrid setups.
   */
  domains: ModuleTenantDomain[];
  /**
   * Whether the scope can be changed via the modules panel.
   */
  configurable: boolean;
  notes?: string;
}

export const MODULE_TENANT_REGISTRY: ModuleTenantConfig[] = [
  {
    moduleId: 'dashboard',
    moduleName: 'Dashboard',
    defaultScope: 'hybrid',
    supportedScopes: ['global', 'hybrid'],
    domains: [
      { name: 'executive_views', scope: 'global', description: 'Aggregated KPIs across every company.' },
      { name: 'operational_widgets', scope: 'per_company', description: 'Widgets filtered by the signed in context.' },
    ],
    configurable: false,
    notes:
      'Dashboards always need a consolidated viewpoint, but each user still sees KPIs filtered by their company or unit.',
  },
  {
    moduleId: 'comercial',
    moduleName: 'Comercial',
    defaultScope: 'per_unit',
    supportedScopes: ['per_company', 'per_unit', 'hybrid'],
    domains: [
      { name: 'crm_pipeline', scope: 'per_unit', description: 'Leads and opportunities for each operation.' },
      { name: 'shared_catalog', scope: 'global', description: 'Reusable catalog of products and services.' },
    ],
    configurable: true,
    notes:
      'Sales operations are usually isolated per unit. Catalogs and templates can be shared in a hybrid setup.',
  },
  {
    moduleId: 'marketing',
    moduleName: 'Marketing',
    defaultScope: 'global',
    supportedScopes: ['global', 'per_company'],
    domains: [
      { name: 'campaigns', scope: 'per_company', description: 'Budgets and goals split per company.' },
      { name: 'creative_library', scope: 'global', description: 'Assets that can be reused across operations.' },
    ],
    configurable: true,
    notes:
      'Campaign execution respects the budget of each company, while media assets normally remain shared.',
  },
  {
    moduleId: 'financeiro',
    moduleName: 'Financeiro',
    defaultScope: 'per_company',
    supportedScopes: ['per_company', 'hybrid'],
    domains: [
      { name: 'accounts_payable_receivable', scope: 'per_company' },
      { name: 'corporate_reports', scope: 'global', description: 'Company wide DRE and cash flow consolidation.' },
    ],
    configurable: true,
    notes:
      'Financial postings must stay isolated per entity, but corporate reports combine the numbers in read-only fashion.',
  },
  {
    moduleId: 'gestao',
    moduleName: 'Gestao',
    defaultScope: 'hybrid',
    supportedScopes: ['global', 'per_company', 'hybrid'],
    domains: [
      { name: 'strategic_indicators', scope: 'global' },
      { name: 'action_plans', scope: 'per_company' },
    ],
    configurable: true,
    notes:
      'Management needs a corporate view and also individual action plans per company.',
  },
  {
    moduleId: 'planejamento',
    moduleName: 'Planejamento',
    defaultScope: 'hybrid',
    supportedScopes: ['global', 'per_company', 'hybrid'],
    domains: [
      { name: 'budgets', scope: 'per_company' },
      { name: 'okrs', scope: 'global' },
    ],
    configurable: true,
    notes:
      'Enables alignment between company level budgets and global strategic goals (OKRs).',
  },
  {
    moduleId: 'configuracoes',
    moduleName: 'Configuracoes',
    defaultScope: 'global',
    supportedScopes: ['global'],
    domains: [
      { name: 'platform_settings', scope: 'global' },
      { name: 'user_management', scope: 'global' },
    ],
    configurable: false,
    notes: 'Infrastructure settings are always shared with every tenant.',
  },
  {
    moduleId: 'integracoes',
    moduleName: 'Integracoes',
    defaultScope: 'global',
    supportedScopes: ['global', 'per_company'],
    domains: [
      { name: 'connectors', scope: 'global' },
      { name: 'credentials_per_company', scope: 'per_company' },
    ],
    configurable: true,
    notes:
      'Some integrations reuse the same connector, while credentials or tokens may differ per company.',
  },
  {
    moduleId: 'indicacoes',
    moduleName: 'Indicacoes',
    defaultScope: 'per_company',
    supportedScopes: ['per_company', 'per_unit'],
    domains: [
      { name: 'referral_program', scope: 'per_company' },
    ],
    configurable: true,
  },
  {
    moduleId: 'parceiros',
    moduleName: 'Parceiros',
    defaultScope: 'per_company',
    supportedScopes: ['per_company', 'per_unit'],
    domains: [
      { name: 'partners_registry', scope: 'per_company' },
      { name: 'commissions', scope: 'per_company' },
    ],
    configurable: true,
  },
  {
    moduleId: 'pos-venda',
    moduleName: 'Pos-Venda',
    defaultScope: 'per_unit',
    supportedScopes: ['per_company', 'per_unit'],
    domains: [
      { name: 'support_cases', scope: 'per_unit' },
      { name: 'satisfaction_surveys', scope: 'per_company' },
    ],
    configurable: true,
    notes: 'Support cases follow the local operation, while surveys can be reported per company.',
  },
  {
    moduleId: 'sistema',
    moduleName: 'Sistema',
    defaultScope: 'global',
    supportedScopes: ['global'],
    domains: [
      { name: 'infrastructure', scope: 'global' },
    ],
    configurable: false,
  },
];

export function getModuleTenantConfig(moduleId: string): ModuleTenantConfig | undefined {
  return MODULE_TENANT_REGISTRY.find((config) => config.moduleId === moduleId);
}

