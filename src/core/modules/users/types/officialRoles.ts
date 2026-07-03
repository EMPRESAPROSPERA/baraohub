// @ts-nocheck
/**
 * ROLES OFICIAIS DO SISTEMA
 * 
 * Esta é a ÚNICA fonte de verdade para as roles permitidas no sistema.
 * Nenhuma outra role deve ser usada além destas 10 definidas aqui.
 */

/**
 * Enum das 10 roles oficiais do sistema
 */
export enum OfficialRole {
  SUPERADMIN = 'superadmin',
  ADMIN_GRUPO = 'admin_grupo',
  GERENTE_GERAL = 'gerente_geral',
  GERENTE_COMERCIAL = 'gerente_comercial',
  GERENTE_FINANCEIRO = 'gerente_financeiro',
  GERENTE_MARKETING = 'gerente_marketing',
  GERENTE_RH = 'gerente_rh',
  GERENTE_PRODUCAO = 'gerente_producao',
  GERENTE_LOGISTICA = 'gerente_logistica',
  VENDEDOR = 'vendedor',
  COLABORADOR = 'colaborador'
}

/**
 * Type das roles oficiais (para uso em tipos)
 */
export type OfficialRoleType = 
  | 'superadmin'
  | 'admin_grupo'
  | 'gerente_geral'
  | 'gerente_comercial'
  | 'gerente_financeiro'
  | 'gerente_marketing'
  | 'gerente_rh'
  | 'gerente_producao'
  | 'gerente_logistica'
  | 'vendedor'
  | 'colaborador';

/**
 * Metadados de cada role oficial
 */
export interface RoleMetadata {
  key: OfficialRoleType;
  label: string;
  description: string;
  accessLevel: number; // 0 = mais alto, 9 = mais baixo
  permissions: {
    canAccessAllCompanies: boolean;
    canManageUsers: boolean;
    canAccessFinancial: boolean;
    canAccessReports: boolean;
    canManageModules: string[]; // módulos específicos que pode acessar
  };
}

/**
 * Definição completa das 10 roles oficiais com suas permissões
 */
export const OFFICIAL_ROLES: Record<OfficialRoleType, RoleMetadata> = {
  superadmin: {
    key: 'superadmin',
    label: 'Super Admin',
    description: 'Acesso total ao sistema, todas as empresas e configurações',
    accessLevel: 0,
    permissions: {
      canAccessAllCompanies: true,
      canManageUsers: true,
      canAccessFinancial: true,
      canAccessReports: true,
      canManageModules: ['*'] // todos os módulos
    }
  },
  admin_grupo: {
    key: 'admin_grupo',
    label: 'Admin do Grupo',
    description: 'Acesso às duas empresas, configurações e financeiro completo',
    accessLevel: 1,
    permissions: {
      canAccessAllCompanies: true,
      canManageUsers: true,
      canAccessFinancial: true,
      canAccessReports: true,
      canManageModules: ['*']
    }
  },
  gerente_geral: {
    key: 'gerente_geral',
    label: 'Gerente Geral',
    description: 'Gestão geral de uma empresa, acesso a todos os módulos',
    accessLevel: 2,
    permissions: {
      canAccessAllCompanies: false,
      canManageUsers: true,
      canAccessFinancial: true,
      canAccessReports: true,
      canManageModules: ['*']
    }
  },
  gerente_comercial: {
    key: 'gerente_comercial',
    label: 'Gerente Comercial',
    description: 'Gestão de vendas, equipe comercial e relatórios',
    accessLevel: 3,
    permissions: {
      canAccessAllCompanies: false,
      canManageUsers: false,
      canAccessFinancial: false,
      canAccessReports: true,
      canManageModules: ['comercial', 'crm', 'propostas', 'clientes']
    }
  },
  gerente_financeiro: {
    key: 'gerente_financeiro',
    label: 'Gerente Financeiro',
    description: 'Gestão financeira, contas a pagar/receber e relatórios',
    accessLevel: 3,
    permissions: {
      canAccessAllCompanies: false,
      canManageUsers: false,
      canAccessFinancial: true,
      canAccessReports: true,
      canManageModules: ['financeiro', 'contas', 'fluxo_caixa']
    }
  },
  gerente_marketing: {
    key: 'gerente_marketing',
    label: 'Gerente de Marketing',
    description: 'Campanhas, criativos, métricas e estratégias de marketing',
    accessLevel: 4,
    permissions: {
      canAccessAllCompanies: false,
      canManageUsers: false,
      canAccessFinancial: false,
      canAccessReports: true,
      canManageModules: ['marketing', 'campanhas', 'criativos']
    }
  },
  gerente_rh: {
    key: 'gerente_rh',
    label: 'Gerente de RH',
    description: 'Gestão de pessoas, recrutamento e treinamentos',
    accessLevel: 4,
    permissions: {
      canAccessAllCompanies: false,
      canManageUsers: true,
      canAccessFinancial: false,
      canAccessReports: true,
      canManageModules: ['rh', 'recrutamento', 'funcionarios']
    }
  },
  gerente_producao: {
    key: 'gerente_producao',
    label: 'Gerente de Produção',
    description: 'Gestão de produção, ordens de fabricação e estoque',
    accessLevel: 5,
    permissions: {
      canAccessAllCompanies: false,
      canManageUsers: false,
      canAccessFinancial: false,
      canAccessReports: true,
      canManageModules: ['producao', 'estoque', 'ordens']
    }
  },
  gerente_logistica: {
    key: 'gerente_logistica',
    label: 'Gerente de Logística',
    description: 'Gestão de entregas, transportes e logística',
    accessLevel: 5,
    permissions: {
      canAccessAllCompanies: false,
      canManageUsers: false,
      canAccessFinancial: false,
      canAccessReports: true,
      canManageModules: ['logistica', 'entregas', 'transportes']
    }
  },
  vendedor: {
    key: 'vendedor',
    label: 'Vendedor',
    description: 'Perfil de vendedor — módulos definidos manualmente pelo administrador na aprovação',
    accessLevel: 6,
    permissions: {
      canAccessAllCompanies: false,
      canManageUsers: false,
      canAccessFinancial: false,
      canAccessReports: false,
      canManageModules: [] // vazio de propósito: admin escolhe módulos via ModuleAccessConfigModal
    }
  },
  colaborador: {
    key: 'colaborador',
    label: 'Colaborador',
    description: 'Acesso básico ao sistema, execução de tarefas',
    accessLevel: 9,
    permissions: {
      canAccessAllCompanies: false,
      canManageUsers: false,
      canAccessFinancial: false,
      canAccessReports: false,
      canManageModules: ['tarefas']
    }
  }
};

/**
 * Array ordenado das roles para uso em dropdowns
 */
export const OFFICIAL_ROLES_ARRAY: RoleMetadata[] = [
  OFFICIAL_ROLES.superadmin,
  OFFICIAL_ROLES.admin_grupo,
  OFFICIAL_ROLES.gerente_geral,
  OFFICIAL_ROLES.gerente_comercial,
  OFFICIAL_ROLES.gerente_financeiro,
  OFFICIAL_ROLES.gerente_marketing,
  OFFICIAL_ROLES.gerente_rh,
  OFFICIAL_ROLES.gerente_producao,
  OFFICIAL_ROLES.gerente_logistica,
  OFFICIAL_ROLES.vendedor,
  OFFICIAL_ROLES.colaborador
];

/**
 * Verifica se uma role é válida
 */
export function isValidRole(role: string): role is OfficialRoleType {
  return role in OFFICIAL_ROLES;
}

/**
 * Retorna os metadados de uma role
 */
export function getRoleMetadata(role: string): RoleMetadata | null {
  if (!isValidRole(role)) return null;
  return OFFICIAL_ROLES[role];
}

/**
 * Core roles do banco de dados (enum core_user_role)
 * ATENÇÃO: Estes são os ÚNICOS 4 valores aceitos pelo enum no banco
 */
export type CoreRoleType = 'superadmin' | 'admin' | 'manager' | 'user';

/**
 * Mapeia roles oficiais (frontend) para core roles (banco de dados)
 * Esta é a conversão CRÍTICA para salvar no banco
 */
export function mapOfficialRoleToCoreRole(officialRole: OfficialRoleType): CoreRoleType {
  const mapping: Record<OfficialRoleType, CoreRoleType> = {
    'superadmin': 'superadmin',
    'admin_grupo': 'admin',
    'gerente_geral': 'manager',        // Todos os gerentes mapeiam para 'manager'
    'gerente_comercial': 'manager',
    'gerente_financeiro': 'manager',
    'gerente_marketing': 'manager',
    'gerente_rh': 'manager',
    'gerente_producao': 'manager',
    'gerente_logistica': 'manager',
    'vendedor': 'user',                 // Vendedor mapeia para 'user' — permissões vêm do ModuleAccessConfigModal
    'colaborador': 'user'
  };
  
  return mapping[officialRole];
}

/**
 * Mapeia core roles (banco) para roles oficiais (frontend)
 * Para leitura do banco e exibição no frontend
 */
export function mapCoreRoleToOfficialRole(coreRole: CoreRoleType): OfficialRoleType {
  const mapping: Record<CoreRoleType, OfficialRoleType> = {
    'superadmin': 'superadmin',
    'admin': 'admin_grupo',
    'manager': 'gerente_comercial', // Padrão para manager (pode ser qualquer gerente)
    'user': 'colaborador'
  };
  
  return mapping[coreRole];
}

/**
 * Mapeia roles antigas para as oficiais
 * (para retrocompatibilidade com dados antigos no banco)
 */
export function mapLegacyRoleToOfficial(legacyRole: string): OfficialRoleType {
  const mapping: Record<string, OfficialRoleType> = {
    // Core roles antigas -> oficiais
    'admin': 'admin_grupo',
    'supervisor': 'gerente_geral',
    'vendedor': 'vendedor', // agora vendedor tem role própria
    'marketing': 'gerente_marketing',
    'parceiro': 'colaborador',
    'indicador': 'colaborador',
    
    // Outras variações antigas
    'diretoria_loja': 'admin_grupo',
    'diretoria_madereira': 'admin_grupo',
    'gerente_operacoes': 'gerente_geral',
    'comercial': 'gerente_comercial',
    'estoque': 'gerente_logistica',
    'producao': 'gerente_producao',
    'logistica': 'gerente_logistica'
  };
  
  // Se já é uma role oficial, retornar como está
  if (isValidRole(legacyRole)) {
    return legacyRole;
  }
  
  // Se tem mapeamento, usar; senão, retornar colaborador como padrão
  return mapping[legacyRole] || 'colaborador';
}
