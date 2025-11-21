/**
 * Adapter para mapear roles legados para roles oficiais
 * 
 * IMPORTANTE: Este adapter é mantido apenas para retrocompatibilidade.
 * Use sempre as roles oficiais definidas em officialRoles.ts
 */

import { mapLegacyRoleToOfficial, isValidRole, type OfficialRoleType } from '../types/officialRoles';

/**
 * Mapeia role legado para role oficial
 * @param legacyRole - Role original do banco (pode ser legado)
 * @returns Role oficial correspondente
 * @deprecated Use mapLegacyRoleToOfficial diretamente
 */
export function mapLegacyRoleToCore(legacyRole: string): OfficialRoleType {
  return mapLegacyRoleToOfficial(legacyRole);
}

/**
 * Verifica se role é legado (não está nas roles oficiais)
 * @param role - Role a verificar
 * @returns true se é role legado
 */
export function isLegacyRole(role: string): boolean {
  return !isValidRole(role);
}

