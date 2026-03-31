// @ts-nocheck
/**
 * 📋 Sistema de Nomenclatura de Tabelas com Prefixos
 * 
 * Gera nomes de tabelas padronizados para módulos seguindo a convenção:
 * mod_[área]_[módulo]_[entidade]
 * 
 * Hierarquia de Prefixos:
 * - core_*               → Tabelas fundamentais (profiles, settings, access_control)
 * - core_hub_*           → Multi-tenancy (companies, groups, units, scopes)
 * - mod_[área]_[módulo]  → Módulos de negócio
 * 
 * Exemplos de Módulos:
 * - mod_comercial_crm_funnels
 * - mod_comercial_crm_deals
 * - mod_comercial_atendimento_conversations
 * - mod_financeiro_core_cash_entries
 * - mod_rh_selecao_candidates
 * - mod_marketing_ads_campaigns
 * 
 * @module TableNaming
 */

// ══════════════════════════════════════════════════════════════════════════════
// TIPOS
// ══════════════════════════════════════════════════════════════════════════════

/**
 * Áreas principais do sistema
 */
export type Area = 
  | 'comercial'
  | 'financeiro'
  | 'producao'
  | 'rh'
  | 'marketing'
  | 'estoque'
  | 'logistica'
  | 'compras'
  | 'gestao'
  | 'sistema'
  | 'dashboard'
  | 'integracoes'
  | 'planejamento'
  | 'parceiros'
  | 'indicacoes'
  | 'pos_venda';

/**
 * Configuração de um módulo para nomenclatura
 */
export interface ModuleNamingConfig {
  /** Área do módulo (ex: 'comercial', 'financeiro') */
  area: Area;
  /** Nome do módulo (ex: 'crm', 'atendimento', 'ads') */
  module: string;
  /** Incluir prefixo 'mod_' (default: true) */
  useModPrefix?: boolean;
}

/**
 * Resultado da geração de nome
 */
export interface TableNameResult {
  /** Nome completo com prefixo (ex: 'mod_comercial_crm_funnels') */
  full: string;
  /** Área (ex: 'comercial') */
  area: Area;
  /** Módulo (ex: 'crm') */
  module: string;
  /** Entidade (ex: 'funnels') */
  entity: string;
  /** Prefixo combinado (ex: 'mod_comercial_crm') */
  prefix: string;
  /** Tem prefixo 'mod_' */
  hasModPrefix: boolean;
}

// ══════════════════════════════════════════════════════════════════════════════
// FUNÇÕES PRINCIPAIS
// ══════════════════════════════════════════════════════════════════════════════

/**
 * Gera nome de tabela com prefixo
 * 
 * @param config - Configuração do módulo
 * @param entity - Nome da entidade (ex: 'funnels', 'deals')
 * @returns Nome completo da tabela
 * 
 * @example
 * ```typescript
 * const tableName = getTableName(
 *   { area: 'comercial', module: 'crm' },
 *   'funnels'
 * );
 * // Retorna: 'mod_comercial_crm_funnels'
 * 
 * // Sem prefixo mod_ (para casos especiais)
 * const tableName = getTableName(
 *   { area: 'comercial', module: 'crm', useModPrefix: false },
 *   'funnels'
 * );
 * // Retorna: 'comercial_crm_funnels'
 * ```
 */
export function getTableName(
  config: ModuleNamingConfig,
  entity: string
): string {
  const normalized = normalizeEntityName(entity);
  const useModPrefix = config.useModPrefix !== false; // Default true
  const basePrefix = `${config.area}_${config.module}_${normalized}`;
  
  return useModPrefix ? `mod_${basePrefix}` : basePrefix;
}

/**
 * Gera nome de tabela com informações detalhadas
 * 
 * @param config - Configuração do módulo
 * @param entity - Nome da entidade
 * @returns Objeto com informações completas
 * 
 * @example
 * ```typescript
 * const result = getTableNameInfo(
 *   { area: 'comercial', module: 'crm' },
 *   'funnel_stages'
 * );
 * // {
 * //   full: 'mod_comercial_crm_funnel_stages',
 * //   area: 'comercial',
 * //   module: 'crm',
 * //   entity: 'funnel_stages',
 * //   prefix: 'mod_comercial_crm',
 * //   hasModPrefix: true
 * // }
 * ```
 */
export function getTableNameInfo(
  config: ModuleNamingConfig,
  entity: string
): TableNameResult {
  const normalized = normalizeEntityName(entity);
  const useModPrefix = config.useModPrefix !== false; // Default true
  const basePrefix = `${config.area}_${config.module}`;
  const prefix = useModPrefix ? `mod_${basePrefix}` : basePrefix;
  const full = `${prefix}_${normalized}`;
  
  return {
    full,
    area: config.area,
    module: config.module,
    entity: normalized,
    prefix,
    hasModPrefix: useModPrefix
  };
}

/**
 * Gera lista de nomes de tabelas para múltiplas entidades
 * 
 * @param config - Configuração do módulo
 * @param entities - Array de nomes de entidades
 * @returns Array de nomes de tabelas com prefixo
 * 
 * @example
 * ```typescript
 * const tables = getTableNames(
 *   { area: 'comercial', module: 'crm' },
 *   ['funnels', 'deals', 'companies']
 * );
 * // ['mod_comercial_crm_funnels', 'mod_comercial_crm_deals', 'mod_comercial_crm_companies']
 * ```
 */
export function getTableNames(
  config: ModuleNamingConfig,
  entities: string[]
): string[] {
  return entities.map(entity => getTableName(config, entity));
}

/**
 * Extrai informações de um nome de tabela com prefixo
 * 
 * @param tableName - Nome completo da tabela
 * @returns Objeto com as partes separadas ou null se inválido
 * 
 * @example
 * ```typescript
 * const info = parseTableName('mod_comercial_crm_funnels');
 * // {
 * //   area: 'comercial',
 * //   module: 'crm',
 * //   entity: 'funnels',
 * //   prefix: 'mod_comercial_crm',
 * //   hasModPrefix: true
 * // }
 * 
 * const info2 = parseTableName('core_hub_companies');
 * // {
 * //   area: 'core',
 * //   module: 'hub',
 * //   entity: 'companies',
 * //   prefix: 'core_hub',
 * //   hasModPrefix: false
 * // }
 * ```
 */
export function parseTableName(tableName: string): Omit<TableNameResult, 'full'> | null {
  const parts = tableName.split('_');
  
  // Verificar se começa com 'mod_'
  const hasModPrefix = parts[0] === 'mod';
  const startIndex = hasModPrefix ? 1 : 0;
  
  // Precisa de pelo menos: [mod_]area_module_entity (mínimo 3 partes após mod_)
  if (parts.length < (hasModPrefix ? 4 : 3)) {
    return null;
  }
  
  const area = parts[startIndex] as Area;
  const module = parts[startIndex + 1];
  const entityParts = parts.slice(startIndex + 2);
  const entity = entityParts.join('_');
  
  const basePrefix = `${area}_${module}`;
  const prefix = hasModPrefix ? `mod_${basePrefix}` : basePrefix;
  
  return {
    area,
    module,
    entity,
    prefix,
    hasModPrefix
  };
}

/**
 * Gera nome de índice com prefixo padrão
 * 
 * @param tableName - Nome da tabela (com ou sem prefixo)
 * @param column - Nome da coluna
 * @returns Nome do índice
 * 
 * @example
 * ```typescript
 * const indexName = getIndexName('mod_comercial_crm_funnels', 'user_id');
 * // 'idx_mod_comercial_crm_funnels_user_id'
 * ```
 */
export function getIndexName(tableName: string, column: string): string {
  return `idx_${tableName}_${column}`;
}

/**
 * Gera nome de constraint (FK, UK, CK) com prefixo padrão
 * 
 * @param tableName - Nome da tabela
 * @param constraintType - Tipo: 'fk' | 'uk' | 'ck'
 * @param name - Nome descritivo
 * @returns Nome da constraint
 * 
 * @example
 * ```typescript
 * const fkName = getConstraintName('mod_comercial_crm_deals', 'fk', 'funnel_id');
 * // 'fk_mod_comercial_crm_deals_funnel_id'
 * ```
 */
export function getConstraintName(
  tableName: string,
  constraintType: 'fk' | 'uk' | 'ck',
  name: string
): string {
  return `${constraintType}_${tableName}_${name}`;
}

// ══════════════════════════════════════════════════════════════════════════════
// HELPERS
// ══════════════════════════════════════════════════════════════════════════════

/**
 * Normaliza nome de entidade (snake_case, plural, etc)
 */
function normalizeEntityName(entity: string): string {
  // Remove espaços extras e converte para snake_case
  return entity
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_]/g, '');
}

// ══════════════════════════════════════════════════════════════════════════════
// VALIDAÇÃO
// ══════════════════════════════════════════════════════════════════════════════

/**
 * Valida se um nome de tabela segue a convenção
 * 
 * @param tableName - Nome da tabela para validar
 * @returns true se válido
 * 
 * @example
 * ```typescript
 * isValidTableName('mod_comercial_crm_funnels')  // true
 * isValidTableName('core_profiles')               // true
 * isValidTableName('core_hub_companies')          // true
 * isValidTableName('funnels')                     // false
 * ```
 */
export function isValidTableName(tableName: string): boolean {
  const parts = tableName.split('_');
  
  // Core tables: core_* (2+ partes) - inclui core_hub_*
  if (parts[0] === 'core') {
    return parts.length >= 2 && parts.every(part => part.length > 0);
  }
  
  // Module tables: mod_area_module_entity (4+ partes)
  if (parts[0] === 'mod') {
    return parts.length >= 4 && parts.every(part => part.length > 0);
  }
  
  // Legacy sem prefixo: area_module_entity (3+ partes) - aceito mas não recomendado
  return parts.length >= 3 && parts.every(part => part.length > 0);
}

/**
 * Valida e sugere correção de nome de tabela
 * 
 * @param tableName - Nome atual
 * @returns Objeto com status e sugestão
 * 
 * @example
 * ```typescript
 * validateAndSuggest('funnels');
 * // {
 * //   valid: false,
 * //   reason: 'Falta prefixo de módulo',
 * //   suggestion: 'Use: mod_[area]_[modulo]_funnels'
 * // }
 * 
 * validateAndSuggest('comercial_crm_funnels');
 * // {
 * //   valid: true,
 * //   warning: 'Considere adicionar prefixo mod_',
 * //   suggestion: 'mod_comercial_crm_funnels'
 * // }
 * ```
 */
export function validateAndSuggest(tableName: string): {
  valid: boolean;
  warning?: string;
  suggestion?: string;
  reason?: string;
} {
  const parts = tableName.split('_');
  
  // Core tables (incluindo core_hub_*) são sempre válidos
  if (parts[0] === 'core') {
    if (parts.length >= 2) {
      return { valid: true };
    }
  }
  
  // Tabelas com mod_ são válidas se tiverem 4+ partes
  if (parts[0] === 'mod') {
    if (parts.length >= 4) {
      return { valid: true };
    }
    return {
      valid: false,
      reason: 'Prefixo mod_ incompleto',
      suggestion: `Use: mod_[area]_[modulo]_${parts.slice(1).join('_')}`
    };
  }
  
  // Tabelas sem prefixo
  if (parts.length < 2) {
    return {
      valid: false,
      reason: 'Falta prefixo de módulo',
      suggestion: `Use: mod_[area]_[modulo]_${tableName}`
    };
  }
  
  if (parts.length === 2) {
    return {
      valid: false,
      reason: 'Falta o módulo ou entidade',
      suggestion: `Use: mod_${parts[0]}_[modulo]_${parts[1]}`
    };
  }
  
  // 3+ partes sem mod_ - válido mas não recomendado
  if (parts.length >= 3) {
    return {
      valid: true,
      warning: 'Considere adicionar prefixo mod_ para melhor organização',
      suggestion: `mod_${tableName}`
    };
  }
  
  return { valid: true };
}

// ══════════════════════════════════════════════════════════════════════════════
// EXEMPLOS DE USO
// ══════════════════════════════════════════════════════════════════════════════

/**
 * Exemplos práticos de uso do sistema
 */
export const EXAMPLES = {
  comercial_crm: {
    area: 'comercial' as Area,
    module: 'crm',
    tables: [
      'funnels',
      'funnel_stages',
      'deals',
      'companies',
      'activity_log'
    ]
  },
  comercial_atendimento: {
    area: 'comercial' as Area,
    module: 'atendimento',
    tables: [
      'conversations',
      'messages',
      'contacts',
      'tags'
    ]
  },
  financeiro_core: {
    area: 'financeiro' as Area,
    module: 'core',
    tables: [
      'cash_entries',
      'chart_of_accounts',
      'cost_centers',
      'bank_accounts'
    ]
  },
  rh_selecao: {
    area: 'rh' as Area,
    module: 'selecao',
    tables: [
      'candidates',
      'interviews',
      'evaluations'
    ]
  },
  marketing_ads: {
    area: 'marketing' as Area,
    module: 'ads',
    tables: [
      'campaigns',
      'ads',
      'ad_sets',
      'integrations'
    ]
  }
};

