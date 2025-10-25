/**
 * Spacing System - Design Tokens
 * Sistema de espaçamento otimizado com variantes compactas e padrão
 */

export const SPACING = {
  // Compact Spacing (otimizado para máximo aproveitamento de espaço)
  compact: {
    // Padding
    padding: {
      container: 'p-4',           // Container principal
      page: 'p-4',                // Página
      card: 'px-2 py-2',          // Card content
      cardHeader: 'py-2 px-3 pb-1.5', // Card header
      header: 'px-6 py-4',        // Page header
      section: 'px-3 py-2',       // Seção
      button: 'px-3 py-1.5',      // Botão padrão
      buttonSm: 'px-2 py-1',      // Botão pequeno
      buttonLg: 'px-4 py-2',      // Botão grande
      badge: 'px-1.5 py-0.5',     // Badge
      addButton: 'p-1.5',         // Botão de adicionar
    },
    
    // Margins
    margin: {
      page: 'mx-4 mb-2',          // Margens de página
      section: 'mb-2',            // Seção
      header: 'mb-2',             // Header
      element: 'mb-3',            // Elemento
      tabsList: 'mb-3',           // Lista de tabs
    },
    
    // Gaps
    gap: {
      xs: 'gap-1',
      sm: 'gap-1.5',
      md: 'gap-2',
      lg: 'gap-3',
      xl: 'gap-4',
      header: 'gap-1.5',          // Gap no header
      elements: 'gap-2',          // Gap entre elementos
      container: 'gap-3',         // Gap do container
    },
    
    // Space-y
    spaceY: {
      xs: 'space-y-1',
      sm: 'space-y-1.5',
      md: 'space-y-2',
      lg: 'space-y-4',
      xl: 'space-y-6',
      cards: 'space-y-2',         // Entre cards
    }
  },
  
  // Default Spacing (padrão original)
  default: {
    // Padding
    padding: {
      container: 'p-6',
      page: 'p-6',
      card: 'p-4',
      cardHeader: 'p-4 pb-3',
      header: 'px-6 py-6',
      section: 'px-4 py-3',
      button: 'px-4 py-2',
      buttonSm: 'px-3 py-1.5',
      buttonLg: 'px-6 py-3',
      badge: 'px-2 py-1',
      addButton: 'p-2',
    },
    
    // Margins
    margin: {
      page: 'mx-6 mb-6',
      section: 'mb-4',
      header: 'mb-4',
      element: 'mb-6',
      tabsList: 'mb-6',
    },
    
    // Gaps
    gap: {
      xs: 'gap-1',
      sm: 'gap-2',
      md: 'gap-3',
      lg: 'gap-4',
      xl: 'gap-6',
      header: 'gap-3',
      elements: 'gap-4',
      container: 'gap-6',
    },
    
    // Space-y
    spaceY: {
      xs: 'space-y-2',
      sm: 'space-y-3',
      md: 'space-y-4',
      lg: 'space-y-6',
      xl: 'space-y-8',
      cards: 'space-y-3',
    }
  }
} as const;

// Helper para obter espaçamento
export const getSpacing = (variant: 'compact' | 'default' = 'default') => SPACING[variant];

