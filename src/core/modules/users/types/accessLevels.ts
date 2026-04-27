// @ts-nocheck
/**
 * Níveis de Acesso Hierárquicos
 * 
 * IMPORTANTE: 0 = MAIS ALTO (SuperAdmin), 7 = MAIS BAIXO (Sem acesso)
 * 
 * Comparações devem usar <= para verificar se tem acesso:
 * - userLevel <= requiredLevel → TEM acesso
 * - userLevel > requiredLevel → NÃO TEM acesso
 * 
 * Exemplos:
 * - SuperAdmin (0) <= Marketing (3)? → SIM, tem acesso
 * - Vendedor (4) <= Marketing (3)? → NÃO, não tem acesso
 * - Admin (1) <= Supervisor (2)? → SIM, tem acesso
 */
export enum AccessLevel {
  LEVEL_0 = 0,  // SuperAdmin (acesso total)
  LEVEL_1 = 1,  // Admin
  LEVEL_2 = 2,  // Supervisor
  LEVEL_3 = 3,  // Marketing
  LEVEL_4 = 4,  // Vendedor
  LEVEL_5 = 5,  // Parceiro
  LEVEL_6 = 6,  // Indicador
  LEVEL_7 = 7,  // Sem acesso (bloqueado)
}

/**
 * Mapeamento de roles para níveis de acesso
 * Core roles baseados no enum user_role do banco
 */
export const ROLE_TO_LEVEL: Record<string, AccessLevel> = {
  // Core roles (0 = mais alto)
  'master': AccessLevel.LEVEL_0,
  'superadmin': AccessLevel.LEVEL_0,
  'admin': AccessLevel.LEVEL_1,
  'manager': AccessLevel.LEVEL_2,        // role do banco (gerencial) — P0 fix 27/04/2026
  'supervisor': AccessLevel.LEVEL_2,
  'marketing': AccessLevel.LEVEL_3,
  'vendedor': AccessLevel.LEVEL_4,
  'user': AccessLevel.LEVEL_4,           // role do banco (operacional) — P0 fix 27/04/2026
  'parceiro': AccessLevel.LEVEL_5,
  'indicador': AccessLevel.LEVEL_6,
  
  // Legacy roles (para compatibilidade - mapeados para roles core)
  'admin_grupo': AccessLevel.LEVEL_0,
  'diretoria_loja': AccessLevel.LEVEL_1,
  'diretoria_madereira': AccessLevel.LEVEL_1,
  'gerente_geral': AccessLevel.LEVEL_1,
  'gerente_comercial': AccessLevel.LEVEL_2,
  'gerente_financeiro': AccessLevel.LEVEL_2,
  'gerente_rh': AccessLevel.LEVEL_2,
  'gerente_operacoes': AccessLevel.LEVEL_2,
  'colaborador': AccessLevel.LEVEL_4,
  'comercial': AccessLevel.LEVEL_4,
  'estoque': AccessLevel.LEVEL_5,
  'producao': AccessLevel.LEVEL_5,
  'logistica': AccessLevel.LEVEL_5,
};

/**
 * Descrições dos níveis de acesso
 */
export const LEVEL_DESCRIPTIONS: Record<AccessLevel, string> = {
  [AccessLevel.LEVEL_0]: 'SuperAdmin - acesso total ao sistema',
  [AccessLevel.LEVEL_1]: 'Admin - configurações e financeiro',
  [AccessLevel.LEVEL_2]: 'Supervisor - gestão de equipe e relatórios',
  [AccessLevel.LEVEL_3]: 'Marketing - campanhas e relatórios',
  [AccessLevel.LEVEL_4]: 'Vendedor - vendas e CRM próprios',
  [AccessLevel.LEVEL_5]: 'Parceiro - propostas limitadas',
  [AccessLevel.LEVEL_6]: 'Indicador - apenas indicações',
  [AccessLevel.LEVEL_7]: 'Sem acesso - bloqueado',
};

/**
 * Tipos de permissões individuais
 */
export type PermissionKey = 
  | 'can_access_crm'
  | 'can_import_leads'
  | 'can_mass_whatsapp'
  | 'can_mass_email'
  | 'can_see_financial'
  | 'can_see_reports'
  | 'can_see_all_deals'
  | 'can_create_campaigns'
  | 'can_access_proposals';

