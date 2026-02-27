import React from 'react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/core/ui/library/sheet";
import type { SidebarProps } from '../types';

/**
 * Componente Sidebar reutilizável baseado no padrão dos indicadores
 * Usa o Sheet do shadcn/ui para criar uma barra lateral que desliza
 */
export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onClose,
  side = 'right',
  size = 'lg',
  title,
  description,
  headerActions,
  children,
  className = '',
  showHeader = true,
  sheetProps = {},
  footer
}) => {
  // Mapeamento dos tamanhos para classes CSS
  const sizeClasses = {
    sm: 'w-80 max-w-80',
    md: 'w-96 max-w-96', 
    lg: 'w-full max-w-2xl',
    xl: 'w-full max-w-4xl',
    full: 'w-full max-w-none'
  };

  // Classe base para o tema escuro padrão
  const baseClasses = 'bg-slate-900 border-slate-700';

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent 
        side={side} 
        className={`${sizeClasses[size]} ${baseClasses} ${className} pt-6 pb-6 pl-6 pr-0 flex flex-col`}
        {...sheetProps}
      >
        {showHeader && (title || description || headerActions) && (
          <SheetHeader className="border-b border-slate-700 pb-4 flex-shrink-0 mr-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                {title && (
                  <SheetTitle className="text-slate-100">
                    {title}
                  </SheetTitle>
                )}
                {description && (
                  <SheetDescription className="text-slate-400 mt-1">
                    {description}
                  </SheetDescription>
                )}
              </div>
              {headerActions && (
                <div className="flex items-center gap-2 ml-4">
                  {headerActions}
                </div>
              )}
            </div>
          </SheetHeader>
        )}

        <div className={`${showHeader ? '' : ''} flex-1 overflow-auto pr-6`}>
          {children}
        </div>

        {footer && (
          <div className="border-t border-slate-700/50 p-3 bg-slate-800/50 rounded-b-lg flex-shrink-0 mr-6">
            {footer}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
};

export default Sidebar;

