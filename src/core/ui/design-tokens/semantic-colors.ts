/**
 * Semantic Colors - Design Tokens
 * Cores semânticas para diferentes contextos e estados
 * Criado: 04/12/2025
 * 
 * Unifica cores do sistema com cores específicas dos módulos (ex: Atendimento)
 */

// =====================================================
// CORES SEMÂNTICAS - ESTADOS GERAIS
// =====================================================

export const SEMANTIC_COLORS = {
  // Status de sucesso/erro/aviso
  status: {
    success: {
      base: 'hsl(142 76% 36%)',
      light: 'hsl(142 76% 36% / 0.1)',
      dark: 'hsl(142 76% 30%)',
      foreground: 'hsl(0 0% 100%)',
      text: 'hsl(142 76% 36%)',
    },
    warning: {
      base: 'hsl(45 93% 47%)',
      light: 'hsl(45 93% 47% / 0.1)',
      dark: 'hsl(45 93% 40%)',
      foreground: 'hsl(0 0% 0%)',
      text: 'hsl(45 93% 40%)',
    },
    danger: {
      base: 'hsl(0 84% 60%)',
      light: 'hsl(0 84% 60% / 0.1)',
      dark: 'hsl(0 84% 50%)',
      foreground: 'hsl(0 0% 100%)',
      text: 'hsl(0 84% 60%)',
    },
    info: {
      base: 'hsl(217 91% 60%)',
      light: 'hsl(217 91% 60% / 0.1)',
      dark: 'hsl(217 91% 50%)',
      foreground: 'hsl(0 0% 100%)',
      text: 'hsl(217 91% 60%)',
    },
  },

  // =====================================================
  // CORES DE ATRIBUIÇÃO (Atendimento Live)
  // =====================================================
  assignment: {
    // Conversa atribuída a um atendente
    assigned: {
      base: 'hsl(142 76% 36%)',       // Verde
      light: 'hsl(142 76% 36% / 0.1)', // Verde 10% opacidade
      border: 'hsl(142 76% 36% / 0.3)', // Verde 30% opacidade
      text: 'hsl(142 76% 36%)',
      badge: {
        bg: 'hsl(142 76% 36% / 0.1)',
        text: 'hsl(142 76% 36%)',
        border: 'hsl(142 76% 36% / 0.3)',
      },
      // Modo escuro
      dark: {
        base: 'hsl(142 76% 45%)',
        light: 'hsl(142 76% 36% / 0.2)',
        border: 'hsl(142 76% 36% / 0.4)',
        text: 'hsl(142 76% 50%)',
      }
    },
    
    // Conversa livre (na fila)
    free: {
      base: 'hsl(0 84% 60%)',          // Vermelho
      light: 'hsl(0 84% 60% / 0.1)',   // Vermelho 10% opacidade
      border: 'hsl(0 84% 60% / 0.3)',  // Vermelho 30% opacidade
      text: 'hsl(0 84% 60%)',
      badge: {
        bg: 'hsl(0 84% 60% / 0.1)',
        text: 'hsl(0 84% 60%)',
        border: 'hsl(0 84% 60% / 0.3)',
      },
      // Modo escuro
      dark: {
        base: 'hsl(0 84% 65%)',
        light: 'hsl(0 84% 60% / 0.2)',
        border: 'hsl(0 84% 60% / 0.4)',
        text: 'hsl(0 84% 65%)',
      }
    },
    
    // Conversa pendente
    pending: {
      base: 'hsl(45 93% 47%)',         // Amarelo
      light: 'hsl(45 93% 47% / 0.1)',
      border: 'hsl(45 93% 47% / 0.3)',
      text: 'hsl(45 93% 40%)',
      badge: {
        bg: 'hsl(45 93% 47% / 0.1)',
        text: 'hsl(45 93% 40%)',
        border: 'hsl(45 93% 47% / 0.3)',
      },
    },
  },

  // =====================================================
  // CORES ESPECIAIS (Atendimento)
  // =====================================================
  special: {
    lavender: {
      base: 'hsl(270 60% 70%)',
      light: 'hsl(270 60% 70% / 0.1)',
      text: 'hsl(270 60% 40%)',
      // Usado em: badges de não lidas, destaques
    },
    'pastel-blue': {
      base: 'hsl(210 100% 85%)',
      light: 'hsl(210 100% 95%)',
      text: 'hsl(210 100% 40%)',
      // Usado em: avatares de grupos
    },
    'pastel-green': {
      base: 'hsl(142 100% 85%)',
      light: 'hsl(142 100% 95%)',
      text: 'hsl(142 100% 30%)',
    },
  },

  // =====================================================
  // CORES DE PRIORIDADE
  // =====================================================
  priority: {
    high: {
      base: 'hsl(0 84% 60%)',
      light: 'hsl(0 84% 60% / 0.1)',
      text: 'hsl(0 84% 60%)',
    },
    medium: {
      base: 'hsl(45 93% 47%)',
      light: 'hsl(45 93% 47% / 0.1)',
      text: 'hsl(45 93% 40%)',
    },
    low: {
      base: 'hsl(217 91% 60%)',
      light: 'hsl(217 91% 60% / 0.1)',
      text: 'hsl(217 91% 60%)',
    },
  },
} as const;

// =====================================================
// CLASSES CSS PRÉ-CONFIGURADAS
// =====================================================

export const SEMANTIC_COLOR_CLASSES = {
  status: {
    success: {
      bg: 'bg-green-50 dark:bg-green-950',
      text: 'text-green-700 dark:text-green-400',
      border: 'border-green-200 dark:border-green-800',
      badge: 'bg-green-100 text-green-700 border-green-200 dark:bg-green-950 dark:text-green-400 dark:border-green-800',
    },
    warning: {
      bg: 'bg-yellow-50 dark:bg-yellow-950',
      text: 'text-yellow-700 dark:text-yellow-400',
      border: 'border-yellow-200 dark:border-yellow-800',
      badge: 'bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-950 dark:text-yellow-400 dark:border-yellow-800',
    },
    danger: {
      bg: 'bg-red-50 dark:bg-red-950',
      text: 'text-red-700 dark:text-red-400',
      border: 'border-red-200 dark:border-red-800',
      badge: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-400 dark:border-red-800',
    },
    info: {
      bg: 'bg-blue-50 dark:bg-blue-950',
      text: 'text-blue-700 dark:text-blue-400',
      border: 'border-blue-200 dark:border-blue-800',
      badge: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-400 dark:border-blue-800',
    },
  },

  assignment: {
    assigned: {
      border: 'border-l-4 border-l-green-600 dark:border-l-green-500',
      bg: 'bg-green-50/50 dark:bg-green-950/20',
      badge: 'bg-green-100 text-green-700 border-green-200 dark:bg-green-950 dark:text-green-400 dark:border-green-800',
      hover: 'hover:bg-green-50 dark:hover:bg-green-950/30',
    },
    free: {
      border: 'border-l-4 border-l-red-500 dark:border-l-red-400',
      bg: 'bg-red-50/50 dark:bg-red-950/20',
      badge: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-400 dark:border-red-800',
      hover: 'hover:bg-red-50 dark:hover:bg-red-950/30',
    },
    pending: {
      border: 'border-l-4 border-l-yellow-500 dark:border-l-yellow-400',
      bg: 'bg-yellow-50/50 dark:bg-yellow-950/20',
      badge: 'bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-950 dark:text-yellow-400 dark:border-yellow-800',
      hover: 'hover:bg-yellow-50 dark:hover:bg-yellow-950/30',
    },
  },
} as const;

// =====================================================
// HELPER FUNCTIONS
// =====================================================

/**
 * Obter cor semântica por contexto
 */
export function getSemanticColor(
  context: 'status' | 'assignment' | 'priority' | 'special',
  type: string,
  variant: 'base' | 'light' | 'dark' | 'text' = 'base'
): string {
  const colors = SEMANTIC_COLORS[context];
  if (!colors || !(type in colors)) {
    console.warn(`[SemanticColors] Cor não encontrada: ${context}.${type}`);
    return 'hsl(0 0% 50%)'; // Fallback cinza
  }
  
  const colorSet = colors[type as keyof typeof colors];
  if (typeof colorSet === 'object' && variant in colorSet) {
    return (colorSet as unknown)[variant];
  }
  
  return (colorSet as unknown).base || 'hsl(0 0% 50%)';
}

/**
 * Obter classes CSS por contexto
 */
export function getSemanticClasses(
  context: 'status' | 'assignment',
  type: string,
  element: 'bg' | 'text' | 'border' | 'badge' | 'hover' = 'bg'
): string {
  const classes = SEMANTIC_COLOR_CLASSES[context];
  if (!classes || !(type in classes)) {
    console.warn(`[SemanticColors] Classes não encontradas: ${context}.${type}`);
    return '';
  }
  
  const classSet = classes[type as keyof typeof classes];
  return (classSet as unknown)[element] || '';
}

/**
 * Gerar CSS Variables a partir das cores semânticas
 */
export function generateSemanticCSSVariables(): Record<string, string> {
  const variables: Record<string, string> = {};
  
  // Status
  Object.entries(SEMANTIC_COLORS.status).forEach(([status, colors]) => {
    variables[`--color-${status}`] = colors.base;
    variables[`--color-${status}-light`] = colors.light;
    variables[`--color-${status}-text`] = colors.text;
  });
  
  // Assignment
  Object.entries(SEMANTIC_COLORS.assignment).forEach(([assignment, colors]) => {
    variables[`--color-assignment-${assignment}`] = colors.base;
    variables[`--color-assignment-${assignment}-light`] = colors.light;
    variables[`--color-assignment-${assignment}-text`] = colors.text;
  });
  
  // Special
  Object.entries(SEMANTIC_COLORS.special).forEach(([special, colors]) => {
    variables[`--color-special-${special}`] = colors.base;
    variables[`--color-special-${special}-light`] = colors.light;
    variables[`--color-special-${special}-text`] = colors.text;
  });
  
  return variables;
}

// Exportar CSS variables geradas
export const SEMANTIC_CSS_VARIABLES = generateSemanticCSSVariables();

