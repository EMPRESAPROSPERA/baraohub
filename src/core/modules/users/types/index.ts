// @ts-nocheck
/**
 * User Types for Core System
 * 
 * These types are used throughout the core system for user management,
 * permissions, and authentication.
 */

// Importar e re-exportar tipos oficiais de roles
import type { OfficialRoleType, RoleMetadata } from './officialRoles';

export type { OfficialRoleType as UserRole, CoreRoleType } from './officialRoles';
export { 
  OFFICIAL_ROLES, 
  OFFICIAL_ROLES_ARRAY,
  OfficialRole,
  isValidRole,
  getRoleMetadata,
  mapLegacyRoleToOfficial,
  mapOfficialRoleToCoreRole,
  mapCoreRoleToOfficialRole,
  type RoleMetadata
} from './officialRoles';

export type UserStatus = 'pending' | 'approved' | 'rejected';

export interface UserPermissions {
  user_id: string;
  role: OfficialRoleType;
  status: UserStatus;
  is_active: boolean;
  access_level: number;       // 0 = mais alto (SuperAdmin), 9 = mais baixo (colaborador)
  legacy_role?: string;        // Role original do banco (se diferente do role oficial)
  can_access_crm: boolean;
  can_import_leads: boolean;
  can_mass_whatsapp: boolean;
  can_mass_email: boolean;
  can_see_financial: boolean;
  can_see_reports: boolean;
  can_see_all_deals: boolean;
  can_create_campaigns: boolean;
  can_access_proposals: boolean;
}

// Export access level types and constants
export * from './accessLevels';
