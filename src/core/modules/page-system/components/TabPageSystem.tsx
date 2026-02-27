import React, { useState } from 'react';
import { cn } from "@/core/ui/utils";
import { ChevronDown, ChevronRight } from 'lucide-react';

// ============================================================================
// TIPOS PARA SISTEMA DE ABAS PADRONIZADO
// ============================================================================

// Estrutura padrão para cada aba
export interface TabSection {
  id: string;
  label: string;
  icon?: React.ReactNode;
  description?: string;
  badge?: string | number;
  disabled?: boolean;
  children?: TabSection[]; // Para sub-abas
  
  // Estrutura padronizada da aba
  header?: TabHeader;
  content?: TabContent;
  footer?: TabFooter;
}

// Header da aba
export interface TabHeader {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  className?: string;
}

// Conteúdo da aba com sistema de colunas
export interface TabContent {
  children: React.ReactNode;
  columns?: TabColumn[];
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
}

// Coluna dentro do conteúdo
export interface TabColumn {
  id: string;
  title?: string;
  children: React.ReactNode;
  span?: 1 | 2 | 3 | 4 | 6 | 8 | 9 | 12; // Grid columns
  spanSm?: 1 | 2 | 3 | 4 | 6 | 8 | 9 | 12;
  spanMd?: 1 | 2 | 3 | 4 | 6 | 8 | 9 | 12;
  spanLg?: 1 | 2 | 3 | 4 | 6 | 8 | 9 | 12;
  spanXl?: 1 | 2 | 3 | 4 | 6 | 8 | 9 | 12;
  className?: string;
}

// Footer da aba
export interface TabFooter {
  children: React.ReactNode;
  className?: string;
  sticky?: boolean;
}

// Botão de ação padronizado para headers
export interface TabActionButton {
  label: string;
  onClick: () => void;
  variant?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  disabled?: boolean;
  loading?: boolean;
}

// Props do sistema de abas
export interface TabPageSystemProps {
  sections: TabSection[];
  defaultSelected?: string;
  variant?: 'tabs' | 'sidebar' | 'cards';
  layout?: 'horizontal' | 'vertical';
  className?: string;
  onSectionChange?: (sectionId: string) => void;
}

// ============================================================================
// COMPONENTES PADRONIZADOS
// ============================================================================

// Header padrão da aba
export const TabHeaderComponent: React.FC<TabHeader> = ({ 
  title, 
  subtitle, 
  actions, 
  className 
}) => (
  <div className={cn(
    'relative flex items-center justify-between px-6 py-2 shadow-sm',
    // Fundo base - sobrescrever qualquer bg-blue-50
    '!bg-gradient-to-r !from-white !via-gray-50 !to-white dark:!from-gray-800 dark:!via-gray-900 dark:!to-gray-800',
    // Forçar remoção completa de bordas azuis
    '!border-l-0 !border-l-transparent !border-r-0 !border-t-0 !border-b-0',
    // Gradientes vibrantes azul/roxo
    'before:absolute before:inset-0 before:bg-gradient-to-r before:from-blue-50/30 before:via-transparent before:to-purple-50/30 dark:before:from-blue-900/10 dark:before:via-transparent dark:before:to-purple-900/10',
    'after:absolute after:bottom-0 after:left-0 after:right-0 after:h-px after:bg-gradient-to-r after:from-blue-200 after:via-purple-200 after:to-blue-200 dark:after:from-blue-700 dark:after:via-purple-700 dark:after:to-blue-700',
    // Gradiente superior para transição suave
    'bg-gradient-to-b from-blue-50/30 via-blue-50/10 to-white dark:from-blue-900/15 dark:via-blue-900/5 dark:to-gray-800',
    className
  )}>
    {/* Indicador visual lateral esquerdo - azul sólido (início do gradiente) */}
    <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-500 rounded-r-full opacity-80" />
    
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-2">
        {/* Ícone decorativo - gradiente azul/roxo */}
        <div className="flex-shrink-0 w-6 h-6 rounded-md bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-sm">
          <div className="w-3 h-3 bg-background dark:bg-background rounded-sm opacity-90" />
        </div>
        
        <div className="flex-1 min-w-0">
          <h2 
            className="text-base font-bold bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 dark:from-white dark:via-gray-100 dark:to-white bg-clip-text text-transparent"
            style={{ userSelect: 'text', cursor: 'text' }}
          >
            {title}
          </h2>
          {subtitle && (
            <p 
              className="text-xs text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400 mt-0.5 font-medium"
              style={{ userSelect: 'text', cursor: 'text' }}
            >
              {subtitle}
            </p>
          )}
        </div>
      </div>
    </div>
    
    {actions && (
      <div className="flex items-center gap-3 flex-shrink-0">
        <div className="h-6 w-px bg-gradient-to-b from-gray-300 via-gray-400 to-gray-300 dark:from-gray-600 dark:via-gray-500 dark:to-gray-600" />
        <div className="flex items-center gap-2">
          {actions}
        </div>
      </div>
    )}
  </div>
);

// Botão de ação padronizado para headers
export const TabActionButton: React.FC<TabActionButton> = ({
  label,
  onClick,
  variant = 'primary',
  size = 'md',
  icon,
  disabled = false,
  loading = false
}) => {
  const variantClasses = {
    primary: 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-lg hover:shadow-xl',
    secondary: 'bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white shadow-lg hover:shadow-xl',
    success: 'bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white shadow-lg hover:shadow-xl',
    warning: 'bg-gradient-to-r from-yellow-600 to-yellow-700 hover:from-yellow-700 hover:to-yellow-800 text-white shadow-lg hover:shadow-xl',
    danger: 'bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white shadow-lg hover:shadow-xl'
  };

  const sizeClasses = {
    sm: 'px-2 py-1 text-xs h-6',
    md: 'px-3 py-1.5 text-xs h-7',
    lg: 'px-4 py-2 text-sm h-8'
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      className={cn(
        'relative inline-flex items-center gap-2 font-medium rounded-lg transition-all duration-200 transform hover:scale-105 active:scale-95',
        'focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none',
        variantClasses[variant],
        sizeClasses[size]
      )}
    >
      {loading && (
        <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
      )}
      {!loading && icon && (
        <span className="flex-shrink-0">{icon}</span>
      )}
      <span className="whitespace-nowrap">{label}</span>
    </button>
  );
};

// Sistema de colunas para o conteúdo
export const TabContentComponent: React.FC<TabContent> = ({ 
  children, 
  columns, 
  className, 
  padding = 'md' 
}) => {
  const paddingClasses = {
    none: '',
    sm: 'p-3',
    md: 'p-4',
    lg: 'p-6',
    xl: 'p-8'
  };

  // Se não há colunas definidas, renderiza o conteúdo direto
  if (!columns || columns.length === 0) {
    return (
      <div className={cn(
        'relative rounded-t-xl',
        paddingClasses[padding],
        'bg-gray-100/50 dark:bg-gray-800/50',
        className
      )}>
                    {/* Borda esquerda com gradiente suave */}
            <div 
              className="absolute left-0 top-0 w-1 z-10 rounded-tl-xl" 
              style={{ 
                height: '100%',
                background: 'linear-gradient(to bottom, #3b82f6 0%, #3b82f6 20%, #8b5cf6 50%, #3b82f6 80%, #3b82f6 100%)'
              }} 
            />
        <div className="pl-1">
          {children}
        </div>
      </div>
    );
  }

  // Sistema de grid responsivo com classes estáticas do Tailwind
  const getGridClasses = (column: TabColumn) => {
    const classes = [''];
    
    // Classe base para desktop
    const spanClass = {
      1: 'col-span-1', 2: 'col-span-2', 3: 'col-span-3', 4: 'col-span-4',
      6: 'col-span-6', 8: 'col-span-8', 9: 'col-span-9', 12: 'col-span-12'
    }[column.span || 12] || 'col-span-12';
    classes.push(spanClass);
    
    // Classes responsivas
    if (column.spanSm) {
      const smClass = {
        1: 'sm:col-span-1', 2: 'sm:col-span-2', 3: 'sm:col-span-3', 4: 'sm:col-span-4',
        6: 'sm:col-span-6', 8: 'sm:col-span-8', 9: 'sm:col-span-9', 12: 'sm:col-span-12'
      }[column.spanSm];
      if (smClass) classes.push(smClass);
    }
    
    if (column.spanMd) {
      const mdClass = {
        1: 'md:col-span-1', 2: 'md:col-span-2', 3: 'md:col-span-3', 4: 'md:col-span-4',
        6: 'md:col-span-6', 8: 'md:col-span-8', 9: 'md:col-span-9', 12: 'md:col-span-12'
      }[column.spanMd];
      if (mdClass) classes.push(mdClass);
    }
    
    if (column.spanLg) {
      const lgClass = {
        1: 'lg:col-span-1', 2: 'lg:col-span-2', 3: 'lg:col-span-3', 4: 'lg:col-span-4',
        6: 'lg:col-span-6', 8: 'lg:col-span-8', 9: 'lg:col-span-9', 12: 'lg:col-span-12'
      }[column.spanLg];
      if (lgClass) classes.push(lgClass);
    }
    
    if (column.spanXl) {
      const xlClass = {
        1: 'xl:col-span-1', 2: 'xl:col-span-2', 3: 'xl:col-span-3', 4: 'xl:col-span-4',
        6: 'xl:col-span-6', 8: 'xl:col-span-8', 9: 'xl:col-span-9', 12: 'xl:col-span-12'
      }[column.spanXl];
      if (xlClass) classes.push(xlClass);
    }
    
    return classes.filter(Boolean).join(' ');
  };

  return (
          <div className={cn(
        'relative rounded-t-xl',
        paddingClasses[padding],
        'bg-gray-100/50 dark:bg-gray-800/50',
        className
      )}>
                  {/* Borda esquerda com gradiente suave */}
          <div 
            className="absolute left-0 top-0 w-1 z-10 rounded-tl-xl" 
            style={{ 
              height: '100%',
              background: 'linear-gradient(to bottom, #3b82f6 0%, #3b82f6 20%, #8b5cf6 50%, #3b82f6 80%, #3b82f6 100%)'
            }} 
          />
        <div className="grid grid-cols-12 gap-4 pl-1">
        {columns.map((column) => (
          <div
            key={column.id}
            className={cn(
              getGridClasses(column),
              'min-h-0', // Permite que colunas se ajustem
              column.className
            )}
          >
            {column.title && (
              <h3 className="text-md font-medium text-foreground dark:text-foreground dark:text-white mb-3">
                {column.title}
              </h3>
            )}
            <div>
              {column.children}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// Footer padrão da aba
export const TabFooterComponent: React.FC<TabFooter> = ({ 
  children, 
  className, 
  sticky = false 
}) => (
  <div className={cn(
    'relative px-6 py-4 bg-gradient-to-r from-gray-50 via-background dark:via-background to-gray-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900',
    'border-t border-gray-200/60 dark:border-gray-700/60',
    'before:absolute before:top-0 before:left-0 before:right-0 before:h-px before:bg-gradient-to-r before:from-blue-200 before:via-purple-200 before:to-blue-200 dark:before:from-blue-700 dark:via-purple-700 dark:before:to-blue-700',
    sticky && 'sticky bottom-0 shadow-lg',
    className
  )}>
    {/* Indicador visual lateral esquerdo - azul sólido (final do gradiente) */}
    <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-500 rounded-r-full opacity-80" />
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2 text-sm text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">
        <div className="w-2 h-2 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full animate-pulse" />
        <span>Área de informações e ações</span>
      </div>
      <div className="flex items-center gap-3">
        {children}
      </div>
    </div>
  </div>
);

// ============================================================================
// COMPONENTE PRINCIPAL DO SISTEMA DE ABAS
// ============================================================================

export const TabPageSystem: React.FC<TabPageSystemProps> = ({
  sections,
  defaultSelected,
  variant = 'tabs',
  layout = 'vertical',
  className,
  onSectionChange
}) => {
  const [selectedId, setSelectedId] = useState<string | undefined>(() => {
    // Se defaultSelected é uma sub-aba, inicializa corretamente
    if (defaultSelected) {
      for (const section of sections) {
        if (section.children) {
          for (const child of section.children) {
            if (child.id === defaultSelected) {
              return defaultSelected;
            }
          }
        }
        if (section.id === defaultSelected) {
          return defaultSelected;
        }
      }
    }
    // Se não encontrou, seleciona a primeira aba ou primeira sub-aba disponível
    const firstSection = sections[0];
    if (firstSection) {
      return firstSection.children && firstSection.children.length > 0 
        ? firstSection.children[0].id 
        : firstSection.id;
    }
    return undefined;
  });

  const handleSelect = (sectionId: string) => {
    setSelectedId(sectionId);
    onSectionChange?.(sectionId);
  };

  // Função recursiva para encontrar a seção selecionada
  const findSelectedSection = (sections: TabSection[]): TabSection | undefined => {
    for (const section of sections) {
      if (section.id === selectedId) {
        return section;
      }
      if (section.children) {
        const found = findSelectedSection(section.children);
        if (found) return found;
      }
    }
    return undefined;
  };

  const selectedSection = findSelectedSection(sections);

  // Renderizar o menu de navegação
  const renderNavigation = () => {
    if (variant === 'tabs') {
      return <TabsNavigation sections={sections} selectedId={selectedId} onSelect={handleSelect} />;
    } else if (variant === 'sidebar') {
      return <SidebarNavigation sections={sections} selectedId={selectedId} onSelect={handleSelect} />;
    } else if (variant === 'cards') {
      return <CardsNavigation sections={sections} selectedId={selectedId} onSelect={handleSelect} />;
    }
    return null;
  };

  // Renderizar o conteúdo da seção selecionada
  const renderContent = () => {
    if (!selectedSection) {
      return (
        <div className="flex items-center justify-center h-64 text-muted-foreground dark:text-muted-foreground/70">
          Selecione uma seção para visualizar o conteúdo
        </div>
      );
    }

    // Encontra a aba pai para contexto de hierarquia
    const findParentSection = (sections: TabSection[], targetId: string): TabSection | null => {
      for (const section of sections) {
        if (section.children) {
          for (const child of section.children) {
            if (child.id === targetId) {
              return section;
            }
          }
        }
      }
      return null;
    };

    const parentSection = findParentSection(sections, selectedSection.id);
    
    // Se é uma sub-aba e não tem header próprio, mas o pai tem, usa o header do pai com contexto
    const headerToRender = selectedSection.header || 
      (parentSection?.header && !selectedSection.header ? {
        ...parentSection.header,
        title: `${parentSection.header.title} - ${selectedSection.label}`,
        className: '!border-l-0 !border-l-transparent !bg-gradient-to-r !from-white !via-gray-50 !to-white dark:!from-gray-800 dark:!via-gray-900 dark:!to-gray-800'
      } : null);

    return (
      <div className="flex flex-col">
        {/* Header da aba - prioriza sub-aba, depois aba pai com contexto */}
        {headerToRender && (
          <div className="relative">
            {/* Gradiente de transição do menu para o header */}
            <div className="absolute top-0 left-0 right-0 h-3 bg-gradient-to-b from-blue-50/80 via-blue-50/40 to-transparent dark:from-blue-900/30 dark:via-blue-900/15 dark:to-transparent" />
            <TabHeaderComponent {...headerToRender} />
          </div>
        )}
        
        {/* Conteúdo da aba */}
        {selectedSection.content && (
          <TabContentComponent {...selectedSection.content} />
        )}
        
        {/* Footer da aba - prioriza sub-aba, depois aba pai, depois footer padrão */}
        <TabFooterComponent 
          {...(selectedSection.footer || parentSection?.footer || {
            children: (
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-2 text-sm text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">
                  <div className="w-2 h-2 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full animate-pulse" />
                  <span>Sistema de abas padronizado</span>
                </div>
                <div className="text-xs text-muted-foreground dark:text-muted-foreground/70 dark:text-gray-400">
                  {selectedSection.label} • {new Date().toLocaleDateString('pt-BR')}
                </div>
              </div>
            ),
            sticky: false
          })} 
        />
      </div>
    );
  };

  if (layout === 'vertical') {
    return (
      <div className={cn('flex flex-col', className)}>
        <div className="flex-shrink-0">
          {renderNavigation()}
        </div>
        <div className="flex-1">
          {renderContent()}
        </div>
      </div>
    );
  }

  return (
    <div className={cn('flex gap-6', className)}>
      <div className="w-72 flex-shrink-0">
        {renderNavigation()}
      </div>
      <div className="flex-1 min-w-0">
        {renderContent()}
      </div>
    </div>
  );
};

// ============================================================================
// COMPONENTES DE NAVEGAÇÃO
// ============================================================================

// Navegação por abas horizontais com suporte a sub-abas
const TabsNavigation: React.FC<{
  sections: TabSection[];
  selectedId?: string;
  onSelect: (sectionId: string) => void;
}> = ({ sections, selectedId, onSelect }) => {
  // Encontra a aba pai ativa e suas sub-abas
  const findParentAndChildren = (sections: TabSection[], selectedId?: string) => {
    for (const section of sections) {
      if (section.id === selectedId) {
        return { parent: section, children: section.children || [] };
      }
      if (section.children) {
        for (const child of section.children) {
          if (child.id === selectedId) {
            return { parent: section, children: section.children };
          }
        }
      }
    }
    return { parent: null, children: [] };
  };

  const { parent: activeParent, children: subTabs } = findParentAndChildren(sections, selectedId);

  return (
    <div className="relative bg-gradient-to-r from-gray-50 via-background dark:via-background to-gray-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 border-b border-gray-200/60 dark:border-gray-700/60">
      {/* Navegação principal (abas pai) */}
      <nav className="flex space-x-1 px-4 pt-2">
        {sections.map((section) => {
          const isParentActive = section.id === selectedId || 
            (section.children && section.children.some(child => child.id === selectedId));
          
          return (
            <button
              key={section.id}
              onClick={() => {
                // Se tem filhos, seleciona o primeiro filho, senão seleciona a própria aba
                const targetId = section.children && section.children.length > 0 
                  ? section.children[0].id 
                  : section.id;
                onSelect(targetId);
              }}
              disabled={section.disabled}
              className={cn(
                'relative flex items-center gap-2 py-3 px-4 font-medium text-sm transition-all duration-200',
                'hover:bg-blue-50/60 dark:hover:bg-blue-900/20 hover:shadow-md',
                isParentActive
                  ? 'bg-background dark:bg-background dark:bg-gray-800 text-blue-600 dark:text-blue-400 shadow-lg rounded-t-xl rounded-b-none border-b-0'
                  : 'text-muted-foreground dark:text-muted-foreground/80 hover:text-blue-700 dark:text-gray-400 dark:hover:text-blue-300 rounded-t-xl',
                section.disabled && 'opacity-50 cursor-not-allowed'
              )}
            >
              {/* Indicador de aba ativa */}
              {isParentActive && (
                <div className="absolute inset-0 bg-gradient-to-b from-blue-50 to-blue-50 dark:from-blue-900/20 dark:to-blue-900/20 rounded-t-xl rounded-b-none" />
              )}
              
              <div className="relative z-10 flex items-center gap-2">
                {section.icon && (
                  <span className={cn(
                    'flex-shrink-0 transition-transform duration-200',
                    isParentActive ? 'scale-110' : 'scale-100'
                  )}>
                    {section.icon}
                  </span>
                )}
                <span className="font-semibold transition-colors duration-200">{section.label}</span>
                {section.badge && (
                  <span className={cn(
                    'ml-2 px-2 py-1 text-xs rounded-full font-medium',
                    isParentActive
                      ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                      : 'bg-muted dark:bg-muted/50 text-muted-foreground dark:text-muted-foreground/80 dark:bg-gray-600 dark:text-gray-300'
                  )}>
                    {section.badge}
                  </span>
                )}
                {section.children && section.children.length > 0 && (
                  <ChevronDown className={cn(
                    'h-3 w-3 ml-1 transition-transform duration-200',
                    isParentActive ? 'rotate-180' : 'rotate-0'
                  )} />
                )}
              </div>
            </button>
          );
        })}
      </nav>

      {/* Sub-navegação (sub-abas) */}
      {subTabs.length > 0 && (
        <div className="relative bg-gradient-to-b from-blue-50 to-blue-50/30 dark:from-blue-900/20 dark:to-blue-900/10 border-b border-gray-200/60 dark:border-gray-700/60">
          {/* Gradiente de transição suave */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-b from-blue-50 to-transparent dark:from-blue-900/20 dark:to-transparent" />
          <nav className="flex space-x-2 px-4 pt-2 pb-0">
            {subTabs.map((subTab) => (
              <button
                key={subTab.id}
                onClick={() => onSelect(subTab.id)}
                disabled={subTab.disabled}
                className={cn(
                  'relative flex items-center gap-2 py-2 px-3 text-sm font-medium transition-all duration-200',
                  'hover:shadow-md hover:scale-105',
                  selectedId === subTab.id
                    ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg scale-105 rounded-t-xl rounded-b-none border-b-0'
                    : 'bg-white/80 dark:bg-gray-800/80 text-foreground dark:text-foreground dark:text-gray-300 hover:bg-blue-50/80 dark:hover:bg-blue-900/30 rounded-t-xl',
                  subTab.disabled && 'opacity-50 cursor-not-allowed hover:scale-100'
                )}
              >
                {/* Indicador de sub-aba ativa */}
                {selectedId === subTab.id && (
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-600 rounded-t-xl rounded-b-none -z-10" />
                )}
                
                <div className="relative z-10 flex items-center gap-2">
                  {subTab.icon && (
                    <span className={cn(
                      'flex-shrink-0 transition-transform duration-200',
                      selectedId === subTab.id ? 'scale-110' : 'scale-100'
                    )}>
                      {subTab.icon}
                    </span>
                  )}
                  <span className="font-medium">{subTab.label}</span>
                  {subTab.badge && (
                    <span className={cn(
                      'ml-1 px-2 py-0.5 text-xs rounded-full font-medium',
                      selectedId === subTab.id
                        ? 'bg-white/20 text-white'
                        : 'bg-muted dark:bg-muted/50 text-muted-foreground dark:text-muted-foreground/80 dark:bg-gray-600 dark:text-gray-300'
                    )}>
                      {subTab.badge}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </nav>
        </div>
      )}
    </div>
  );
};

// Navegação por sidebar
const SidebarNavigation: React.FC<{
  sections: TabSection[];
  selectedId?: string;
  onSelect: (sectionId: string) => void;
}> = ({ sections, selectedId, onSelect }) => {
  const [expandedItems, setExpandedItems] = useState<string[]>([]);

  const toggleExpanded = (itemId: string) => {
    setExpandedItems(prev => 
      prev.includes(itemId)
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    );
  };

  const renderMenuItem = (section: TabSection, level = 0) => {
    const hasChildren = section.children && section.children.length > 0;
    const isExpanded = expandedItems.includes(section.id);
    const isSelected = selectedId === section.id;

    return (
      <div key={section.id}>
        <button
          onClick={() => {
            if (hasChildren) {
              toggleExpanded(section.id);
            } else {
              onSelect(section.id);
            }
          }}
          disabled={section.disabled}
          className={cn(
            'w-full flex items-center justify-between px-3 py-2 text-left rounded-lg transition-colors',
            'hover:bg-muted/50 dark:bg-muted/30 dark:hover:bg-gray-700',
            isSelected && 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300',
            section.disabled && 'opacity-50 cursor-not-allowed',
            level > 0 && 'ml-4 text-sm'
          )}
          style={{ paddingLeft: `${12 + (level * 16)}px` }}
        >
          <div className="flex items-center gap-2">
            {section.icon && (
              <span className="flex-shrink-0">
                {section.icon}
              </span>
            )}
            <span className="truncate">{section.label}</span>
            {section.badge && (
              <span className="ml-2 px-2 py-1 text-xs bg-muted dark:bg-muted/50 dark:bg-gray-600 rounded-full">
                {section.badge}
              </span>
            )}
          </div>
          {hasChildren && (
            <span className="flex-shrink-0">
              {isExpanded ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </span>
          )}
        </button>

        {hasChildren && isExpanded && (
          <div className="mt-1 space-y-1">
            {section.children!.map(child => renderMenuItem(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <nav className="space-y-1">
      {sections.map(section => renderMenuItem(section))}
    </nav>
  );
};

// Navegação por cards
const CardsNavigation: React.FC<{
  sections: TabSection[];
  selectedId?: string;
  onSelect: (sectionId: string) => void;
}> = ({ sections, selectedId, onSelect }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
    {sections.map((section) => (
      <button
        key={section.id}
        onClick={() => onSelect(section.id)}
        disabled={section.disabled}
        className={cn(
          'p-4 text-left rounded-lg border-2 transition-all hover:shadow-md',
          selectedId === section.id
            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
            : 'border-border/60 dark:border-border/40 dark:border-gray-700 hover:border-gray-300',
          section.disabled && 'opacity-50 cursor-not-allowed'
        )}
      >
        <div className="flex items-start gap-3">
          {section.icon && (
            <div className="flex-shrink-0 mt-1">
              {section.icon}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-medium text-foreground dark:text-foreground dark:text-white truncate">
                {section.label}
              </h3>
              {section.badge && (
                <span className="px-2 py-1 text-xs bg-muted dark:bg-muted/50 dark:bg-gray-600 rounded-full">
                  {section.badge}
                </span>
              )}
            </div>
            {section.description && (
              <p className="mt-1 text-sm text-muted-foreground dark:text-muted-foreground/70 dark:text-gray-400 line-clamp-2">
                {section.description}
              </p>
            )}
          </div>
        </div>
      </button>
    ))}
  </div>
);

// ============================================================================
// COMPONENTES AUXILIARES PARA FACILITAR O USO
// ============================================================================

// Helper para criar uma aba simples
export const createSimpleTab = (
  id: string,
  label: string,
  content: React.ReactNode,
  options?: {
    icon?: React.ReactNode;
    description?: string;
    badge?: string | number;
    disabled?: boolean;
  }
): TabSection => ({
  id,
  label,
  content: { children: content },
  ...options
});

// Helper para criar uma aba com estrutura completa
export const createStructuredTab = (
  id: string,
  label: string,
  options: {
    header?: TabHeader;
    content?: TabContent;
    footer?: TabFooter;
    icon?: React.ReactNode;
    description?: string;
    badge?: string | number;
    disabled?: boolean;
    children?: TabSection[];
  }
): TabSection => ({
  id,
  label,
  ...options
});

// Helper para criar uma coluna
export const createColumn = (
  id: string,
  children: React.ReactNode,
  options?: {
    title?: string;
    span?: 1 | 2 | 3 | 4 | 6 | 8 | 9 | 12;
    spanSm?: 1 | 2 | 3 | 4 | 6 | 8 | 9 | 12;
    spanMd?: 1 | 2 | 3 | 4 | 6 | 8 | 9 | 12;
    spanLg?: 1 | 2 | 3 | 4 | 6 | 8 | 9 | 12;
    spanXl?: 1 | 2 | 3 | 4 | 6 | 8 | 9 | 12;
    className?: string;
  }
): TabColumn => ({
  id,
  children,
  ...options
});
