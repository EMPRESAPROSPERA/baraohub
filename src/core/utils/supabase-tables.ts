/**
 * ============================================================================
 * Mapeamento de Nomes de Tabelas - Arquitetura Modular (PADRÃO OURO)
 * ============================================================================
 * 
 * Este arquivo centraliza os nomes das tabelas modulares do sistema.
 * 
 * ARQUITETURA "GOLD STANDARD":
 * 1. TABLES: Apontam para VIEWS (`vw_*`) com `security_invoker=true`.
 *    - Uso: CRUD Geral (Leitura/Escrita segura).
 * 
 * 2. REALTIME_TABLES: Apontam para TABELAS FÍSICAS.
 *    - Uso: Apenas para `supabase.channel()` e subscriptions.
 * 
 * Data: 2026-01-24
 * ============================================================================
 */

export const TABLES = {
  // ============================================================================
  // CORE & SISTEMA (Views)
  // ============================================================================
  CORE_SETTINGS: 'vw_core_settings',
  CORE_UNITS: 'vw_core_units',
  CORE_PROFILES: 'vw_core_profiles',
  ACCESS_LEVELS: 'vw_core_access_levels',
  CORE_AUDIT_LOGS: 'vw_core_audit_logs', // Manter direto por enquanto (logs)
  CORE_MODULES: 'vw_core_modules',
  CORE_MODULE_PERMISSIONS: 'vw_core_module_permissions',
  CORE_USER_ROLES: 'vw_core_user_roles',
  CORE_USER_COMPANIES: 'vw_core_user_companies',
  CORE_PROFILE_HISTORY: 'vw_user_profile_history',
  CORE_COMPANIES: 'vw_core_companies',
  CORE_N8N_INTEGRATIONS: 'vw_core_company_n8n_integrations',
  CORE_MODULE_TENANT_CONFIGS: 'vw_core_module_tenant_configs',
  MARKETING_ADS_INTEGRATIONS: 'marketing_ads_integrations',
  NOTIFICATIONS: 'vw_core_notifications',

  // ============================================================================
  // COMERCIAL & CRM (Views)
  // ============================================================================
  CRM_CUSTOMERS: 'vw_mod_crm_customers',
  CRM_LEADS: 'vw_mod_crm_leads',
  CRM_IMPORTED_LEADS: 'vw_mod_crm_imported_leads',
  CRM_TAGS: 'vw_mod_crm_tags',
  CRM_FUNNELS: 'vw_mod_crm_funnels',
  CRM_FUNNEL_STAGES: 'vw_mod_crm_funnel_stages',
  CRM_PROPOSALS: 'vw_mod_crm_proposals',
  CRM_QUOTE_ITEMS: 'vw_mod_crm_quote_items',
  CRM_DEALS: 'vw_mod_comercial_crm_deals',
  CRM_TASKS: 'vw_mod_comercial_crm_tasks',
  CRM_PRIORITIES: 'vw_mod_crm_priorities',
  CRM_LEAD_SOURCES: 'vw_mod_crm_lead_sources',
  CRM_CONTACT_ATTRIBUTES: 'mod_crm.contact_attributes',
  
  // Aliases Legados (Manter para compatibilidade durante refatoração)
  CLIENTES: 'vw_mod_crm_customers',
  LEADS: 'vw_mod_crm_leads',
  IMPORTED_LEADS: 'vw_mod_crm_imported_leads',
  TAGS: 'vw_mod_crm_tags',
  FUNNEL_STAGES: 'vw_mod_crm_funnel_stages',
  PROPOSALS: 'vw_mod_crm_proposals',
  PROPOSALS_TABLE: 'vw_mod_crm_proposals', // ✅ Smart Updatable View (Routes to mod_comercial or mod_crm)
  PROPOSAL_ITEMS: 'vw_mod_crm_quote_items',
  PROPOSAL_ITEMS_TABLE: 'vw_mod_crm_quote_items', // ✅ Smart Updatable View
  DEALS: 'vw_mod_comercial_crm_deals',
  PDF_TEMPLATES: 'vw_mod_comercial_pdf_templates',
  
  // Finance integration
  FINANCE_SALES: 'vw_mod_finance_sales',
  SALES: 'vw_mod_finance_sales', // Alias

  // ============================================================================
  // PRODUÇÃO (Views)
  // ============================================================================
  PRODUCTION_ORDERS: 'vw_mod_production_orders',
  PRODUCTION_ORDER_ITEMS: 'vw_mod_production_order_items',
  PRODUCTION_PAUSE_REASONS: 'vw_mod_production_pause_reasons',
  PRODUCTION_QUALITY_CONTROL: 'vw_mod_production_quality_control',
  PRODUCTION_ORDER_HISTORY: 'vw_mod_production_order_history',
  PRODUCTION_STEP_TEMPLATES: 'vw_mod_production_step_templates',
  PRODUCTION_ORDER_STEPS: 'vw_mod_production_order_steps',
  
  // Master Data
  PRODUCTION_WORK_CENTERS: 'mod_production_work_centers',
  PRODUCTION_MODELS: 'mod_production_models',

  // ============================================================================
  // LOGÍSTICA (Views)
  // ============================================================================
  LOGISTICS_VEHICLES: 'vw_mod_logistics_vehicles',
  LOGISTICS_DRIVERS: 'mod_logistics_drivers',
  LOGISTICS_DELIVERIES: 'vw_mod_logistics_deliveries',
  
  // Aliases
  VEHICLES: 'mod_logistics_vehicles',
  DRIVERS: 'mod_logistics_drivers',
  DELIVERIES: 'vw_mod_logistics_deliveries',

  // ============================================================================
  // RECURSOS HUMANOS (RH) (Views)
  // ============================================================================
  RH_EMPLOYEES: 'vw_mod_rh_funcionarios',
  RH_TIME_TRACKING: 'vw_mod_rh_controle_ponto',
  RH_CANDIDATES: 'vw_mod_rh_candidatos',
  RH_INTERVIEWS: 'vw_mod_rh_entrevistas',
  RH_EMPLOYEE_HISTORY: 'vw_mod_rh_historico_funcionario',
  RH_FACES: 'vw_mod_rh_rostos',
  RH_PUNCHES: 'vw_mod_rh_batidas_ponto',
  RH_DAILY_TIME: 'vw_mod_rh_ponto_diario',
  RH_WORK_SCHEDULES: 'vw_mod_rh_jornadas',
  RH_PAYSLIPS: 'vw_mod_rh_holerites',
  RH_PAYSLIP_EVENTS: 'vw_mod_rh_holerite_eventos',
  
  // ============================================================================
  // FINANCEIRO (Views)
  // ============================================================================
  FINANCIAL_TRANSACTIONS: 'vw_mod_finance_transactions',
  ACCOUNTS_PAYABLE: 'mod_finance_accounts_payable',
  PAYMENT_CONDITIONS: 'payment_conditions',
  FINANCE_MONTHLY_TARGETS: 'vw_mod_finance_monthly_targets',
  BANK_ACCOUNTS: 'vw_mod_finance_bank_accounts',
  QUOTES: 'vw_mod_crm_quotes',
  FINANCE_ACCOUNT_TYPES: 'vw_mod_finance_account_types',
  FINANCE_TRANSACTION_STATUSES: 'vw_mod_finance_transaction_statuses',
  
  // ============================================================================
  // AUTOMATION & ATTENDANCE (Views)
  // ============================================================================
  ATTENDANCE_MESSAGES: 'vw_mod_attendance_messages',
  ATTENDANCE_N8N_SETUPS: 'vw_n8n_setups',
  N8N_WEBHOOK_PAYLOAD_CONFIGS: 'vw_core_n8n_webhook_payload_configs',
  N8N_VARIABLES: 'core_n8n_variables',
  
  // Legacy / Direct Tables (To be migrated eventually)
  ATTENDANCE_INSTANCES_INTERNAL: 'instances',
  ATTENDANCE_CONTACTS_INTERNAL: 'contacts',
  WHATSAPP_SELLER_METRICS: 'whatsapp_seller_metrics',
  
  // Gold Standard - WhatsApp & Attendance
  WHATSAPP_INSTANCES: 'vw_mod_attendance_whatsapp_instances',
  WHATSAPP_CONTACTS: 'vw_mod_attendance_whatsapp_contacts',
  ATTENDANCE_CONTACTS: 'vw_mod_attendance_whatsapp_contacts',
  CHAT_CONVERSATIONS: 'vw_mod_attendance_conversations',
  CHAT_MESSAGES: 'vw_mod_attendance_messages',
  CONVERSATION_LOGS: 'vw_mod_attendance_conversation_logs',
  
  // WhatsApp & Attendance - Missing Aliases
  ATTENDANCE_INSTANCES: 'vw_mod_attendance_whatsapp_instances',
  ATTENDANCE_CONTACTS_HISTORY: 'vw_mod_comercial_atendimento_whatsapp_contacts_history',
  SCOPE_SETS: 'vw_core_hub_scope_sets',
  VW_WHATSAPP_INCOMPLETE_SETUPS: 'vw_mod_comercial_atendimento_whatsapp_n8n_setup',
  
  // ============================================================================
  // MARKETING (Views)
  // ============================================================================
  CAMPAIGNS: 'vw_mod_marketing_campaigns',
  MARKETING_CHANNELS: 'vw_mod_marketing_channels',
  
  // ============================================================================
  // COMPRAS & SUPRIMENTOS (Views)
  // ============================================================================
  SUPPLIERS: 'vw_mod_supply_fornecedores',
  SUPPLY_PURCHASE_ORDERS: 'vw_mod_supply_pedidos_compra',
  SUPPLY_PURCHASE_ORDER_ITEMS: 'vw_mod_supply_pedidos_compra_itens',
  PURCHASE_ORDERS: 'vw_mod_supply_pedidos_compra',

  // ============================================================================
  // ESTOQUE & MADEIRA (Views)
  // ============================================================================
  STOCK_MOVEMENTS: 'vw_mod_stock_movements',
  CATALOG_FISCAL: 'vw_mod_stock_catalog_fiscal_data',
  // Acessar via supabase.schema('mod_stock').from('catalog_items') — PostgREST não aceita 'schema.table' em .from()
  // Aponta para a view pública (mod_stock.catalog_items não é exposta via PostgREST).
  // UPDATEs em colunas simples (ex.: is_active) funcionam via security_invoker.
  // Para DELETE físico, usar a RPC `delete_catalog_item`.
  CATALOG_ITEMS_PHYSICAL: 'vw_mod_stock_catalog_items',
  CATALOG_ITEMS_WRITABLE: 'vw_mod_stock_catalog_items', // Updated to point to standard view (now writable via triggers)
  DOF_LOTES: 'vw_mod_stock_dof_lotes',
  DOF_CARGAS_ERP: 'vw_mod_stock_dof_items', // New standard view
  DOF_FILES: 'vw_mod_stock_dof_files',
  STANDARD_LENGTHS: 'vw_mod_stock_dimension_balances',
  SPECIES_CATALOG: 'vw_mod_stock_species_catalog',
  BALANCES_BY_LENGTH: 'vw_mod_stock_dimension_balances', // Alias for balances
  STOCK_MATERIALS: 'vw_mod_stock_materials', // Now pointing to public view
  STOCK_TAGS: 'vw_mod_stock_tags', // Now pointing to public view
  CATALOG_DIMENSION_SCHEMAS: 'vw_mod_stock_catalog_dimension_schemas',
  CATALOG_DIMENSION_STANDARDS: 'vw_mod_stock_catalog_dimension_standards',
  CATALOG_DIMENSION_SHAPES: 'vw_mod_stock_catalog_dimension_shapes',
  CATALOG_DIMENSION_SCHEMA_ALLOWED_UNITS: 'vw_mod_stock_catalog_dimension_schema_allowed_units',
  
  // ============================================================================
  // GESTÃO ESTRATÉGICA (Views/Tables)
  // ============================================================================
  MEETINGS: 'mod_gestao_reunioes',
  MEETING_MINUTES: 'mod_gestao_atas_reuniao',
  ACTION_PLANS: 'mod_gestao_planos_acao',
  
  // Attendance (Internal)
  SELLER_ASSIGNMENTS_TABLE: 'vw_mod_comercial_atendimento_whatsapp_seller_assignments', // Public view found in DB scan
  
  // ============================================================================
  // DEPRECATED KEYS (Compatibility Layer)
  // ============================================================================
  /** @deprecated Use CORE_SETTINGS */
  SETTINGS: 'vw_core_module_tenant_configs',
  /** @deprecated Use CORE_UNITS */
  UNITS: 'vw_core_units',
  /** @deprecated Use CORE_PROFILES */
  PROFILES: 'vw_core_profiles',
  /** @deprecated Use CORE_USER_ROLES */
  USER_ROLES: 'vw_core_user_roles',
  /** @deprecated Use CORE_PROFILE_HISTORY */
  PROFILE_HISTORY: 'vw_user_profile_history',
  /** @deprecated Use CORE_MODULES */
  SYSTEM_MODULES: 'core_modules',
  /** @deprecated Use CORE_MODULE_PERMISSIONS */
  SYSTEM_PERMISSIONS: 'core_module_permissions',
  
  // Views Legadas (Manter)
  CLIENTES_VIEW: 'vw_mod_crm_customers',
  QUOTES_VIEW: 'vw_mod_crm_proposals',
  CAMPAIGNS_VIEW: 'vw_mod_marketing_campaigns',
  PAYMENT_METHODS: 'vw_mod_finance_payment_methods',
  
  // Tabelas Legadas (Avoid using)
  COMPANIES: 'vw_core_companies',
  HUB_COMPANIES: 'vw_core_hub_companies',

  // ============================================================================
  // LEGACY ALIASES (Required by Restored Components)
  // ============================================================================
  MADEIRAS: 'vw_mod_stock_wood_types',
  CATALOG_ITEMS: 'vw_mod_stock_catalog_items',
  STOCK_BALANCES: 'vw_mod_stock_balances',
  CATEGORIES: 'vw_mod_stock_categories',
  CATEGORY_ALLOWED_MATERIALS: 'vw_mod_stock_category_allowed_materials', // Standard View
  CATEGORY_ALLOWED_UNITS: 'vw_mod_stock_category_allowed_units', // Standard View
  WOOD_TYPES: 'vw_mod_stock_wood_types',
  ORCAMENTOS_PROPOSTAS: 'vw_mod_crm_proposals',
  ORCAMENTOS_ITENS: 'vw_mod_crm_quote_items',
  WOOD_GRADES: 'vw_mod_stock_grades', // Fixed via migration create_vw_mod_stock_grades
  
  // Missing Aliases (Fixing Undefined Errors)
  ORCAMENTOS_CONDICOES_PAGAMENTO: 'payment_conditions',
  
  // N8N & Automation
  WHATSAPP_N8N_SETUP: 'vw_mod_attendance_n8n_setup', // Standardized view name
  CHAT_MESSAGES_VIEW: 'vw_mod_attendance_messages',
  
  // Production & Finance (Standardized Views)
  PAYMENT_TERMS: 'vw_mod_finance_payment_terms',
  PRICE_LISTS: 'vw_mod_finance_price_lists',
  PRICE_LIST_ITEMS: 'vw_mod_finance_price_list_items',
  COST_PROFILES: 'vw_mod_finance_cost_profiles',
} as const;

/**
 * ============================================================================
 * TABELAS FÍSICAS PARA REALTIME (Padrão Ouro)
 * ============================================================================
 * Use estas constantes APENAS para `supabase.channel()` e subscriptions.
 * O Realtime do Supabase (WAL) escuta tabelas físicas, não views.
 */
export const REALTIME_TABLES = {
  // Chat & Messaging (Critical Realtime)
  CHAT_MESSAGES: 'mod_attendance_messages',
  CHAT_CONVERSATIONS: 'mod_comercial_atendimento_chat_conversations',
  
  // CRM Updates
  CRM_LEADS: 'mod_crm_leads',
  CRM_DEALS: 'mod_comercial_crm_deals',
  
  // Core Updates
  CORE_PROFILES: 'core_profiles',
  CORE_SETTINGS: 'core_settings',
  
  // Production
  PRODUCTION_ORDERS: 'mod_production_orders',
  
  // WhatsApp / Attendance
  WHATSAPP_INSTANCES: 'instances', // Physical table is mod_attendance.instances (re-mapping later)
  WHATSAPP_CONTACTS: 'contacts',
  
  // Stock
  STOCK_MATERIALS: 'materials',
  STOCK_TAGS: 'tags',
} as const;

export type TableName = typeof TABLES[keyof typeof TABLES];

