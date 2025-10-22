/**
 * User Types for Core System
 * 
 * These types are used throughout the core system for user management,
 * permissions, and authentication.
 */

export type UserRole = 
  | 'superadmin' 
  | 'admin' 
  | 'supervisor' 
  | 'vendedor' 
  | 'marketing' 
  | 'parceiro' 
  | 'indicador';

export type UserStatus = 'pending' | 'approved' | 'rejected';

export interface UserPermissions {
  user_id: string;
  role: UserRole;
  status: UserStatus;
  is_active: boolean;
  access_level: number;       // 0 = mais alto (SuperAdmin), 7 = mais baixo (sem acesso)
  legacy_role?: string;        // Role original do banco (se diferente do core role)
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
