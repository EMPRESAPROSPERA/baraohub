import React from 'react';
import type { PageContentProps } from '../types';

// Re-export do tipo para componentes externos
export type { PageContentProps };

/**
 * Componente de conteúdo padronizado para páginas
 * Área scrollável que ocupa o espaço restante da página
 */
export const PageContent: React.FC<PageContentProps> = ({
  children,
  padding = true,
  className = '',
  overflow = 'auto',
  flex = 'expand'
}) => {
  const paddingClass = padding ? 'p-6' : '';
  const overflowClass = overflow === 'auto' ? 'overflow-auto' : 
                       overflow === 'hidden' ? 'overflow-hidden' : 
                       'overflow-visible';
  const flexClass = flex === 'expand' ? 'flex-1' : 'flex-none';
  
  return (
    <div className={`${flexClass} ${overflowClass} ${paddingClass} rounded-b-2xl ${className}`}>
      {children}
    </div>
  );
};

export default PageContent;
