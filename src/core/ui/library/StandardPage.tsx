import React from 'react';
import { PageContainer, PageContainerProps } from '@/core/modules/page-system/components/PageContainer';
import { PageHeader, PageHeaderProps } from './PageHeader';
import { PageContent, PageContentProps } from '@/core/modules/page-system/components/PageContent';
import { LoadingState, type LoadingStateProps } from '@/core/modules/page-system/components/LoadingStates';
import { ErrorState, type ErrorStateProps } from '@/core/modules/page-system/components/ErrorStates';
import { EmptyState, type EmptyStateProps } from '@/core/modules/page-system/components/EmptyStates';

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
  variant?: 'default' | 'fullscreen' | 'dashboard' | 'live' | 'data' | 'settings' | 'analytics' | 'form' | 'table' | 'chat' | 'reports';
  /** Estados automáticos da página */
  loading?: boolean;
  error?: string | Error | null;
  empty?: boolean;
  /** Configurações para estados automáticos */
  loadingProps?: {
    variant?: 'default' | 'dashboard' | 'table' | 'form' | 'analytics' | 'cards';
    rows?: number;
    columns?: number;
  };
  errorProps?: {
    variant?: 'network' | 'permission' | 'notfound' | 'server' | 'timeout' | 'generic';
    onRetry?: () => void;
    onGoBack?: () => void;
    onGoHome?: () => void;
  };
  emptyProps?: {
    variant?: 'nodata' | 'search' | 'filter' | 'create' | 'inbox' | 'cart' | 'messages' | 'events' | 'leads' | 'metrics';
    onAction?: () => void;
    actionLabel?: string;
  };
  /** Conteúdo da página */
  children: React.ReactNode;
}

/**
 * Componente de página padronizada
 * Combina PageContainer, PageHeader e PageContent em uma estrutura completa
 * 
 * @example
 * ```tsx
 * <StandardPage
 *   header={{
 *     title: "Minha Página",
 *     description: "Descrição da página",
 *     actions: <Button>Ação</Button>
 *   }}
 *   filters={<FilterComponent />}
 *   variant="dashboard"
 * >
 *   <div>Conteúdo da página aqui</div>
 * </StandardPage>
 * ```
 */
export const StandardPage: React.FC<StandardPageProps> = ({
  header,
  container = {},
  content = {},
  filters,
  filtersProps = {},
  showHeader = true,
  variant = 'default',
  loading = false,
  error = null,
  empty = false,
  loadingProps = {},
  errorProps = {},
  emptyProps = {},
  children
}) => {
  // Configurações específicas por variant
  const variantConfig = getVariantConfig(variant);
  
  // Verificação de segurança
  if (!variantConfig) {
    console.error(`Variant "${variant}" não encontrado. Usando configuração padrão.`);
    const defaultConfig = getVariantConfig('default');
    return (
      <PageContainer {...container}>
        {showHeader && <PageHeader {...header} />}
        <PageContent {...content}>
          {children}
        </PageContent>
      </PageContainer>
    );
  }
  
  // Merge das configurações
  const mergedContainer = { ...variantConfig.container, ...container };
  const mergedContent = { ...variantConfig.content, ...content };
  const mergedFiltersProps = { ...variantConfig.filtersProps, ...filtersProps };

  // Renderização do conteúdo baseado no estado
  const renderContent = () => {
    if (loading) {
      const loadingVariant = loadingProps.variant || 
        (variant === 'dashboard' ? 'dashboard' : 
         variant === 'analytics' ? 'analytics' : 
         variant === 'form' ? 'form' : 
         variant === 'table' ? 'table' : 'default');
      return <LoadingState variant={loadingVariant} {...loadingProps} />;
    }
    
    if (error) {
      const errorMessage = error instanceof Error ? error.message : error;
      return (
        <ErrorState 
          variant={errorProps.variant || 'generic'} 
          message={errorMessage}
          {...errorProps} 
        />
      );
    }
    
    if (empty) {
      return <EmptyState variant={emptyProps.variant || 'nodata'} {...emptyProps} />;
    }
    
    return children;
  };

  return (
    <PageContainer {...mergedContainer}>
      {showHeader && <PageHeader {...header} />}
      
      {filters && (
        <div className={mergedFiltersProps.className}>
          {mergedFiltersProps.padding ? (
            <div className="px-6 py-4">
              {filters}
            </div>
          ) : (
            filters
          )}
        </div>
      )}
      
      <PageContent {...mergedContent}>
        {renderContent()}
      </PageContent>
    </PageContainer>
  );
};

// Configurações específicas para cada variant
function getVariantConfig(variant: StandardPageProps['variant']) {
  const configs = {
    default: {
      container: {},
      content: {},
      filtersProps: {
        className: "bg-background dark:bg-background dark:bg-gray-800 border-b border-gray-100 dark:border-gray-600 px-6 py-4",
        padding: false
      }
    },
    fullscreen: {
      container: { fullHeight: true },
      content: { padding: false, className: "overflow-hidden" },
      filtersProps: {
        className: "bg-background dark:bg-background dark:bg-gray-800 border-b border-gray-100 dark:border-gray-600 px-6 py-4",
        padding: false
      }
    },
    dashboard: {
      container: {},
      content: { className: "space-y-6" },
      filtersProps: {
        className: "bg-card/50 dark:bg-card/30 dark:bg-gray-800/50 backdrop-blur-sm border-b border-gray-200/50 dark:border-gray-700/50 px-6 py-4",
        padding: false
      }
    },
    live: {
      container: { fullHeight: true },
      content: { padding: false, className: "overflow-hidden min-h-0" },
      filtersProps: {
        className: "bg-background dark:bg-background dark:bg-gray-800 border-b border-gray-100 dark:border-gray-600 px-6 py-4",
        padding: false
      }
    },
    data: {
      container: { fullHeight: true },
      content: { padding: true, className: "space-y-4" },
      filtersProps: {
        className: "bg-background dark:bg-background dark:bg-gray-800 border-b border-border/60 dark:border-border/40 dark:border-gray-600 px-6 py-4",
        padding: false
      }
    },
    settings: {
      container: {},
      content: { padding: true, className: "space-y-8" },
      filtersProps: {
        className: "bg-background dark:bg-background dark:bg-gray-800 border-b border-border/60 dark:border-border/40 dark:border-gray-600 px-6 py-4",
        padding: false
      }
    },
    analytics: {
      container: {},
      content: { padding: true, className: "space-y-6" },
      filtersProps: {
        className: "bg-background dark:bg-background dark:bg-gray-800 border-b border-border/60 dark:border-border/40 dark:border-gray-600 px-6 py-4",
        padding: false
      }
    },
    form: {
      container: {},
      content: { padding: true, className: "max-w-4xl mx-auto space-y-6" },
      filtersProps: {
        className: "bg-background dark:bg-background dark:bg-gray-800 border-b border-border/60 dark:border-border/40 dark:border-gray-600 px-6 py-4",
        padding: false
      }
    },
    table: {
      container: {},
      content: { padding: false, className: "overflow-hidden" },
      filtersProps: {
        className: "bg-background dark:bg-background dark:bg-gray-800 border-b border-border/60 dark:border-border/40 dark:border-gray-600 px-6 py-4",
        padding: false
      }
    },
    chat: {
      container: { fullHeight: true },
      content: { padding: false, className: "overflow-hidden min-h-0 flex flex-col" },
      filtersProps: {
        className: "bg-background dark:bg-background dark:bg-gray-800 border-b border-border/60 dark:border-border/40 dark:border-gray-600 px-6 py-4",
        padding: false
      }
    },
    reports: {
      container: {},
      content: { padding: true, className: "space-y-8" },
      filtersProps: {
        className: "bg-card/50 dark:bg-card/30 dark:bg-gray-800/50 backdrop-blur-sm border-b border-gray-200/50 dark:border-gray-700/50 px-6 py-4",
        padding: false
      }
    }
  };

  return configs[variant || 'default'];
}

export default StandardPage;
