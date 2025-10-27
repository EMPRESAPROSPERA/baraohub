import React from 'react';
import { PageContainer, PageContainerProps } from '@/core/modules/page-system/components/PageContainer';
import { PageHeader, PageHeaderProps } from './PageHeader';

export interface FlexiblePageSection {
  /** Identificador único da seção */
  id: string;
  /** Conteúdo da seção */
  content: React.ReactNode;
  /** Classes CSS da seção */
  className?: string;
  /** Se a seção deve ter padding */
  padding?: boolean;
  /** Se a seção é condicional */
  when?: boolean;
}

export interface FlexiblePageProps {
  /** Props do header da página */
  header?: PageHeaderProps;
  /** Props do container da página */
  container?: Partial<PageContainerProps>;
  /** Se deve renderizar header (padrão: true) */
  showHeader?: boolean;
  /** Seções customizadas da página */
  sections: FlexiblePageSection[];
  /** Conteúdo principal da página */
  children?: React.ReactNode;
}

/**
 * Componente de página flexível para layouts complexos
 * Permite definir seções customizadas entre header e conteúdo
 * 
 * @example
 * ```tsx
 * <FlexiblePage
 *   header={{
 *     title: "Página Complexa",
 *     actions: <Button>Ação</Button>
 *   }}
 *   sections={[
 *     {
 *       id: "filters",
 *       content: <FiltersComponent />,
 *       className: "bg-background dark:bg-background border-b",
 *       padding: true
 *     },
 *     {
 *       id: "tabs",
 *       content: <TabsComponent />,
 *       className: "bg-muted/30 dark:bg-muted/20",
 *       padding: false,
 *       when: showTabs
 *     }
 *   ]}
 * >
 *   <MainContent />
 * </FlexiblePage>
 * ```
 */
export const FlexiblePage: React.FC<FlexiblePageProps> = ({
  header,
  container = {},
  showHeader = true,
  sections = [],
  children
}) => {
  return (
    <PageContainer {...container}>
      {showHeader && header && <PageHeader {...header} />}
      
      {sections.map((section) => {
        // Renderiza seção apenas se a condição for atendida
        if (section.when !== undefined && !section.when) {
          return null;
        }

        const sectionContent = section.padding ? (
          <div className="px-6 py-4">
            {section.content}
          </div>
        ) : (
          section.content
        );

        return (
          <div key={section.id} className={section.className}>
            {sectionContent}
          </div>
        );
      })}
      
      {children && (
        <div className="flex-1 overflow-auto p-6">
          {children}
        </div>
      )}
    </PageContainer>
  );
};

export default FlexiblePage;
