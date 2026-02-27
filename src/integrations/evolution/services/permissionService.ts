
import { UserPermissions } from '@/core/modules/users/types';

export class EvolutionPermissionService {
  static calculatePermissions(
    role: string, 
    status: string, 
    is_active: boolean,
    customPermissions?: Partial<UserPermissions>
  ): UserPermissions {
    const isActive = status === 'approved' && is_active;
    
    const basePermissions = {
      can_access_crm: false,
      can_import_leads: false,
      can_mass_whatsapp: false,
      can_mass_email: false,
      can_see_financial: false,
      can_see_reports: false,
      can_see_all_deals: false,
      can_create_campaigns: false,
      can_access_proposals: false,
      is_active: isActive
    };

    let defaultPermissions: UserPermissions;

    if (!isActive) {
      defaultPermissions = {
        user_id: '',
        role: role as unknown,
        status: status as unknown,
        access_level: 9,
        ...basePermissions
      };
    } else {
      switch (role) {
        case 'superadmin':
          defaultPermissions = {
            user_id: '', role: 'superadmin', status: status as unknown, access_level: 0,
            can_access_crm: true, can_import_leads: true, can_mass_whatsapp: true,
            can_mass_email: true, can_see_financial: true, can_see_reports: true,
            can_see_all_deals: true, can_create_campaigns: true, can_access_proposals: true,
            is_active: true
          };
          break;
        case 'admin_grupo':
          defaultPermissions = {
            user_id: '', role: 'admin_grupo', status: status as unknown, access_level: 1,
            can_access_crm: true, can_import_leads: true, can_mass_whatsapp: true,
            can_mass_email: true, can_see_financial: true, can_see_reports: true,
            can_see_all_deals: true, can_create_campaigns: true, can_access_proposals: true,
            is_active: true
          };
          break;
        case 'gerente_geral':
        case 'gerente_comercial':
        case 'gerente_financeiro':
          defaultPermissions = {
            user_id: '', role: role as unknown, status: status as unknown, access_level: 2,
            can_access_crm: true, can_import_leads: true, can_mass_whatsapp: true,
            can_mass_email: true, can_see_financial: true, can_see_reports: true,
            can_see_all_deals: true, can_create_campaigns: true, can_access_proposals: true,
            is_active: true
          };
          break;
        case 'gerente_marketing':
          defaultPermissions = {
            user_id: '', role: 'gerente_marketing', status: status as unknown, access_level: 4,
            can_access_crm: false, can_import_leads: false, can_mass_whatsapp: false,
            can_mass_email: false, can_see_financial: false, can_see_reports: true,
            can_see_all_deals: false, can_create_campaigns: true, can_access_proposals: false,
            is_active: true
          };
          break;
        case 'gerente_rh':
        case 'gerente_producao':
        case 'gerente_logistica':
          defaultPermissions = {
            user_id: '', role: role as unknown, status: status as unknown, access_level: 5,
            can_access_crm: true, can_import_leads: false, can_mass_whatsapp: false,
            can_mass_email: false, can_see_financial: false, can_see_reports: true,
            can_see_all_deals: false, can_create_campaigns: false, can_access_proposals: true,
            is_active: true
          };
          break;
        case 'colaborador':
        default:
          defaultPermissions = {
            user_id: '', role: 'colaborador', status: status as unknown, access_level: 9,
            can_access_crm: true, can_import_leads: false, can_mass_whatsapp: false,
            can_mass_email: false, can_see_financial: false, can_see_reports: false,
            can_see_all_deals: false, can_create_campaigns: false, can_access_proposals: false,
            is_active: true
          };
      }
    }

    return customPermissions ? { ...defaultPermissions, ...customPermissions } : defaultPermissions;
  }

  static hasPermission(permissions: UserPermissions, permissionKey: keyof UserPermissions): boolean {
    return Boolean(permissions[permissionKey]);
  }

  static canAccessModule(permissions: UserPermissions | undefined, module: 'crm' | 'financial' | 'reports' | 'proposals' | 'marketing'): boolean {
    if (!permissions) return false;

    if (permissions.role === 'gerente_marketing') {
      return module === 'marketing' || module === 'reports';
    }

    switch (module) {
      case 'crm':
        return this.hasPermission(permissions, 'can_access_crm');
      case 'financial':
        return this.hasPermission(permissions, 'can_see_financial');
      case 'reports':
        return this.hasPermission(permissions, 'can_see_reports');
      case 'proposals':
        return this.hasPermission(permissions, 'can_access_proposals');
      case 'marketing':
        return this.hasPermission(permissions, 'can_see_reports') || this.hasPermission(permissions, 'can_create_campaigns');
      default:
        return false;
    }
  }
}
