/**
 * Typography System - Design Tokens
 * Sistema de tipografia otimizado com variantes compactas e padrão
 */

export const TYPOGRAPHY = {
  // Compact Text Sizes (otimizado para máximo aproveitamento de espaço)
  compact: {
    // Títulos
    pageTitle: 'text-lg',           // Título de página
    sectionTitle: 'text-base',      // Título de seção
    cardTitle: 'text-xs',           // Título de card/coluna
    
    // Textos
    body: 'text-sm',                // Texto padrão
    small: 'text-xs',               // Texto pequeno
    tiny: 'text-[10px]',            // Texto muito pequeno
    
    // Labels e badges
    label: 'text-xs',
    badge: 'text-[10px]',
    
    // Font weights
    fontSemibold: 'font-semibold',
    fontBold: 'font-bold',
    fontMedium: 'font-medium'
  },
  
  // Default Text Sizes (padrão original)
  default: {
    // Títulos
    pageTitle: 'text-2xl',
    sectionTitle: 'text-xl',
    cardTitle: 'text-sm',
    
    // Textos
    body: 'text-base',
    small: 'text-sm',
    tiny: 'text-xs',
    
    // Labels e badges
    label: 'text-sm',
    badge: 'text-xs',
    
    // Font weights
    fontSemibold: 'font-semibold',
    fontBold: 'font-bold',
    fontMedium: 'font-medium'
  }
} as const;

export const ICON_SIZES = {
  // Compact Icon Sizes
  compact: {
    xs: 'h-2.5 w-2.5',
    sm: 'h-3 w-3',
    md: 'h-3.5 w-3.5',
    lg: 'h-4 w-4'
  },
  
  // Default Icon Sizes
  default: {
    xs: 'h-3 w-3',
    sm: 'h-4 w-4',
    md: 'h-5 w-5',
    lg: 'h-6 w-6'
  }
} as const;

// Helper para obter tamanhos de texto
export const getTextSize = (variant: 'compact' | 'default' = 'default') => TYPOGRAPHY[variant];

// Helper para obter tamanhos de ícones
export const getIconSize = (variant: 'compact' | 'default' = 'default') => ICON_SIZES[variant];

