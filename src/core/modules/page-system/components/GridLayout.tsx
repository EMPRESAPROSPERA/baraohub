import React from 'react';
import { cn } from "@/core/ui/utils";

// Tipos para diferentes layouts de grid
export type GridColumns = 1 | 2 | 3 | 4 | 6 | 8 | 9 | 12;
export type GridBreakpoint = 'sm' | 'md' | 'lg' | 'xl' | '2xl';

interface GridContainerProps {
  children: React.ReactNode;
  className?: string;
  gap?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  padding?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
}

interface GridColumnProps {
  children: React.ReactNode;
  span?: GridColumns;
  spanSm?: GridColumns;
  spanMd?: GridColumns;
  spanLg?: GridColumns;
  spanXl?: GridColumns;
  span2xl?: GridColumns;
  offset?: GridColumns;
  className?: string;
}

interface GridRowProps {
  children: React.ReactNode;
  className?: string;
  align?: 'start' | 'center' | 'end' | 'stretch';
  justify?: 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly';
  gap?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
}

// Container principal do grid (equivalente ao .container do Bootstrap)
export const GridContainer: React.FC<GridContainerProps> = ({
  children,
  className,
  gap = 'md',
  padding = 'md'
}) => {
  const gapClasses = {
    none: '',
    sm: 'gap-2',
    md: 'gap-4',
    lg: 'gap-6',
    xl: 'gap-8'
  };

  const paddingClasses = {
    none: '',
    sm: 'p-2',
    md: 'p-4',
    lg: 'p-6',
    xl: 'p-8'
  };

  return (
    <div className={cn(
      'w-full',
      gapClasses[gap],
      paddingClasses[padding],
      className
    )}>
      {children}
    </div>
  );
};

// Row do grid (equivalente ao .row do Bootstrap)
export const GridRow: React.FC<GridRowProps> = ({
  children,
  className,
  align = 'stretch',
  justify = 'start',
  gap = 'md'
}) => {
  const alignClasses = {
    start: 'items-start',
    center: 'items-center',
    end: 'items-end',
    stretch: 'items-stretch'
  };

  const justifyClasses = {
    start: 'justify-start',
    center: 'justify-center',
    end: 'justify-end',
    between: 'justify-between',
    around: 'justify-around',
    evenly: 'justify-evenly'
  };

  const gapClasses = {
    none: '',
    sm: 'gap-2',
    md: 'gap-4',
    lg: 'gap-6',
    xl: 'gap-8'
  };

  return (
    <div className={cn(
      'flex flex-wrap w-full',
      alignClasses[align],
      justifyClasses[justify],
      gapClasses[gap],
      className
    )}>
      {children}
    </div>
  );
};

// Coluna do grid (equivalente ao .col-* do Bootstrap)
export const GridColumn: React.FC<GridColumnProps> = ({
  children,
  span = 12,
  spanSm,
  spanMd,
  spanLg,
  spanXl,
  span2xl,
  offset,
  className
}) => {
  // Converte span para classes Tailwind
  const getSpanClass = (spanValue: GridColumns, breakpoint?: string) => {
    const prefix = breakpoint ? `${breakpoint}:` : '';
    const spanMap = {
      1: `${prefix}w-1/12`,
      2: `${prefix}w-2/12`,
      3: `${prefix}w-3/12`,
      4: `${prefix}w-4/12`,
      6: `${prefix}w-6/12`,
      12: `${prefix}w-full`
    };
    return spanMap[spanValue] || `${prefix}w-full`;
  };

  const getOffsetClass = (offsetValue: GridColumns) => {
    const offsetMap = {
      1: 'ml-[8.333333%]',
      2: 'ml-[16.666667%]',
      3: 'ml-[25%]',
      4: 'ml-[33.333333%]',
      6: 'ml-[50%]',
      12: 'ml-full'
    };
    return offsetMap[offsetValue] || '';
  };

  const classes = cn(
    'flex-shrink-0',
    getSpanClass(span),
    spanSm && getSpanClass(spanSm, 'sm'),
    spanMd && getSpanClass(spanMd, 'md'),
    spanLg && getSpanClass(spanLg, 'lg'),
    spanXl && getSpanClass(spanXl, 'xl'),
    span2xl && getSpanClass(span2xl, '2xl'),
    offset && getOffsetClass(offset),
    className
  );

  return (
    <div className={classes}>
      {children}
    </div>
  );
};

// Componentes pré-definidos para layouts comuns
export const SingleColumn: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <GridContainer className={className}>
    <GridRow>
      <GridColumn span={12}>
        {children}
      </GridColumn>
    </GridRow>
  </GridContainer>
);

export const TwoColumns: React.FC<{ 
  left: React.ReactNode; 
  right: React.ReactNode; 
  leftSpan?: 4 | 6 | 8;
  className?: string;
}> = ({ left, right, leftSpan = 6, className }) => {
  const rightSpan = (12 - leftSpan) as GridColumns;
  
  return (
    <GridContainer className={className}>
      <GridRow>
        <GridColumn span={12} spanMd={leftSpan}>
          {left}
        </GridColumn>
        <GridColumn span={12} spanMd={rightSpan}>
          {right}
        </GridColumn>
      </GridRow>
    </GridContainer>
  );
};

export const ThreeColumns: React.FC<{ 
  left: React.ReactNode; 
  center: React.ReactNode; 
  right: React.ReactNode;
  className?: string;
}> = ({ left, center, right, className }) => (
  <GridContainer className={className}>
    <GridRow>
      <GridColumn span={12} spanMd={4}>
        {left}
      </GridColumn>
      <GridColumn span={12} spanMd={4}>
        {center}
      </GridColumn>
      <GridColumn span={12} spanMd={4}>
        {right}
      </GridColumn>
    </GridRow>
  </GridContainer>
);

export const FourColumns: React.FC<{ 
  children: React.ReactNode[];
  className?: string;
}> = ({ children, className }) => (
  <GridContainer className={className}>
    <GridRow>
      {children.map((child, index) => (
        <GridColumn key={index} span={12} spanSm={6} spanLg={3}>
          {child}
        </GridColumn>
      ))}
    </GridRow>
  </GridContainer>
);

// Layout especial para dashboard com sidebar
export const DashboardLayout: React.FC<{
  sidebar: React.ReactNode;
  main: React.ReactNode;
  sidebarWidth?: 2 | 3 | 4;
  className?: string;
}> = ({ sidebar, main, sidebarWidth = 3, className }) => {
  const mainWidth = (12 - sidebarWidth) as GridColumns;
  
  return (
    <GridContainer className={className}>
      <GridRow gap="lg">
        <GridColumn span={12} spanLg={sidebarWidth}>
          {sidebar}
        </GridColumn>
        <GridColumn span={12} spanLg={mainWidth}>
          {main}
        </GridColumn>
      </GridRow>
    </GridContainer>
  );
};

// Export tudo junto para facilitar importação
export const Grid = {
  Container: GridContainer,
  Row: GridRow,
  Column: GridColumn,
  SingleColumn,
  TwoColumns,
  ThreeColumns,
  FourColumns,
  DashboardLayout
};
