import React, { useState } from 'react';
import { cn } from "@/core/ui/utils";
import { ChevronDown, ChevronRight } from 'lucide-react';

// Tipos para itens do menu
export interface ContentMenuItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  component: React.ComponentType<unknown>;
  props?: Record<string, unknown>;
  description?: string;
  badge?: string | number;
  disabled?: boolean;
  children?: ContentMenuItem[];
}

interface ContentMenuProps {
  items: ContentMenuItem[];
  defaultSelected?: string;
  onItemSelect?: (item: ContentMenuItem) => void;
  className?: string;
  variant?: 'sidebar' | 'tabs' | 'dropdown' | 'cards';
}

interface ContentViewerProps {
  items: ContentMenuItem[];
  selectedId?: string;
  className?: string;
}

// Menu lateral (sidebar)
const SidebarMenu: React.FC<{
  items: ContentMenuItem[];
  selectedId?: string;
  onSelect: (item: ContentMenuItem) => void;
}> = ({ items, selectedId, onSelect }) => {
  const [expandedItems, setExpandedItems] = useState<string[]>([]);

  const toggleExpanded = (itemId: string) => {
    setExpandedItems(prev => 
      prev.includes(itemId)
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    );
  };

  const renderMenuItem = (item: ContentMenuItem, level = 0) => {
    const hasChildren = item.children && item.children.length > 0;
    const isExpanded = expandedItems.includes(item.id);
    const isSelected = selectedId === item.id;

    return (
      <div key={item.id}>
        <button
          onClick={() => {
            if (hasChildren) {
              toggleExpanded(item.id);
            } else {
              onSelect(item);
            }
          }}
          disabled={item.disabled}
          className={cn(
            'w-full flex items-center justify-between px-3 py-2 text-left rounded-lg transition-colors',
            'hover:bg-muted/50 dark:bg-muted/30 dark:hover:bg-gray-700',
            isSelected && 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300',
            item.disabled && 'opacity-50 cursor-not-allowed',
            level > 0 && 'ml-4 text-sm'
          )}
          style={{ paddingLeft: `${12 + (level * 16)}px` }}
        >
          <div className="flex items-center gap-2">
            {item.icon && (
              <span className="flex-shrink-0">
                {item.icon}
              </span>
            )}
            <span className="truncate">{item.label}</span>
            {item.badge && (
              <span className="ml-2 px-2 py-1 text-xs bg-muted dark:bg-muted/50 dark:bg-gray-600 rounded-full">
                {item.badge}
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
            {item.children!.map(child => renderMenuItem(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <nav className="space-y-1">
      {items.map(item => renderMenuItem(item))}
    </nav>
  );
};

// Menu em tabs
const TabsMenu: React.FC<{
  items: ContentMenuItem[];
  selectedId?: string;
  onSelect: (item: ContentMenuItem) => void;
}> = ({ items, selectedId, onSelect }) => (
  <div className="border-b border-border/60 dark:border-border/40 dark:border-gray-700">
    <nav className="flex space-x-8">
      {items.map(item => (
        <button
          key={item.id}
          onClick={() => onSelect(item)}
          disabled={item.disabled}
          className={cn(
            'flex items-center gap-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors',
            selectedId === item.id
              ? 'border-blue-500 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-muted-foreground dark:text-muted-foreground/70 hover:text-foreground dark:text-foreground hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300',
            item.disabled && 'opacity-50 cursor-not-allowed'
          )}
        >
          {item.icon}
          {item.label}
          {item.badge && (
            <span className="ml-2 px-2 py-1 text-xs bg-muted dark:bg-muted/50 dark:bg-gray-600 rounded-full">
              {item.badge}
            </span>
          )}
        </button>
      ))}
    </nav>
  </div>
);

// Menu em cards
const CardsMenu: React.FC<{
  items: ContentMenuItem[];
  selectedId?: string;
  onSelect: (item: ContentMenuItem) => void;
}> = ({ items, selectedId, onSelect }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
    {items.map(item => (
      <button
        key={item.id}
        onClick={() => onSelect(item)}
        disabled={item.disabled}
        className={cn(
          'p-4 text-left rounded-lg border-2 transition-all hover:shadow-md',
          selectedId === item.id
            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
            : 'border-border/60 dark:border-border/40 dark:border-gray-700 hover:border-gray-300',
          item.disabled && 'opacity-50 cursor-not-allowed'
        )}
      >
        <div className="flex items-start gap-3">
          {item.icon && (
            <div className="flex-shrink-0 mt-1">
              {item.icon}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-medium text-foreground dark:text-foreground dark:text-white truncate">
                {item.label}
              </h3>
              {item.badge && (
                <span className="px-2 py-1 text-xs bg-muted dark:bg-muted/50 dark:bg-gray-600 rounded-full">
                  {item.badge}
                </span>
              )}
            </div>
            {item.description && (
              <p className="mt-1 text-sm text-muted-foreground dark:text-muted-foreground/70 dark:text-gray-400 line-clamp-2">
                {item.description}
              </p>
            )}
          </div>
        </div>
      </button>
    ))}
  </div>
);

// Componente principal do menu
export const ContentMenu: React.FC<ContentMenuProps> = ({
  items,
  defaultSelected,
  onItemSelect,
  className,
  variant = 'sidebar'
}) => {
  const [selectedId, setSelectedId] = useState<string | undefined>(defaultSelected);

  const handleSelect = (item: ContentMenuItem) => {
    setSelectedId(item.id);
    onItemSelect?.(item);
  };

  const MenuComponent = {
    sidebar: SidebarMenu,
    tabs: TabsMenu,
    cards: CardsMenu,
    dropdown: SidebarMenu // Por enquanto usa o sidebar, pode implementar dropdown depois
  }[variant];

  return (
    <div className={cn('w-full', className)}>
      <MenuComponent
        items={items}
        selectedId={selectedId}
        onSelect={handleSelect}
      />
    </div>
  );
};

// Componente que renderiza o conteúdo selecionado
export const ContentViewer: React.FC<ContentViewerProps> = ({
  items,
  selectedId,
  className
}) => {
  // Função recursiva para encontrar o item selecionado
  const findSelectedItem = (items: ContentMenuItem[]): ContentMenuItem | undefined => {
    for (const item of items) {
      if (item.id === selectedId) {
        return item;
      }
      if (item.children) {
        const found = findSelectedItem(item.children);
        if (found) return found;
      }
    }
    return undefined;
  };

  const selectedItem = findSelectedItem(items);

  if (!selectedItem) {
    return (
      <div className={cn('flex items-center justify-center h-64 text-gray-500', className)}>
        Selecione um item do menu para visualizar o conteúdo
      </div>
    );
  }

  const Component = selectedItem.component;
  const props = selectedItem.props || {};

  return (
    <div className={cn('w-full h-full', className)}>
      <Component {...props} />
    </div>
  );
};

// Componente que combina menu + viewer
export const ContentWithMenu: React.FC<{
  items: ContentMenuItem[];
  defaultSelected?: string;
  menuVariant?: 'sidebar' | 'tabs' | 'cards';
  layout?: 'horizontal' | 'vertical';
  menuWidth?: 'sm' | 'md' | 'lg';
  className?: string;
}> = ({
  items,
  defaultSelected,
  menuVariant = 'sidebar',
  layout = 'horizontal',
  menuWidth = 'md',
  className
}) => {
  const [selectedId, setSelectedId] = useState<string | undefined>(defaultSelected);

  const menuWidthClasses = {
    sm: 'w-64',
    md: 'w-72',
    lg: 'w-80'
  };

  if (layout === 'vertical') {
    return (
      <div className={cn('flex flex-col h-full', className)}>
        <div className="flex-shrink-0">
          <ContentMenu
            items={items}
            variant={menuVariant}
            defaultSelected={selectedId}
            onItemSelect={(item) => setSelectedId(item.id)}
          />
        </div>
        <div className="flex-1 mt-6">
          <ContentViewer
            items={items}
            selectedId={selectedId}
          />
        </div>
      </div>
    );
  }

  return (
    <div className={cn('flex h-full gap-6', className)}>
      <div className={cn('flex-shrink-0', menuWidthClasses[menuWidth])}>
        <ContentMenu
          items={items}
          variant={menuVariant}
          defaultSelected={selectedId}
          onItemSelect={(item) => setSelectedId(item.id)}
        />
      </div>
      <div className="flex-1 min-w-0">
        <ContentViewer
          items={items}
          selectedId={selectedId}
        />
      </div>
    </div>
  );
};
