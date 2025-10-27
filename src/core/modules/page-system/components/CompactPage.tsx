/**
 * CompactPage Component
 * Página completa otimizada com layout compacto e moderno
 */

import React from 'react';
import { CompactPageHeader, CompactPageHeaderProps } from './CompactPageHeader';
import { CompactPageContent, CompactPageContentProps } from './CompactPageContent';
import { COMPACT_STYLES } from '@/core/ui/design-tokens';
import { LoadingState } from './LoadingStates';
import { ErrorState } from './ErrorStates';
import { EmptyState } from './EmptyStates';

export interface CompactPageProps {
  header?: CompactPageHeaderProps;
  content?: Omit<CompactPageContentProps, 'children'>;
  children: React.ReactNode;
  
  // Estados
  loading?: boolean;
  error?: Error | string | null;
  empty?: boolean;
  
  // Classes customizadas
  className?: string;
  containerClassName?: string;
}

/**
 * Página compacta moderna
 * 
 * @example
 * ```tsx
 * <CompactPage
 *   header={{
 *     title: "CRM Settings",
 *     subtitle: "Gerencie seus funis de vendas",
 *     actions: <Button>Salvar</Button>
 *   }}
 * >
 *   <YourContent />
 * </CompactPage>
 * ```
 */
export const CompactPage: React.FC<CompactPageProps> = ({
  header,
  content = {},
  children,
  loading = false,
  error = null,
  empty = false,
  className = '',
  containerClassName = ''
}) => {
  // Renderizar estados
  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center h-full">
          <LoadingState variant="default" />
        </div>
      );
    }
    
    if (error) {
      return (
        <div className="flex items-center justify-center h-full">
          <ErrorState 
            title="Erro ao carregar"
            message={typeof error === 'string' ? error : error.message}
          />
        </div>
      );
    }
    
    if (empty) {
      return (
        <div className="flex items-center justify-center h-full">
          <EmptyState 
            title="Sem dados"
            message="Não há informações para exibir"
          />
        </div>
      );
    }
    
    return children;
  };

  return (
    <div className={`${COMPACT_STYLES.page.container} ${containerClassName}`}>
      {/* Header */}
      {header && <CompactPageHeader {...header} />}
      
      {/* Content */}
      <CompactPageContent {...content} className={className}>
        {renderContent()}
      </CompactPageContent>
    </div>
  );
};

export default CompactPage;

