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
      'profiles',
      'settings'
    ],
    dependencies: [],
    order: 1,
    
    // Verificação completa do Sistema Base
    verification: {
      types: ['user_role'], // ENUM criado pela migration 001
      
      functions: [
        'update_updated_at_column', // Migration 001
        'handle_new_user'           // Migration 002
      ],
      
      indexes: [
        { table: 'profiles', name: 'idx_profiles_email' },
        { table: 'profiles', name: 'idx_profiles_role' },
        { table: 'profiles', name: 'idx_profiles_status' },
        { table: 'settings', name: 'idx_settings_user_id' },
        { table: 'settings', name: 'idx_settings_category' }
      ],
      
      triggers: [
        { table: 'profiles', name: 'update_profiles_updated_at' },
        { table: 'profiles', name: 'on_auth_user_created' },
        { table: 'settings', name: 'update_settings_updated_at' }
      ],
      
      rlsRequired: ['profiles', 'settings'],
      
      policies: [
        { table: 'profiles', name: 'Users can view their own profile' },
        { table: 'profiles', name: 'Users can update their own profile' },
        { table: 'profiles', name: 'Admins can view all profiles' },
        { table: 'settings', name: 'Users can manage their own settings' }
      ],
      
      grants: [
        { table: 'profiles', privileges: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'] },
        { table: 'settings', privileges: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'] }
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
      'module_access_rules',
      'access_levels',
      'user_roles',
      'audit_logs'
    ],
    dependencies: ['base-system'],
    order: 2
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
      'hub_org_groups',
      'hub_companies',
      'hub_business_units',
      'hub_scope_sets',
      'hub_scope_set_members',
      'hub_module_tenant_configs',
      'hub_user_scope_assignments'
    ],
    dependencies: ['base-system', 'access-control'],
    order: 3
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

