
import React from 'react';
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Search, Filter, List, LayoutGrid } from "lucide-react";
import { SegmentedControl } from "@/core/ui/library/segmented-control";
import { cn } from "@/core/ui/utils";

export interface ModuleListToolbarProps {
  /**
   * Title component or string (usually CardTitle)
   */
  title: React.ReactNode;
  
  /**
   * Search value
   */
  searchValue?: string;
  
  /**
   * Search change handler
   */
  onSearchChange?: (val: string) => void;
  
  /**
   * Placeholder for search input
   */
  searchPlaceholder?: string;

  /**
   * Current view mode
   */
  viewMode?: 'list' | 'grid';
  
  /**
   * View mode change handler
   */
  onViewModeChange?: (mode: 'list' | 'grid') => void;

  /**
   * Whether the filters panel is open
   */
  isFiltersOpen?: boolean;
  
  /**
   * Handler to toggle filter panel
   */
  onFilterToggle?: () => void;
  
  /**
   * If true, shows an indicator on the filter button
   */
  hasActiveFilters?: boolean;

  /**
   * Primary actions (e.g. New Button) - typically mobile only if header actions are used
   */
  actions?: React.ReactNode;
  
  /**
   * Settings / Import-Export / 3-dots menu
   */
  settings?: React.ReactNode;

  /**
   * Optional custom class
   */
  className?: string;
}

export function ModuleListToolbar({
  title,
  searchValue,
  onSearchChange,
  searchPlaceholder = "Buscar...",
  viewMode,
  onViewModeChange,
  isFiltersOpen,
  onFilterToggle,
  hasActiveFilters,
  actions,
  settings,
  className
}: ModuleListToolbarProps) {
  return (
    <div className={cn("py-2 px-4 bg-background flex flex-col xl:flex-row gap-3 justify-between items-start xl:items-center border-b border-border/40 min-h-[48px]", className)}>
        <div className="flex items-center gap-2 pl-2 text-sm font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent [&_svg]:text-primary">
             {title}
        </div>
        
         {/* Mobile Actions Slot */}
        {actions && (
            <div className="w-full xl:w-auto md:hidden mb-2">
                {actions}
            </div>
        )}

        {/* Right Side Controls */}
        <div className="flex flex-col sm:flex-row items-center gap-2 w-full xl:w-auto justify-end">
            
            {/* Search */}
            {/* Search */}
            {onSearchChange && (
            <div className="relative flex-1 min-w-[200px] sm:max-w-[250px] w-full">
                <Search className="absolute left-3 top-2.5 h-3 w-3 text-muted-foreground/70" />
                <Input 
                    placeholder={searchPlaceholder}
                    className="pl-8 h-8 bg-background border-border/40 focus-visible:bg-background transition-all text-xs" 
                    value={searchValue || ''}
                    onChange={(e) => onSearchChange(e.target.value)}
                />
            </div>
            )}

            {/* View Switcher via SegmentedControl */}
            {onViewModeChange && viewMode && (
                <SegmentedControl
                    value={viewMode}
                    onChange={(val) => onViewModeChange(val as 'list' | 'grid')}
                    options={[
                        { value: 'list', icon: List, title: 'Visualização em Lista' },
                        { value: 'grid', icon: LayoutGrid, title: 'Visualização em Grade' }
                    ]}
                />
            )}

            {/* Filter Button */}
            {onFilterToggle && (
                <Button
                variant={isFiltersOpen ? "secondary" : "ghost"}
                size="icon"
                onClick={onFilterToggle}
                className="h-8 w-8 border-transparent rounded-full hover:bg-muted/50"
                title="Filtros"
                >
                <div className="relative">
                    <Filter className="h-3.5 w-3.5" />
                    {hasActiveFilters && (
                        <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary/80 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary"></span>
                        </span>
                    )}
                </div>
                </Button>
            )}

            {/* Settings / 3-Dots Slot */}
            {settings && (
               <>
                  <div className="h-6 w-px bg-border/50 mx-1 hidden sm:block" />
                  {settings}
               </>
            )}
        </div>
    </div>
  );
}
