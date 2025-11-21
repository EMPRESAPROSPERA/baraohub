/**
 * Adapter para mapear roles legados para roles core
 * 
 * Roles legados que não existem mais no enum user_role do banco
 * são mapeados para os roles core equivalentes.
 */

/**
 * Mapeia role legado para role core
 * @param legacyRole - Role original do banco (pode ser legado)
 * @returns Role core correspondente
 */
export function mapLegacyRoleToCore(legacyRole: string): string {
  const mapping: Record<string, string> = {
    // Legacy admin roles → admin
    'admin_grupo': 'admin',
    'diretoria_loja': 'admin',
    'diretoria_madereira': 'admin',
    'gerente_geral': 'admin',
    
    // Legacy supervisor roles → supervisor
    'gerente_comercial': 'supervisor',
    'gerente_financeiro': 'supervisor',
    'gerente_rh': 'supervisor',
    'gerente_operacoes': 'supervisor',
    'gerente_producao': 'supervisor',
    'gerente_logistica': 'supervisor',
    'gerente_marketing': 'supervisor',
    
    // Legacy vendedor roles → vendedor
    'comercial': 'vendedor',
    'colaborador': 'vendedor',
    
    // Legacy parceiro roles → parceiro
    'estoque': 'parceiro',
    'producao': 'parceiro',
    'logistica': 'parceiro',
  };
  
  // Se existe mapeamento, usar; senão, manter o original
  return mapping[legacyRole] || legacyRole;
}

/**
 * Verifica se role é legado (não está no enum atual)
 * @param role - Role a verificar
 * @returns true se é role legado
 */
export function isLegacyRole(role: string): boolean {
  const coreRoles = [
    'superadmin',
    'admin',
    'supervisor',
    'marketing',
    'vendedor',
    'parceiro',
    'indicador',
  ];
  
  return !coreRoles.includes(role);
}

