// @ts-nocheck
/**
 * Configuração de Submódulos do Core Database
 * 
 * Separa o Core em módulos independentes e auto-contidos
 */

import { 
  MIGRATION_001_CORE_SCHEMA,
  MIGRATION_002_AUTH_SETUP,
  MIGRATION_003_PERMISSIONS_SETUP,
  MIGRATION_004_MODULE_ACCESS_SYSTEM,
  MIGRATION_006_SEEDS,
  MIGRATION_007_HUB_MULTI_TENANCY
} from '../installer/migrations';

export interface CoreSubmodule {
  id: string;
  name: string;
  description: string;
  icon: string;
  migrations: Array<{
    id: string;
    name: string;
    description: string;
    category: string;
    sql: string;
  }>;
  tables: string[];
  dependencies: string[];
  order: number;
  
  // ═══════════════════════════════════════════════════════════
  // VERIFICAÇÃO COMPLETA (opcional)
  // ═══════════════════════════════════════════════════════════
  verification?: {
    // ENUMs e Types que devem existir
    types?: string[]; // ['user_role', 'hub_status', ...]
    
    // Funções que devem existir
    functions?: string[]; // ['is_admin', 'has_permission', ...]
    
    // Índices esperados (opcional - se não especificado, não verifica)
    indexes?: Array<{
      table: string;
      name: string;
    }>;
    
    // Triggers esperados
    triggers?: Array<{
      table: string;
      name: string;
    }>;
    
    // RLS: quais tabelas devem ter RLS habilitado
    rlsRequired?: string[]; // ['profiles', 'settings', ...]
    
    // Policies básicas esperadas (nome ou padrão)
    policies?: Array<{
      table: string;
      name: string; // Nome da policy
    }>;
    
    // Grants: privilégios que authenticated deve ter
    grants?: Array<{
      table: string;
      privileges: string[]; // ['SELECT', 'INSERT', 'UPDATE', 'DELETE']
    }>;
  };
}

export const CORE_SUBMODULES: CoreSubmodule[] = [
  {
    id: 'base-system',
    name: 'Sistema Base',
    description: 'Estruturas fundamentais: perfis de usuário, configurações do sistema e autenticação',
    icon: 'Database',
    migrations: [
      {
        id: '001',
        name: 'Core Schema',
        description: 'Criação das tabelas profiles e settings',
        category: 'schema',
        sql: MIGRATION_001_CORE_SCHEMA
      },
      {
        id: '002',
        name: 'Auth Setup',
        description: 'Funções de autenticação e triggers automáticos',
        category: 'auth',
        sql: MIGRATION_002_AUTH_SETUP
      }
    ],
    tables: [
      'core_profiles',
      'core_settings'
    ],
    dependencies: [],
    order: 1,
    
    // Verificação completa do Sistema Base
    verification: {
      types: ['core_user_role'], // ENUM criado pela migration 001
      
      functions: [
        'core_update_updated_at_column', // Migration 001
        'core_handle_new_user',          // Migration 002
        'core_check_permission'          // Migration 002 - Sistema híbrido
      ],
      
      indexes: [
        { table: 'core_profiles', name: 'idx_core_profiles_email' },
        { table: 'core_profiles', name: 'idx_core_profiles_role' },
        { table: 'core_profiles', name: 'idx_core_profiles_role_id' },
        { table: 'core_profiles', name: 'idx_core_profiles_status' },
        { table: 'core_settings', name: 'idx_core_settings_key' },
        { table: 'core_settings', name: 'idx_core_settings_category' }
      ],
      
      triggers: [
        { table: 'core_profiles', name: 'core_profiles_updated_at' },
        { table: 'core_settings', name: 'core_settings_updated_at' },
        { table: 'auth.users', name: 'core_on_auth_user_created' }
      ],
      
      rlsRequired: ['core_profiles', 'core_settings'],
      
      policies: [
        { table: 'core_profiles', name: 'Users can view own profile' },
        { table: 'core_profiles', name: 'Users can update own profile' },
        { table: 'core_profiles', name: 'Admins can view all profiles' },
        { table: 'core_profiles', name: 'Admins can manage all profiles' },
        { table: 'core_profiles', name: 'Admins can insert profiles' },
        { table: 'core_settings', name: 'Admins can manage settings' },
        { table: 'core_settings', name: 'Public settings are readable' }
      ],
      
      grants: [
        { table: 'core_profiles', privileges: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'] },
        { table: 'core_settings', privileges: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'] }
      ]
    }
  },
  {
    id: 'access-control',
    name: 'Controle de Acesso',
    description: 'Sistema completo de permissões, níveis de acesso, roles e auditoria',
    icon: 'Shield',
    migrations: [
      {
        id: '003',
        name: 'Permissions Setup',
        description: 'RLS policies e funções de verificação de permissões',
        category: 'security',
        sql: MIGRATION_003_PERMISSIONS_SETUP
      },
      {
        id: '004',
        name: 'Module Access System',
        description: 'Sistema de controle de acesso a módulos por nível e role',
        category: 'access',
        sql: MIGRATION_004_MODULE_ACCESS_SYSTEM
      },
      {
        id: '006',
        name: 'Seeds',
        description: 'Dados iniciais: roles padrão, níveis de acesso e módulos',
        category: 'data',
        sql: MIGRATION_006_SEEDS
      }
    ],
    tables: [
      'core_module_access_rules',
      'core_access_levels',
      'core_user_roles',
      'core_audit_logs'
    ],
    dependencies: ['base-system'],
    order: 2,
    
    // Verificação completa do Controle de Acesso
    verification: {
      functions: [
        'core_is_admin',
        'core_has_permission',
        'core_get_user_role'
      ],
      
      indexes: [
        { table: 'core_module_access_rules', name: 'idx_core_module_access_rules_module_id' },
        { table: 'core_module_access_rules', name: 'idx_core_module_access_rules_access_level' },
        { table: 'core_user_roles', name: 'idx_core_user_roles_access_level' },
        { table: 'core_user_roles', name: 'idx_core_user_roles_is_custom' },
        { table: 'core_user_roles', name: 'idx_core_user_roles_is_system' },
        { table: 'core_audit_logs', name: 'idx_core_audit_logs_user_id' },
        { table: 'core_audit_logs', name: 'idx_core_audit_logs_action' },
        { table: 'core_audit_logs', name: 'idx_core_audit_logs_created_at' }
      ],
      
      triggers: [
        { table: 'core_module_access_rules', name: 'core_module_access_rules_updated_at' },
        { table: 'core_user_roles', name: 'core_user_roles_updated_at' },
        { table: 'core_access_levels', name: 'core_access_levels_updated_at' }
      ],
      
      rlsRequired: ['core_module_access_rules', 'core_access_levels', 'core_user_roles', 'core_audit_logs'],
      
      policies: [
        { table: 'core_module_access_rules', name: 'Admins can manage module access rules' },
        { table: 'core_access_levels', name: 'Admins can manage access levels' },
        { table: 'core_user_roles', name: 'Admins can manage user roles' },
        { table: 'core_audit_logs', name: 'Admins can view audit logs' },
        { table: 'core_audit_logs', name: 'System can insert audit logs' }
      ],
      
      grants: [
        { table: 'core_module_access_rules', privileges: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'] },
        { table: 'core_access_levels', privileges: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'] },
        { table: 'core_user_roles', privileges: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'] },
        { table: 'core_audit_logs', privileges: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'] }
      ]
    }
  },
  {
    id: 'multi-tenancy',
    name: 'Multi-Tenancy (Empresas)',
    description: 'Sistema de multi-tenancy: grupos organizacionais, empresas, unidades de negócio e escopos',
    icon: 'Building2',
    migrations: [
      {
        id: '007',
        name: 'Hub Multi-Tenancy',
        description: 'Estruturas completas de grupos, empresas, unidades, escopos e configurações multiempresa',
        category: 'schema',
        sql: MIGRATION_007_HUB_MULTI_TENANCY
      }
    ],
    tables: [
      'core_hub_org_groups',
      'core_hub_companies',
      'core_hub_business_units',
      'core_hub_scope_sets',
      'core_hub_scope_set_members',
      'core_hub_module_tenant_configs',
      'core_hub_module_resource_scopes'
    ],
    dependencies: ['base-system', 'access-control'],
    order: 3,
    
    // Verificação completa do Multi-Tenancy
    verification: {
      types: [
        'core_hub_status',
        'core_hub_company_type',
        'core_hub_scope_kind',
        'core_hub_tenant_scope',
        'core_hub_inherit_mode'
      ],
      
      functions: [
        'core_hub_is_admin'
      ],
      
      indexes: [
        // core_hub_companies
        { table: 'core_hub_companies', name: 'idx_core_hub_companies_id_group' },
        
        // core_hub_scope_sets
        { table: 'core_hub_scope_sets', name: 'idx_core_hub_scope_sets_code' },
        { table: 'core_hub_scope_sets', name: 'idx_core_hub_scope_sets_id_group' },
        
        // core_hub_scope_set_members
        { table: 'core_hub_scope_set_members', name: 'idx_core_hub_scope_set_members_org_group' },
        { table: 'core_hub_scope_set_members', name: 'idx_core_hub_scope_set_members_company' },
        { table: 'core_hub_scope_set_members', name: 'idx_core_hub_scope_set_members_unit' },
        
        // core_hub_module_tenant_configs
        { table: 'core_hub_module_tenant_configs', name: 'idx_core_hub_module_tenant_configs_group' },
        { table: 'core_hub_module_tenant_configs', name: 'idx_core_hub_module_tenant_configs_company' },
        { table: 'core_hub_module_tenant_configs', name: 'idx_core_hub_module_tenant_configs_unit' },
        { table: 'core_hub_module_tenant_configs', name: 'idx_core_hub_module_tenant_configs_scope_set' },
        { table: 'core_hub_module_tenant_configs', name: 'idx_core_hub_module_tenant_configs_org_group' },
        
        // core_hub_module_resource_scopes
        { table: 'core_hub_module_resource_scopes', name: 'idx_core_hub_module_resource_scopes_module' },
        { table: 'core_hub_module_resource_scopes', name: 'idx_core_hub_module_resource_scopes_scope_set' }
      ],
      
      triggers: [
        { table: 'core_hub_org_groups', name: 'core_hub_org_groups_updated_at' },
        { table: 'core_hub_companies', name: 'core_hub_companies_updated_at' },
        { table: 'core_hub_business_units', name: 'core_hub_business_units_updated_at' },
        { table: 'core_hub_scope_sets', name: 'core_hub_scope_sets_updated_at' },
        { table: 'core_hub_scope_set_members', name: 'core_hub_scope_set_members_updated_at' },
        { table: 'core_hub_module_tenant_configs', name: 'core_hub_module_tenant_configs_updated_at' },
        { table: 'core_hub_module_resource_scopes', name: 'core_hub_module_resource_scopes_updated_at' }
      ],
      
      rlsRequired: [
        'core_hub_org_groups',
        'core_hub_companies',
        'core_hub_business_units',
        'core_hub_scope_sets',
        'core_hub_scope_set_members',
        'core_hub_module_tenant_configs',
        'core_hub_module_resource_scopes'
      ],
      
      policies: [
        // Admin policies
        { table: 'core_hub_org_groups', name: 'core_hub_org_groups_admin_manage' },
        { table: 'core_hub_companies', name: 'core_hub_companies_admin_manage' },
        { table: 'core_hub_business_units', name: 'core_hub_business_units_admin_manage' },
        { table: 'core_hub_scope_sets', name: 'core_hub_scope_sets_admin_manage' },
        { table: 'core_hub_scope_set_members', name: 'core_hub_scope_set_members_admin_manage' },
        { table: 'core_hub_module_tenant_configs', name: 'core_hub_module_tenant_configs_admin_manage' },
        { table: 'core_hub_module_resource_scopes', name: 'core_hub_module_resource_scopes_admin_manage' },
        
        // Service role policies
        { table: 'core_hub_org_groups', name: 'core_hub_org_groups_service_manage' },
        { table: 'core_hub_companies', name: 'core_hub_companies_service_manage' },
        { table: 'core_hub_business_units', name: 'core_hub_business_units_service_manage' },
        { table: 'core_hub_scope_sets', name: 'core_hub_scope_sets_service_manage' },
        { table: 'core_hub_scope_set_members', name: 'core_hub_scope_set_members_service_manage' },
        { table: 'core_hub_module_tenant_configs', name: 'core_hub_module_tenant_configs_service_manage' },
        { table: 'core_hub_module_resource_scopes', name: 'core_hub_module_resource_scopes_service_manage' }
      ],
      
      grants: [
        { table: 'core_hub_org_groups', privileges: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'] },
        { table: 'core_hub_companies', privileges: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'] },
        { table: 'core_hub_business_units', privileges: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'] },
        { table: 'core_hub_scope_sets', privileges: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'] },
        { table: 'core_hub_scope_set_members', privileges: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'] },
        { table: 'core_hub_module_tenant_configs', privileges: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'] },
        { table: 'core_hub_module_resource_scopes', privileges: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'] }
      ]
    }
  }
];

// Helper para buscar submódulo por ID
export const getCoreSubmodule = (id: string): CoreSubmodule | undefined => {
  return CORE_SUBMODULES.find(sub => sub.id === id);
};

// Helper para validar dependências
export const validateDependencies = (submoduleId: string, installedSubmodules: string[]): boolean => {
  const submodule = getCoreSubmodule(submoduleId);
  if (!submodule) return false;
  
  return submodule.dependencies.every(dep => installedSubmodules.includes(dep));
};

// Helper para ordenar submódulos por dependência
export const getInstallationOrder = (): CoreSubmodule[] => {
  return [...CORE_SUBMODULES].sort((a, b) => a.order - b.order);
};

