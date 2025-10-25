import React from 'react';
import type { PageHeaderProps } from '../types';

/**
 * Componente de header padronizado para páginas
 * Segue o padrão visual estabelecido no AtendimentoLive
 */
export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  actions,
  className = ''
}) => {
  return (
    <div className={`flex-shrink-0 bg-background dark:bg-background dark:bg-gray-800 border-b border-gray-100 dark:border-gray-600 px-6 py-4 shadow-inner rounded-t-2xl ${className}`}>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-foreground dark:text-foreground dark:text-white">
            {title}
          </h1>
          {description && (
            <p className="text-xs text-muted-foreground">
              {description}
            </p>
          )}
        </div>
        {actions && (
          <div className="flex items-center gap-2">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
};

export default PageHeader;
