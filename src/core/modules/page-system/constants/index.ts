import type { EmptyVariant, ErrorVariant, LoadingVariant, PageVariant } from '../types';

// ============================================================================
// PAGE VARIANTS
// ============================================================================

export const PAGE_VARIANTS: Record<PageVariant, string> = {
  default: 'Página padrão',
  fullscreen: 'Tela cheia',
  dashboard: 'Dashboard e métricas',
  live: 'Tempo real (chat, live)',
  data: 'Dados e relatórios',
  settings: 'Configurações',
  analytics: 'Análises e indicadores',
  form: 'Formulários',
  table: 'Tabelas e listagens',
  chat: 'Chat e mensagens',
  reports: 'Relatórios avançados',
  compact: 'Compacto'
} as const;

// ============================================================================
// STATE VARIANTS
// ============================================================================

export const LOADING_VARIANTS: Record<LoadingVariant, string> = {
  default: 'Carregamento padrão',
  dashboard: 'Carregamento de dashboard',
  table: 'Carregamento de tabela',
  form: 'Carregamento de formulário',
  analytics: 'Carregamento de analytics',
  cards: 'Carregamento de cards'
} as const;

export const ERROR_VARIANTS: Record<ErrorVariant, string> = {
  network: 'Erro de rede',
  permission: 'Erro de permissão',
  notfound: 'Não encontrado',
  server: 'Erro do servidor',
  timeout: 'Tempo limite',
  generic: 'Erro genérico'
} as const;

export const EMPTY_VARIANTS: Record<EmptyVariant, string> = {
  nodata: 'Sem dados',
  search: 'Busca sem resultados',
  filter: 'Filtro sem resultados',
  create: 'Criar primeiro item',
  inbox: 'Caixa de entrada vazia',
  cart: 'Carrinho vazio',
  messages: 'Sem mensagens',
  events: 'Sem eventos',
  leads: 'Sem leads',
  metrics: 'Dados insuficientes'
} as const;

export const STATE_VARIANTS = {
  loading: LOADING_VARIANTS,
  error: ERROR_VARIANTS,
  empty: EMPTY_VARIANTS
} as const;

// ============================================================================
// GRID BREAKPOINTS
// ============================================================================

export const GRID_BREAKPOINTS = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px'
} as const;

// ============================================================================
// DEFAULT CONFIGURATIONS
// ============================================================================

export const DEFAULT_PAGE_CONFIG = {
  container: {
    fullHeight: true
  },
  content: {
    padding: true
  },
  showHeader: true,
  variant: 'default' as PageVariant
} as const;

export const DEFAULT_LOADING_CONFIG = {
  variant: 'default' as LoadingVariant,
  rows: 3,
  columns: 1,
  showHeader: true
} as const;

export const DEFAULT_ERROR_CONFIG = {
  variant: 'generic' as ErrorVariant,
  showActions: true
} as const;

export const DEFAULT_EMPTY_CONFIG = {
  variant: 'nodata' as EmptyVariant,
  showAction: true,
  size: 'md' as const
} as const;
