import React from "react";
import { cn } from "@/core/ui/utils";
import { Search } from "lucide-react";
import { Input } from "@/core/ui/library/input";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Filter, ChevronDown, Plus } from "lucide-react";
import { CardTitle } from "@/core/ui/library/card";
import { Package } from "lucide-react"; // Default icon

interface ModuleDataToolbarProps {
  /** Título opcional para a toolbar - Desktop (ex: Catálogo de Produtos) */
  title?: React.ReactNode;
  /** Ícone do título (se title for string) */
  icon?: React.ElementType;
  
  /** Componente de Busca (Input ou similar) */
  search?: React.ReactNode;
  
  /** Callback para abrir filtros */
  onFilterClick?: () => void;
  isFiltersOpen?: boolean;
  activeFiltersCount?: number;
  
  /** Componente ViewToggle (Lista/Grade) */
  viewModeToggle?: React.ReactNode;
  
  /** Componente Settings/Colunas */
  settings?: React.ReactNode;
  
  /** Ações principais Extras (ex: Exportar, etc.) */
  actions?: React.ReactNode;
  
  /** Ação Principal (Mobile Only - geralmente o mesmo botão do SecondaryHeader) */
  mobileAction?: React.ReactNode;

  className?: string;
}

/**
 * Barra de ferramentas padrão para tabelas de dados.
 * Contém Busca, Filtro, ViewToggle e Ações.
 * Layout responsivo:
 * - Desktop: Título à esquerda, Ferramentas à direita.
 * - Mobile: Botão de Ação (full width), Título, Busca (full width), Ferramentas.
 */
export function ModuleDataToolbar({
  title,
  icon: Icon = Package,
  search,
  onFilterClick,
  isFiltersOpen,
  activeFiltersCount = 0,
  viewModeToggle,
  settings,
  actions,
  mobileAction,
  className
}: ModuleDataToolbarProps) {
  return (
    <div className={cn(
      "py-2 px-4 bg-muted/5 flex flex-col xl:flex-row gap-3 justify-between items-start xl:items-center border-b border-border/40 min-h-[48px]",
      className
    )}>
      {/* Title Section (Left) */}
      <div className="flex items-center gap-2 pl-2 w-full xl:w-auto justify-between xl:justify-start">
        {title && (
          typeof title === 'string' ? (
            <CardTitle className="text-sm font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent flex items-center gap-2 tracking-tight mp-text-gradient">
              {Icon && <Icon className="h-4 w-4 text-primary" />}
              {title}
            </CardTitle>
          ) : (
            <div className="text-sm font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent flex items-center gap-2 tracking-tight mp-text-gradient [&_svg]:text-primary">
              {title}
            </div>
          )
        )}
      </div>

      {/* Mobile Action Button (Visible only on small screens < md) */}
      {mobileAction && (
        <div className="w-full xl:w-auto md:hidden mb-2">
           {mobileAction}
        </div>
      )}

      {/* Tools Section (Right) */}
      <div className="flex flex-col sm:flex-row items-center gap-2 w-full xl:w-auto justify-end">
        
        {/* Search Input */}
        {search && (
          <div className="relative flex-1 min-w-[200px] sm:max-w-[250px] w-full group">
             <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/50 transition-colors group-focus-within:text-primary z-10" />
             {search}
          </div>
        )}

        {/* View Mode Toggle */}
        {viewModeToggle}

        {/* Filter Button */}
        {onFilterClick && (
          <Button
            variant={isFiltersOpen ? "secondary" : (activeFiltersCount > 0 ? "outline" : "ghost")}
            size="sm"
            onClick={onFilterClick}
            className={cn(
              "h-8 gap-2 rounded-full border-border/40 transition-all",
              activeFiltersCount > 0 && "border-primary/50 bg-primary/5 text-primary hover:bg-primary/10",
              isFiltersOpen && "bg-muted shadow-inner"
            )}
            title="Filtros Avançados"
          >
            <Filter className="h-3.5 w-3.5" />
            <span className="text-xs font-semibold hidden sm:inline">Filtros</span>
            {activeFiltersCount > 0 && (
              <Badge variant="default" className="h-4 px-1 text-[9px] min-w-[16px] flex items-center justify-center bg-primary text-primary-foreground border-0">
                {activeFiltersCount}
              </Badge>
            )}
            <ChevronDown className={cn("h-3.5 w-3.5 opacity-50 transition-transform duration-200", isFiltersOpen && "rotate-180")} />
          </Button>
        )}

        {/* Separator - Only if items exist on both sides */}
        {(settings || actions) && (
           <div className="h-6 w-px bg-border/50 mx-1 hidden sm:block" />
        )}

        {/* Settings / Extra Actions */}
        {settings}
        {actions}
      </div>
    </div>
  );
}
