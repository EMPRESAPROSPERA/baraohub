import React from 'react';
import { cn } from "@/core/ui/utils";
import { Grid } from './GridLayout';

// Tipos para diferentes layouts de página
export type ContentLayout = 'single' | 'two-columns' | 'three-columns' | 'four-columns' | 'dashboard' | 'custom';

interface ContentPageProps {
  layout: ContentLayout;
  children: React.ReactNode;
  className?: string;
  gap?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  padding?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
}

interface TwoColumnPageProps {
  left: React.ReactNode;
  right: React.ReactNode;
  leftSpan?: 4 | 6 | 8;
  className?: string;
  gap?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
}

interface ThreeColumnPageProps {
  left: React.ReactNode;
  center: React.ReactNode;
  right: React.ReactNode;
  className?: string;
  gap?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
}

interface FourColumnPageProps {
  columns: React.ReactNode[];
  className?: string;
  gap?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
}

interface DashboardPageProps {
  sidebar: React.ReactNode;
  main: React.ReactNode;
  sidebarWidth?: 2 | 3 | 4;
  className?: string;
  gap?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
}

interface CustomLayoutPageProps {
  children: React.ReactNode;
  className?: string;
}

// Página base genérica
export const ContentPage: React.FC<ContentPageProps> = ({
  layout,
  children,
  className,
  gap = 'md',
  padding = 'md'
}) => {
  const baseClasses = cn(
    'w-full h-full',
    className
  );

  switch (layout) {
    case 'single':
      return (
        <Grid.SingleColumn className={baseClasses}>
          {children}
        </Grid.SingleColumn>
      );
    
    case 'custom':
      return (
        <div className={baseClasses}>
          {children}
        </div>
      );
    
    default:
      return (
        <div className={baseClasses}>
          {children}
        </div>
      );
  }
};

// Página com uma coluna (largura completa)
export const SingleColumnPage: React.FC<{ 
  children: React.ReactNode; 
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
}> = ({ children, className, padding = 'md' }) => (
  <Grid.Container padding={padding} className={className}>
    <Grid.Row>
      <Grid.Column span={12}>
        {children}
      </Grid.Column>
    </Grid.Row>
  </Grid.Container>
);

// Página com duas colunas
export const TwoColumnPage: React.FC<TwoColumnPageProps> = ({
  left,
  right,
  leftSpan = 6,
  className,
  gap = 'md'
}) => (
  <Grid.TwoColumns
    left={left}
    right={right}
    leftSpan={leftSpan}
    className={className}
  />
);

// Página com três colunas
export const ThreeColumnPage: React.FC<ThreeColumnPageProps> = ({
  left,
  center,
  right,
  className,
  gap = 'md'
}) => (
  <Grid.ThreeColumns
    left={left}
    center={center}
    right={right}
    className={className}
  />
);

// Página com quatro colunas
export const FourColumnPage: React.FC<FourColumnPageProps> = ({
  columns,
  className,
  gap = 'md'
}) => (
  <Grid.FourColumns
    className={className}
  >
    {columns}
  </Grid.FourColumns>
);

// Página tipo dashboard (sidebar + main)
export const DashboardPage: React.FC<DashboardPageProps> = ({
  sidebar,
  main,
  sidebarWidth = 3,
  className,
  gap = 'lg'
}) => (
  <Grid.DashboardLayout
    sidebar={sidebar}
    main={main}
    sidebarWidth={sidebarWidth}
    className={className}
  />
);

// Página com layout customizado
export const CustomLayoutPage: React.FC<CustomLayoutPageProps> = ({
  children,
  className
}) => (
  <div className={cn('w-full h-full', className)}>
    {children}
  </div>
);

// Seção reutilizável para usar dentro das páginas
export const ContentSection: React.FC<{
  title?: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  headerActions?: React.ReactNode;
}> = ({ title, description, children, className, headerActions }) => (
  <div className={cn('space-y-4', className)}>
    {(title || description || headerActions) && (
      <div className="flex items-center justify-between">
        <div>
          {title && (
            <h2 className="text-xl font-semibold text-foreground dark:text-foreground dark:text-white">
              {title}
            </h2>
          )}
          {description && (
            <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400 mt-1">
              {description}
            </p>
          )}
        </div>
        {headerActions && (
          <div>{headerActions}</div>
        )}
      </div>
    )}
    <div>{children}</div>
  </div>
);

// Card reutilizável para conteúdo
export const ContentCard: React.FC<{
  title?: string;
  children: React.ReactNode;
  className?: string;
  actions?: React.ReactNode;
}> = ({ title, children, className, actions }) => (
  <div className={cn(
    'bg-background dark:bg-background dark:bg-gray-800 rounded-lg border border-border/60 dark:border-border/40 dark:border-gray-700 p-6',
    className
  )}>
    {(title || actions) && (
      <div className="flex items-center justify-between mb-4">
        {title && (
          <h3 className="text-lg font-medium text-foreground dark:text-foreground dark:text-white">
            {title}
          </h3>
        )}
        {actions && (
          <div>{actions}</div>
        )}
      </div>
    )}
    {children}
  </div>
);

// Export agrupado para facilitar importação
export const Content = {
  Page: ContentPage,
  SingleColumn: SingleColumnPage,
  TwoColumns: TwoColumnPage,
  ThreeColumns: ThreeColumnPage,
  FourColumns: FourColumnPage,
  Dashboard: DashboardPage,
  Custom: CustomLayoutPage,
  Section: ContentSection,
  Card: ContentCard
};
