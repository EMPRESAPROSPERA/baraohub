/**
 * ============================================================================
 * Mapeamento de Nomes de Tabelas - Arquitetura Modular
 * ============================================================================
 * 
 * Este arquivo centraliza os nomes das tabelas modulares do sistema.
 * 
 * MOTIVO: Facilitarmigrção gradual do código antigo para nova arquitetura.
 * 
 * USO:
 * ```typescript
 * import { TABLES } from "@/core/utils/supabase-tables";
 * 
 * // ✅ Correto (usa tabela modular)
 * const { data } = await supabase.from(TABLES.CLIENTES).select('*');
 * 
 * // ⚠️  Deprecated (usa view de compatibilidade)
 * const { data } = await supabase.from('customers').select('*');
 * ```
 * 
 * ESTRUTURA:
 * - mod_comercial_* → Módulo Comercial
 * - mod_financeiro_* → Módulo Financeiro
 * - mod_producao_* → Módulo Produção
 * - mod_logistica_* → Módulo Logística
 * 
 * Data: 2025-10-30
 * ============================================================================
 */

export const TABLES = {
  // ============================================================================
  // CORE & SISTEMA
  // ============================================================================
  SETTINGS: 'core_settings',
  UNITS: 'core_units',
  PROFILES: 'core_profiles',
  AUDIT_LOGS: 'core_audit_logs',
  SYSTEM_MODULES: 'core_modules',
  SYSTEM_PERMISSIONS: 'core_module_permissions',

  // ============================================================================
  // COMERCIAL & CRM
  // ============================================================================
  CLIENTES: 'mod_crm_customers',
  LEADS: 'mod_crm_leads',
  PROPOSALS: 'mod_crm_proposals',
  ORCAMENTOS_PROPOSTAS: 'mod_crm_proposals', // Alias para compatibilidade com WoodQuotationModule
  PROPOSAL_ITEMS: 'mod_crm_quote_items',
  SALES: 'mod_finance_sales',
  DEALS: 'mod_comercial_crm_deals',
  COMPANIES: 'core_companies',

  // ============================================================================
  // PRODUÇÃO
  // ============================================================================
  PRODUCTION_ORDER_ITEMS: 'mod_production_order_items',
  WORK_CENTERS: 'mod_production_work_centers',
  PRODUCTION_MODELS: 'mod_production_models',

  // ============================================================================
  // LOGÍSTICA
  // ============================================================================
  VEHICLES: 'mod_logistics_vehicles',
  DRIVERS: 'mod_logistics_drivers',
  DELIVERIES: 'mod_logistics_deliveries',

  // ============================================================================
  // ============================================================================
  // ESTOQUE (MOD_STOCK)
  // ============================================================================
  // Legacy / Deprecated
  // PRODUCTS: 'mod_estoque_produto', // DELETED
  
  // New Architecture
  CATALOG_ITEMS: 'catalog_items',
  CATALOG_FISCAL: 'catalog_fiscal_data',
  STOCK_BALANCES: 'stock_balances',
  STOCK_MOVEMENTS: 'stock_movements',
  CATEGORIES: 'categories',
  
  // To verify/Refactor:
  MADEIRAS: 'wood_types',
  WOOD_TYPES: 'wood_types',
  SPECIES_CATALOG: 'species_catalog',
  COMPRIMENTOS: 'standard_lengths',
  STANDARD_LENGTHS: 'standard_lengths',

  // ============================================================================
  // FINANCEIRO
  // ============================================================================
  FINANCIAL_TRANSACTIONS: 'transactions',
  ACCOUNTS_PAYABLE: 'mod_finance_accounts_payable',
  PAYMENT_CONDITIONS: 'payment_conditions',
  ORCAMENTOS_CONDICOES_PAGAMENTO: 'payment_conditions',
  FINANCEIRO_LANCAMENTOS_CAIXA: 'transactions',

  // ============================================================================
  // MÓDULO ATENDIMENTO (WhatsApp)
  // ============================================================================
  ATTENDANCE_CONTACTS: 'mod_comercial_contacts',
  ATTENDANCE_MESSAGES: 'mod_attendance_messages',
  
  // ============================================================================
  // DOF / IBAMA
  // ============================================================================
  DOF_LOTES: 'dof_lotes',
  DOF_CARGAS: 'dof_cargas',
  DOF_FILES: 'dof_files',
  DOF_SAIDAS: 'dof_saidas',
  CHAT_CONVERSATIONS: 'mod_comercial_atendimento_chat_conversations',
  PDF_TEMPLATES: 'mod_comercial_pdf_templates',

  // ============================================================================
  // RECURSOS HUMANOS (RH)
  // ============================================================================
  RH_EMPLOYEES: 'mod_rh_funcionarios',
  RH_CANDIDATES: 'mod_rh_candidatos',
  RH_INTERVIEWS: 'mod_rh_entrevistas',
  RH_TIME_TRACKING: 'mod_rh_controle_ponto',
  RH_EMPLOYEE_HISTORY: 'mod_rh_historico_funcionario',

  // ============================================================================
  // PRODUÇÃO (PRODUCTION)
  // ============================================================================
  PRODUCTION_ORDERS: 'mod_production_orders',
  PRODUCTION_ORDER_STEPS: 'mod_production_order_steps',
  PRODUCTION_STEP_TEMPLATES: 'mod_production_step_templates',
  PRODUCTION_PAUSES: 'mod_production_pauses',
  PRODUCTION_PAUSE_REASONS: 'mod_production_pause_reasons',
  PRODUCTION_QUALITY_CONTROL: 'mod_production_quality_control',
  PRODUCTION_ORDER_HISTORY: 'mod_production_order_history',
} as const;

/**
 * Type helper para nomes de tabelas
 */
export type TableName = typeof TABLES[keyof typeof TABLES];

/**
 * Verifica se uma tabela é deprecated
 */
export function isDeprecatedTable(tableName: string): boolean {
  const deprecatedTables = [
    'customers',
    'leads',
    'sales',
    'orders',
    'order_items',
    'settings',
    'units',
    'profiles',
    'vehicles',
    'payment_terms',
    'cash_entries',
    'modules',
    'module_permissions',
    'models',
  ];
  
  return deprecatedTables.includes(tableName);
}

/**
 * Retorna nome da tabela modular correspondente
 */
export function getModularTableName(deprecatedName: string): string | null {
  const mapping: Record<string, string> = {
    'customers': TABLES.CLIENTES,
    'leads': TABLES.LEADS,
    'sales': TABLES.SALES,
    'orders': TABLES.PRODUCTION_ORDERS, // Prioridade para Produção
    'order_items': TABLES.PRODUCTION_ORDER_ITEMS,
    'settings': TABLES.SETTINGS,
    'units': TABLES.UNITS,
    'profiles': TABLES.PROFILES,
    'vehicles': TABLES.VEHICLES,
    'payment_conditions': TABLES.PAYMENT_CONDITIONS,
    'transactions': TABLES.FINANCIAL_TRANSACTIONS,
    'mod_financeiro_vendas': TABLES.SALES,
    'mod_comercial_orcamentos_condicoes_pagamento': TABLES.PAYMENT_CONDITIONS,
    'modules': TABLES.SYSTEM_MODULES,
    'module_permissions': TABLES.SYSTEM_PERMISSIONS,
    'models': TABLES.PRODUCTION_MODELS
  };
  
  return mapping[deprecatedName] || null;
}


