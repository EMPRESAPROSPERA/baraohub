import React from 'react';

export interface PageHeaderProps {
  /** Título principal da página */
  title: string;
  /** Descrição/subtítulo da página */
  description?: string;
  /** Elementos para o lado direito do header (botões, ações, etc.) */
  actions?: React.ReactNode;
  /** Classe CSS adicional para personalização */
  className?: string;
  /** Ícone opcional para o header */
  icon?: React.ElementType;
}

/**
 * Componente de header padronizado para páginas
 * Segue o padrão visual estabelecido no AtendimentoLive
 */
export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  actions,
  className = '',
  icon: Icon
}) => {
  return (
    <div className={`flex-shrink-0 bg-background dark:bg-background dark:bg-gray-800 border-b border-gray-100 dark:border-gray-600 px-6 py-4 shadow-inner ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-start gap-3">
          {Icon && (
            <div className="p-2 bg-primary/10 rounded-lg mt-1">
              <Icon className="w-5 h-5 text-primary" />
            </div>
          )}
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
