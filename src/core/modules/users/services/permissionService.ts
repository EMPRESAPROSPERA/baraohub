
import { UserPermissions } from '../types';

export class PermissionService {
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

    // Definir permissões padrão baseadas no papel
    let defaultPermissions: UserPermissions;

    if (!isActive) {
      defaultPermissions = {
        user_id: '',
        role: role as unknown,
        status: status as unknown,
        access_level: 7, // Sem acesso
        ...basePermissions
      };
    } else {
      switch (role) {
        case 'superadmin':
          defaultPermissions = {
            user_id: '', role: 'superadmin', status: status as unknown,
            access_level: 0,
            can_access_crm: true, can_import_leads: true, can_mass_whatsapp: true,
            can_mass_email: true, can_see_financial: true, can_see_reports: true,
            can_see_all_deals: true, can_create_campaigns: true, can_access_proposals: true,
            is_active: true
          };
          break;
        case 'admin_grupo':
          defaultPermissions = {
            user_id: '', role: 'admin_grupo', status: status as unknown,
            access_level: 1,
            can_access_crm: true, can_import_leads: true, can_mass_whatsapp: true,
            can_mass_email: true, can_see_financial: true, can_see_reports: true,
            can_see_all_deals: true, can_create_campaigns: true, can_access_proposals: true,
            is_active: true
          };
          break;
        case 'gerente_geral':
          defaultPermissions = {
            user_id: '', role: 'gerente_geral', status: status as unknown,
            access_level: 2,
            can_access_crm: true, can_import_leads: true, can_mass_whatsapp: true,
            can_mass_email: true, can_see_financial: true, can_see_reports: true,
            can_see_all_deals: true, can_create_campaigns: true, can_access_proposals: true,
            is_active: true
          };
          break;
        case 'gerente_marketing':
          defaultPermissions = {
            user_id: '', role: 'gerente_marketing', status: status as unknown,
            access_level: 4,
            can_access_crm: false, can_import_leads: false, can_mass_whatsapp: false,
            can_mass_email: false, can_see_financial: false, can_see_reports: true,
            can_see_all_deals: false, can_create_campaigns: true, can_access_proposals: false,
            is_active: true
          };
          break;
        case 'gerente_financeiro':
          defaultPermissions = {
            user_id: '', role: 'gerente_financeiro', status: status as unknown,
            access_level: 5,
            can_access_crm: true, can_import_leads: false, can_mass_whatsapp: false,
            can_mass_email: false, can_see_financial: false, can_see_reports: false,
            can_see_all_deals: false, can_create_campaigns: false, can_access_proposals: true,
            is_active: true
          };
          break;
        case 'gerente_comercial':
          defaultPermissions = {
            user_id: '', role: 'gerente_comercial', status: status as unknown,
            access_level: 6,
            can_access_crm: false, can_import_leads: false, can_mass_whatsapp: false,
            can_mass_email: false, can_see_financial: false, can_see_reports: false,
            can_see_all_deals: false, can_create_campaigns: false, can_access_proposals: false,
            is_active: true
          };
          break;
        case 'colaborador':
          defaultPermissions = {
            user_id: '', role: 'colaborador', status: status as unknown,
            access_level: 3,
            can_access_crm: true, can_import_leads: false, can_mass_whatsapp: true,
            can_mass_email: false, can_see_financial: false, can_see_reports: false,
            can_see_all_deals: true, can_create_campaigns: false, can_access_proposals: true,
            is_active: true
          };
          break;
        default:
          defaultPermissions = {
            user_id: '', role: 'colaborador', status: status as unknown,
            access_level: 9, // Menor nível de acesso
            ...basePermissions
          };
      }
    }

    // Aplicar permissões customizadas se fornecidas (sobrescrever padrões)
    if (customPermissions) {
      Object.keys(customPermissions).forEach(key => {
        if (customPermissions[key as keyof UserPermissions] !== null && 
            customPermissions[key as keyof UserPermissions] !== undefined) {
          (defaultPermissions as unknown)[key] = customPermissions[key as keyof UserPermissions];
        }
      });
    }

    return defaultPermissions;
  }

  static hasPermission(permissions: UserPermissions | undefined, permission: keyof UserPermissions): boolean {
    if (!permissions || permissions.status !== 'approved' || !permissions.is_active) {
      return false;
    }
    return Boolean(permissions[permission]);
  }

  static canAccessModule(permissions: UserPermissions | undefined, module: 'crm' | 'financial' | 'reports' | 'proposals' | 'marketing'): boolean {
    if (!permissions) return false;

    // Usuários de gerente_marketing só podem acessar o módulo de marketing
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

