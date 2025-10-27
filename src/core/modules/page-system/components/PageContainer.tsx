import React from 'react';
import type { PageContainerProps } from '../types';
import { useViewportHeight } from '../hooks/useViewportHeight';

// Re-export do tipo para componentes externos
export type { PageContainerProps };

/**
 * Componente container padronizado para páginas
 * Segue o padrão de layout estabelecido no sistema
 */
export const PageContainer: React.FC<PageContainerProps> = ({
  children,
  fullHeight = true,
  fixedViewportHeight = false,
  className = ''
}) => {
  const availableHeight = useViewportHeight();
  
  let heightStyle: React.CSSProperties = {};
  let heightClass = '';
  
  if (fixedViewportHeight) {
    // Usa altura fixa calculada (viewport - header geral)
    heightStyle = { height: availableHeight };
  } else {
    // Usa classes CSS tradicionais
    heightClass = fullHeight ? 'h-screen' : 'min-h-screen';
  }
  
  return (
    <div 
      className={`${heightClass} flex flex-col bg-background mb-2 rounded-2xl ${className}`}
      style={heightStyle}
    >
      {children}
    </div>
  );
};

export default PageContainer;
