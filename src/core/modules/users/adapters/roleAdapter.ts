/**
 * Adapter para mapear roles entre diferentes formatos
 * 
 * IMPORTANTE: Este adapter gerencia a conversão entre:
 * - Roles oficiais (usadas no frontend/UI)
 * - Core roles (enum do banco de dados)
 * - Roles legadas (retrocompatibilidade)
 */

import { 
  type CoreRoleType, 
  type OfficialRoleType,
  isValidRole,
  mapCoreRoleToOfficialRole, 
  mapLegacyRoleToOfficial,
  mapOfficialRoleToCoreRole
} from '../types/officialRoles';

/**
 * Mapeia qualquer role para core role do banco de dados
 * Esta é a função que DEVE ser usada antes de salvar no banco
 * @param role - Role de qualquer tipo (oficial, legada, etc)
 * @returns Core role para salvar no banco (superadmin, admin, supervisor, manager, user)
 */
export function mapAnyRoleToCoreRole(role: string): CoreRoleType {
  // Primeiro converte para role oficial (se for legada)
  const officialRole = mapLegacyRoleToOfficial(role);
  
  // Depois converte role oficial para core role do banco
  return mapOfficialRoleToCoreRole(officialRole);
}

/**
 * Mapeia role do banco para role oficial do frontend
 * @param coreRole - Core role do banco
 * @returns Role oficial para exibir no frontend
 */
export function mapCoreRoleToOfficial(coreRole: string): OfficialRoleType {
  return mapCoreRoleToOfficialRole(coreRole as CoreRoleType);
}

/**
 * @deprecated Use mapAnyRoleToCoreRole para salvar no banco
 */
export function mapLegacyRoleToCore(legacyRole: string): CoreRoleType {
  return mapAnyRoleToCoreRole(legacyRole);
}

/**
 * Verifica se role é legada (não está nas roles oficiais)
 * @param role - Role a verificar
 * @returns true se é role legado
 */
export function isLegacyRole(role: string): boolean {
  return !isValidRole(role);
}

