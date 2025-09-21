// Application Constants
export const USER_ROLES = {
  SUPERADMIN: 'superadmin',
  ADMIN_GRUPO: 'admin_grupo',
  GERENTE_GERAL: 'gerente_geral',
  GERENTE_RH: 'gerente_rh',
  GERENTE_COMERCIAL: 'gerente_comercial',
  GERENTE_FINANCEIRO: 'gerente_financeiro',
  GERENTE_MARKETING: 'gerente_marketing',
  GERENTE_PRODUCAO: 'gerente_producao',
  GERENTE_LOGISTICA: 'gerente_logistica',
  COLABORADOR: 'colaborador',
} as const;

export const USER_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
} as const;

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    LOGOUT: '/auth/logout',
    REGISTER: '/auth/register',
    REFRESH: '/auth/refresh',
  },
  DASHBOARD: '/dashboard',
  HR: '/hr',
  COMMERCIAL: '/commercial',
  FINANCIAL: '/financial',
  INVENTORY: '/inventory',
  LOGISTICS: '/logistics',
  MARKETING: '/marketing',
  PRODUCTION: '/production',
  SUPPLIERS: '/suppliers',
} as const;

export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  DASHBOARD: '/dashboard',
  MARKETING: '/marketing',
  COMERCIAL: '/comercial',
  FINANCEIRO: '/financeiro',
  ESTOQUE: '/estoque',
  PRODUCAO: '/producao',
  FORNECEDORES: '/fornecedores',
  RH: '/rh',
  LOGISTICA: '/logistica',
  RELATORIOS: '/relatorios',
  CONFIGURACOES: '/configuracoes',
} as const;