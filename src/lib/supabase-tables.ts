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
 * import { TABLES } from '@/lib/supabase-tables';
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
  // MÓDULO COMERCIAL - USANDO TABELAS LEGADAS ATÉ MIGRAÇÃO COMPLETA
  // ============================================================================
  
  /**
   * Cadastro de clientes
   * TEMPORÁRIO: Usando tabela legada customers até criar mod_comercial_clientes
   */
  CLIENTES: 'customers',
  
  /**
   * Orçamentos/Propostas comerciais
   * TEMPORÁRIO: Usando tabela legada quotes até criar mod_comercial_orcamentos_propostas
   */
  ORCAMENTOS_PROPOSTAS: 'quotes',
  
  /**
   * Itens/produtos dos orçamentos
   * TEMPORÁRIO: Usando tabela legada quote_items até criar mod_comercial_orcamentos_itens
   */
  ORCAMENTOS_ITENS: 'quote_items',
  
  /**
   * Condições de pagamento para orçamentos
   * TEMPORÁRIO: Usando tabela legada payment_terms até criar mod_comercial_orcamentos_condicoes_pagamento
   */
  ORCAMENTOS_CONDICOES_PAGAMENTO: 'payment_terms',
  
  // ============================================================================
  // MÓDULO FINANCEIRO
  // ============================================================================
  
  /**
   * Lançamentos de caixa (receitas e despesas)
   * TEMPORÁRIO: Usando tabela legada cash_entries_deprecated até criar mod_financeiro_lancamentos_caixa
   */
  FINANCEIRO_LANCAMENTOS_CAIXA: 'cash_entries_deprecated',
  
  // ============================================================================
  // TABELAS DEPRECATED (Views de compatibilidade - READ-ONLY)
  // ============================================================================
  
  /** @deprecated Use CLIENTES - View READ-ONLY para compatibilidade */
  CUSTOMERS_DEPRECATED: 'customers',
  
  /** @deprecated Use ORCAMENTOS_PROPOSTAS - View READ-ONLY para compatibilidade */
  QUOTES_DEPRECATED: 'quotes',
  
  /** @deprecated Use ORCAMENTOS_ITENS - View READ-ONLY para compatibilidade */
  QUOTE_ITEMS_DEPRECATED: 'quote_items',
  
  /** @deprecated Use ORCAMENTOS_CONDICOES_PAGAMENTO - View READ-ONLY */
  PAYMENT_TERMS_DEPRECATED: 'payment_terms',
  
  /** @deprecated Use FINANCEIRO_LANCAMENTOS_CAIXA - View READ-ONLY */
  CASH_ENTRIES_DEPRECATED: 'cash_entries',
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
    TABLES.CUSTOMERS_DEPRECATED,
    TABLES.QUOTES_DEPRECATED,
    TABLES.QUOTE_ITEMS_DEPRECATED,
    TABLES.PAYMENT_TERMS_DEPRECATED,
    TABLES.CASH_ENTRIES_DEPRECATED,
  ];
  
  return deprecatedTables.includes(tableName as any);
}

/**
 * Retorna nome da tabela modular correspondente
 */
export function getModularTableName(deprecatedName: string): string | null {
  const mapping: Record<string, string> = {
    'customers': TABLES.CLIENTES,
    'quotes': TABLES.ORCAMENTOS_PROPOSTAS,
    'quote_items': TABLES.ORCAMENTOS_ITENS,
    'payment_terms': TABLES.ORCAMENTOS_CONDICOES_PAGAMENTO,
    'cash_entries': TABLES.FINANCEIRO_LANCAMENTOS_CAIXA,
  };
  
  return mapping[deprecatedName] || null;
}


