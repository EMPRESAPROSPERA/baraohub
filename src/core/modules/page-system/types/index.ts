import React from 'react';

// ============================================================================
// CORE PAGE TYPES
// ============================================================================

export interface PageContainerProps {
  /** Usa altura total da viewport */
  fullHeight?: boolean;
  /** Usa altura fixa calculada (viewport - header geral) */
  fixedViewportHeight?: boolean;
  /** Classes CSS adicionais */
  className?: string;
  /** Conteúdo */
  children: React.ReactNode;
}

export interface PageHeaderProps {
  /** Título principal da página */
  title: string;
  /** Descrição/subtítulo da página */
  description?: string;
  /** Elementos para o lado direito do header (botões, ações, etc.) */
  actions?: React.ReactNode;
  /** Classe CSS adicional para personalização */
  className?: string;
}

export interface PageContentProps {
  /** Conteúdo da área principal */
  children: React.ReactNode;
  /** Se true, adiciona padding interno */
  padding?: boolean;
  /** Classe CSS adicional para personalização */
  className?: string;
  /** Controla o comportamento de overflow (padrão: 'auto') */
  overflow?: 'auto' | 'hidden' | 'visible';
  /** Controla se deve ocupar todo espaço (flex-1) ou se ajustar ao conteúdo */
  flex?: 'expand' | 'fit-content';
}

// ============================================================================
// STANDARD PAGE TYPES
// ============================================================================

export type PageVariant = 
  | 'default' 
  | 'fullscreen' 
  | 'dashboard' 
  | 'live' 
  | 'data' 
  | 'settings' 
  | 'analytics' 
  | 'form' 
  | 'table' 
  | 'chat' 
  | 'reports'
  | 'compact';

export interface StandardPageProps {
  /** Props do header da página */
  header: PageHeaderProps;
  /** Props do container da página */
  container?: Partial<PageContainerProps>;
  /** Props do conteúdo da página */
  content?: Partial<PageContentProps>;
  /** Seção de filtros/controles abaixo do header */
  filters?: React.ReactNode;
  /** Props para a seção de filtros */
  filtersProps?: {
    className?: string;
    padding?: boolean;
  };
  /** Se deve renderizar header (padrão: true) */
  showHeader?: boolean;
  /** Layout variant para casos especiais */
  variant?: PageVariant;
  /** Estados automáticos da página */
  loading?: boolean;
  error?: string | Error | null;
  empty?: boolean;
  /** Configurações para estados automáticos */
  loadingProps?: Partial<LoadingStateProps>;
  errorProps?: Partial<ErrorStateProps>;
  emptyProps?: Partial<EmptyStateProps>;
  /** Conteúdo da página */
  children: React.ReactNode;
}

// ============================================================================
// STATE COMPONENT TYPES
// ============================================================================

export type LoadingVariant = 'default' | 'dashboard' | 'table' | 'form' | 'analytics' | 'cards';

export interface LoadingStateProps {
  variant?: LoadingVariant;
  rows?: number;
  columns?: number;
  showHeader?: boolean;
  className?: string;
}

export type ErrorVariant = 'network' | 'permission' | 'notfound' | 'server' | 'timeout' | 'generic';

export interface ErrorStateProps {
  variant?: ErrorVariant;
  title?: string;
  message?: string;
  onRetry?: () => void;
  onGoBack?: () => void;
  onGoHome?: () => void;
  showActions?: boolean;
  className?: string;
}

export type EmptyVariant = 
  | 'nodata' 
  | 'search' 
  | 'filter' 
  | 'create' 
  | 'inbox' 
  | 'cart' 
  | 'messages' 
  | 'events' 
  | 'leads' 
  | 'metrics';

export interface EmptyStateProps {
  variant?: EmptyVariant;
  title?: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  showAction?: boolean;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

// ============================================================================
// GRID & LAYOUT TYPES
// ============================================================================

export type GridSpan = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
export type GridAlign = 'start' | 'center' | 'end' | 'stretch';
export type GridJustify = 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly';
export type GridGap = 'none' | 'sm' | 'md' | 'lg' | 'xl';
export type GridPadding = 'none' | 'sm' | 'md' | 'lg' | 'xl';

export interface GridProps {
  children: React.ReactNode;
  className?: string;
  gap?: GridGap;
  padding?: GridPadding;
  align?: GridAlign;
  justify?: GridJustify;
  span?: GridSpan;
  spanSm?: GridSpan;
  spanMd?: GridSpan;
  spanLg?: GridSpan;
  spanXl?: GridSpan;
}

// ============================================================================
// CONTENT PAGE TYPES
// ============================================================================

export type ContentPadding = 'none' | 'sm' | 'md' | 'lg';

export interface ContentPageProps {
  children: React.ReactNode;
  className?: string;
  padding?: ContentPadding;
}

export interface ContentSectionProps {
  title?: string;
  description?: string;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export interface ContentCardProps {
  title?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

// ============================================================================
// SIDEBAR TYPES
// ============================================================================

export type SidebarSide = 'left' | 'right';
export type SidebarSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';

export interface SidebarProps {
  /** Se o sidebar está aberto */
  isOpen: boolean;
  /** Função para fechar o sidebar */
  onClose: () => void;
  /** Lado onde o sidebar aparece */
  side?: SidebarSide;
  /** Tamanho do sidebar */
  size?: SidebarSize;
  /** Título do sidebar */
  title?: string;
  /** Descrição do sidebar */
  description?: string;
  /** Ações no header (botões, etc.) */
  headerActions?: React.ReactNode;
  /** Conteúdo do sidebar */
  children: React.ReactNode;
  /** Classe CSS adicional */
  className?: string;
  /** Se deve mostrar o header */
  showHeader?: boolean;
  /** Props adicionais para o SheetContent */
  sheetProps?: Record<string, unknown>;
  /** Footer fixo na parte inferior (fora da área de scroll) */
  footer?: React.ReactNode;
}

export interface UseSidebarReturn {
  /** Se o sidebar está aberto */
  isOpen: boolean;
  /** Abre o sidebar */
  open: () => void;
  /** Fecha o sidebar */
  close: () => void;
  /** Alterna o estado do sidebar */
  toggle: () => void;
  /** Define o estado do sidebar */
  setOpen: (open: boolean) => void;
}

// ============================================================================
// CONTENT MENU TYPES
// ============================================================================

export interface ContentMenuItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  component: React.ComponentType<unknown>;
  description?: string;
  badge?: string;
  children?: ContentMenuItem[];
}

export type MenuVariant = 'sidebar' | 'tabs' | 'cards';
export type MenuLayout = 'horizontal' | 'vertical';
export type MenuWidth = 'sm' | 'md' | 'lg';

export interface ContentMenuProps {
  items: ContentMenuItem[];
  defaultSelected?: string;
  menuVariant?: MenuVariant;
  layout?: MenuLayout;
  menuWidth?: MenuWidth;
  onSelectionChange?: (itemId: string) => void;
}

// ============================================================================
// HOOK TYPES
// ============================================================================

export type PageConfigType = 'dashboard' | 'data' | 'form' | 'live' | 'analytics' | 'settings';

export interface PageConfig {
  container: Partial<PageContainerProps>;
  content: Partial<PageContentProps>;
  filtersProps: {
    className: string;
    padding: boolean;
  };
}

export interface UsePageConfigOptions {
  container?: Partial<PageContainerProps>;
  content?: Partial<PageContentProps>;
  filtersProps?: Partial<{
    className: string;
    padding: boolean;
  }>;
}
