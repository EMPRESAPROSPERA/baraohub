/**
 * Modular Layout - 100% Genérico e Portável
 * 
 * Layout completo que usa DynamicSidebar e pode ser usado em qualquer projeto.
 * Totalmente configurável e reutilizável.
 */

import React, { ReactNode } from 'react';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { DynamicSidebar } from '../DynamicSidebar';

export interface ModularLayoutProps {
  /** Conteúdo principal */
  children: ReactNode;
  /** Usar sidebar dinâmico */
  useDynamicSidebar?: boolean;
  /** Componente de sidebar customizado */
  sidebarComponent?: ReactNode;
  /** Label do sidebar */
  sidebarLabel?: string;
  /** Classe CSS do container principal */
  className?: string;
  /** Classe CSS do conteúdo */
  contentClassName?: string;
}

/**
 * Layout Modular Genérico
 * 
 * Layout completo com sidebar dinâmico e área de conteúdo.
 * Pode ser usado como está ou customizado conforme necessário.
 * 
 * @example
 * ```tsx
 * // Uso básico com sidebar dinâmico
 * <ModularLayout>
 *   <YourContent />
 * </ModularLayout>
 * 
 * // Com sidebar customizado
 * <ModularLayout sidebarComponent={<CustomSidebar />}>
 *   <YourContent />
 * </ModularLayout>
 * 
 * // Sem sidebar
 * <ModularLayout useDynamicSidebar={false}>
 *   <YourContent />
 * </ModularLayout>
 * ```
 */
export function ModularLayout({
  children,
  useDynamicSidebar = true,
  sidebarComponent,
  sidebarLabel,
  className,
  contentClassName
}: ModularLayoutProps) {
  // Se não usar sidebar, renderizar apenas o conteúdo
  if (!useDynamicSidebar && !sidebarComponent) {
    return (
      <div className={className}>
        <main className={contentClassName}>
          {children}
        </main>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className={`flex h-screen w-full ${className || ''}`}>
        {/* Sidebar */}
        {sidebarComponent || (
          <DynamicSidebar 
            groupLabel={sidebarLabel}
            autoInit={true}
          />
        )}

        {/* Main Content */}
        <main className={`flex-1 overflow-auto ${contentClassName || ''}`}>
          {/* Trigger para abrir/fechar sidebar em mobile */}
          <div className="sticky top-0 z-10 bg-background border-b p-2 md:hidden">
            <SidebarTrigger />
          </div>

          {/* Conteúdo */}
          {children}
        </main>
      </div>
    </SidebarProvider>
  );
}

export default ModularLayout;



