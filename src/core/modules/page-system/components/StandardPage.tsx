// import React from 'react'; // React 17+ JSX transform handles this
import PageContainer from './PageContainer';
import { PageHeader } from './PageHeader';
import { PageContent } from './PageContent';
import { LoadingState } from './LoadingStates';
import { ErrorState } from './ErrorStates';
import { EmptyState } from './EmptyStates';
import { CompactPage } from './CompactPage';
import type { StandardPageProps } from '../types';

// Tipos movidos para ../types/index.ts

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
  // Se variant for "compact", usar CompactPage
  if (variant === 'compact') {
    return (
      <CompactPage
        header={showHeader ? header : undefined}
        content={content}
        loading={loading}
        error={error}
        empty={empty}
        className={content.className}
        containerClassName={container.className}
      >
        {children}
      </CompactPage>
    );
  }
  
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
      container: { className: "mx-4" },
      content: {},
      filtersProps: {
        className: "bg-background dark:bg-background dark:bg-gray-800 border-b border-gray-100 dark:border-gray-600 px-6 py-4",
        padding: false
      }
    },
    fullscreen: {
      container: { fullHeight: true, className: "mx-4" },
      content: { padding: false, className: "overflow-hidden" },
      filtersProps: {
        className: "bg-background dark:bg-background dark:bg-gray-800 border-b border-gray-100 dark:border-gray-600 px-6 py-4",
        padding: false
      }
    },
    dashboard: {
      container: { className: "mx-4" },
      content: { className: "space-y-6" },
      filtersProps: {
        className: "bg-card/50 dark:bg-card/30 dark:bg-gray-800/50 backdrop-blur-sm border-b border-gray-200/50 dark:border-gray-700/50 px-6 py-4",
        padding: false
      }
    },
    live: {
      container: { fullHeight: false, fixedViewportHeight: true, className: "mx-4" },
      content: { padding: false, className: "min-h-0 flex flex-col", overflow: 'hidden' as const, flex: 'expand' as const },
      filtersProps: {
        className: "bg-background dark:bg-background dark:bg-gray-800 border-b border-gray-100 dark:border-gray-600 px-6 py-4",
        padding: false
      }
    },
    data: {
      container: { fullHeight: true, className: "mx-4" },
      content: { padding: true, className: "space-y-4" },
      filtersProps: {
        className: "bg-background dark:bg-background dark:bg-gray-800 border-b border-border/60 dark:border-border/40 dark:border-gray-600 px-6 py-4",
        padding: false
      }
    },
    settings: {
      container: { className: "mx-4" },
      content: { padding: true, className: "space-y-8" },
      filtersProps: {
        className: "bg-background dark:bg-background dark:bg-gray-800 border-b border-border/60 dark:border-border/40 dark:border-gray-600 px-6 py-4",
        padding: false
      }
    },
    analytics: {
      container: { className: "mx-4" },
      content: { padding: true, className: "space-y-6" },
      filtersProps: {
        className: "bg-background dark:bg-background dark:bg-gray-800 border-b border-border/60 dark:border-border/40 dark:border-gray-600 px-6 py-4",
        padding: false
      }
    },
    form: {
      container: { className: "mx-4" },
      content: { padding: true, className: "max-w-4xl mx-auto space-y-6" },
      filtersProps: {
        className: "bg-background dark:bg-background dark:bg-gray-800 border-b border-border/60 dark:border-border/40 dark:border-gray-600 px-6 py-4",
        padding: false
      }
    },
    table: {
      container: { className: "mx-4" },
      content: { padding: false, className: "overflow-hidden" },
      filtersProps: {
        className: "bg-background dark:bg-background dark:bg-gray-800 border-b border-border/60 dark:border-border/40 dark:border-gray-600 px-6 py-4",
        padding: false
      }
    },
    chat: {
      container: { fullHeight: true, className: "mx-4" },
      content: { padding: false, className: "overflow-hidden min-h-0 flex flex-col" },
      filtersProps: {
        className: "bg-background dark:bg-background dark:bg-gray-800 border-b border-border/60 dark:border-border/40 dark:border-gray-600 px-6 py-4",
        padding: false
      }
    },
    reports: {
      container: { className: "mx-4" },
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
