import { useMemo } from 'react';

export type PageType = 
  | 'dashboard'    // Páginas de dashboard com métricas
  | 'data'         // Páginas com tabelas e dados
  | 'form'         // Páginas de formulários
  | 'live'         // Páginas em tempo real (chat, etc)
  | 'analytics'    // Páginas de análise e relatórios
  | 'settings'     // Páginas de configurações
  | 'custom';      // Layout totalmente customizado

export interface PageConfig {
  container: {
    fullHeight?: boolean;
    className?: string;
  };
  header: {
    className?: string;
    showDivider?: boolean;
  };
  content: {
    padding?: boolean;
    className?: string;
    maxWidth?: string;
  };
  filters?: {
    className?: string;
    padding?: boolean;
    position?: 'header' | 'separate' | 'inline';
  };
}

/**
 * Hook para gerenciar configurações de página baseadas no tipo
 * 
 * @param pageType - Tipo da página
 * @param customConfig - Configurações customizadas para sobrescrever
 * @returns Configuração completa da página
 * 
 * @example
 * ```tsx
 * const config = usePageConfig('dashboard', {
 *   content: { maxWidth: '1200px' }
 * });
 * 
 * <StandardPage
 *   container={config.container}
 *   content={config.content}
 *   {...otherProps}
 * />
 * ```
 */
export function usePageConfig(
  pageType: PageType,
  customConfig: Partial<PageConfig> = {}
): PageConfig {
  return useMemo(() => {
    const baseConfigs: Record<PageType, PageConfig> = {
      dashboard: {
        container: {
          className: 'bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-900 dark:to-blue-900'
        },
        header: {
          className: 'bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm',
          showDivider: true
        },
        content: {
          padding: true,
          className: 'space-y-6',
          maxWidth: '1400px'
        },
        filters: {
          className: 'bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm border-b',
          padding: true,
          position: 'separate'
        }
      },

      data: {
        container: {
          fullHeight: true
        },
        header: {
          showDivider: true
        },
        content: {
          padding: true,
          className: 'space-y-4'
        },
        filters: {
          className: 'bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-600',
          padding: true,
          position: 'separate'
        }
      },

      form: {
        container: {},
        header: {
          showDivider: true
        },
        content: {
          padding: true,
          className: 'max-w-4xl mx-auto',
          maxWidth: '800px'
        }
      },

      live: {
        container: {
          fullHeight: true,
          className: 'overflow-hidden'
        },
        header: {
          showDivider: false
        },
        content: {
          padding: false,
          className: 'overflow-hidden min-h-0'
        }
      },

      analytics: {
        container: {
          className: 'bg-gradient-to-br from-slate-100 via-blue-50 to-indigo-100 dark:from-slate-900 dark:via-blue-900 dark:to-indigo-900'
        },
        header: {
          className: 'bg-white/70 dark:bg-gray-800/70 backdrop-blur-md',
          showDivider: true
        },
        content: {
          padding: true,
          className: 'space-y-6'
        },
        filters: {
          className: 'bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm border-b',
          padding: true,
          position: 'separate'
        }
      },

      settings: {
        container: {},
        header: {
          showDivider: true
        },
        content: {
          padding: true,
          className: 'max-w-6xl mx-auto space-y-8',
          maxWidth: '1000px'
        }
      },

      custom: {
        container: {},
        header: {},
        content: {
          padding: false
        }
      }
    };

    const baseConfig = baseConfigs[pageType];
    
    // Deep merge das configurações
    return {
      container: { ...baseConfig.container, ...customConfig.container },
      header: { ...baseConfig.header, ...customConfig.header },
      content: { ...baseConfig.content, ...customConfig.content },
      filters: { ...baseConfig.filters, ...customConfig.filters }
    };
  }, [pageType, customConfig]);
}

/**
 * Hook para configurações específicas de altura baseadas no layout
 */
export function usePageHeight(variant: 'full' | 'auto' | 'calculated', headerHeight = '4rem') {
  return useMemo(() => {
    switch (variant) {
      case 'full':
        return { height: '100vh' };
      case 'calculated':
        return { height: `calc(100vh - ${headerHeight})` };
      case 'auto':
      default:
        return { minHeight: '100vh' };
    }
  }, [variant, headerHeight]);
}

export default usePageConfig;
