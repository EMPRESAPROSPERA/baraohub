import React from "react";
import { cn } from "@/core/ui/utils";
import { useModuleTable } from "./ModuleTableContext";
import { Search } from "lucide-react";
import { Input } from "@/core/ui/library/input";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { 
  Calendar, 
  ChevronDown, 
  Download, 
  FileJson, 
  Filter, 
  MoreVertical, 
  Plus, 
  Settings2,
  Upload
} from "lucide-react";
import { CardTitle } from "@/core/ui/library/card";
import { Package } from "lucide-react"; // Default icon
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/core/ui/library/dropdown-menu";
import { ModuleColumnConfig, ModuleColumnSettings } from "./ModuleColumnSettings";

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

  /** Configuração de Colunas (Se presente, habilita o botão de configurações) */
  columnConfig?: {
    columns: unknown[];
    onSave: (columns: unknown[]) => void;
    defaultColumns: unknown[];
  };

  /** Ações de Dados (Se presente, habilita o menu de 3 pontos) */
  dataActions?: {
    onImport?: () => void;
    onDownloadTemplate?: () => void;
    onExport?: () => void;
    options?: { label: string; icon: unknown; onClick: () => void }[];
  };

  /** Filtro de Data (Opcional) */
  dateRange?: {
    start?: string;
    end?: string;
    onChange?: (start: string, end: string) => void;
  };
  leftContent?: React.ReactNode;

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
  columnConfig,
  dataActions,
  dateRange,
  leftContent,
  className
}: ModuleDataToolbarProps) {
  const tableContext = useModuleTable();
  
  // Se columnConfig não for passado mas houver um contexto, usamos o contexto
  const finalColumnConfig = columnConfig || (tableContext?.columns?.length ? {
    columns: tableContext.columns,
    onSave: tableContext.setColumns,
    defaultColumns: tableContext.defaultColumns,
    settings: tableContext.tableSettings
  } : undefined);

  return (
    <div className={cn(
      "h-16 px-6 bg-muted/5 backdrop-blur-md flex flex-col md:flex-row gap-3 justify-between items-center border-b border-border/20",
      className
    )}>
      {/* Title Section (Left) */}
      <div className="flex items-center gap-2 pl-2 w-full md:w-auto justify-between md:justify-start">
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
        {leftContent}
      </div>

      {/* Mobile Action Button (Visible only on small screens < md) */}
      {mobileAction && (
        <div className="w-full md:hidden mb-2">
           {mobileAction}
        </div>
      )}

      {/* Tools Section (Right) */}
      <div className="flex flex-row items-center gap-2 w-full md:w-auto justify-end overflow-x-auto no-scrollbar py-1">
        
        {/* Search Input */}
        {search && (
          <div className="relative flex-1 min-w-[200px] sm:max-w-[250px] w-full group">
             <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/50 transition-colors group-focus-within:text-primary z-10" />
             {search}
          </div>
        )}

        {/* View Mode Toggle */}
        <div className="flex-shrink-0">
          {viewModeToggle}
        </div>

        {/* Filter Button */}
        {onFilterClick && (
          <Button
            variant={isFiltersOpen ? "secondary" : (activeFiltersCount > 0 ? "outline" : "ghost")}
            size="sm"
            onClick={onFilterClick}
            className={cn(
              "h-8 gap-2 rounded-full border-border/40 transition-all flex-shrink-0",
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
        {onFilterClick && (settings || actions || finalColumnConfig) && (
           <div className="h-4 w-px bg-border/40 mx-1 hidden sm:block flex-shrink-0" />
        )}

        {/* Settings / Extra Actions */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {settings}
          
          {/* Configuração de Colunas Nativa */}
          {finalColumnConfig && (
             <ModuleColumnSettings 
               columns={finalColumnConfig.columns}
               onSave={finalColumnConfig.onSave}
               defaultColumns={finalColumnConfig.defaultColumns}
               settings={finalColumnConfig.settings}
               trigger={
                 <Button 
                   variant="ghost" 
                   size="sm" 
                   className="h-8 w-8 p-0 border-border/40 text-muted-foreground hover:text-foreground"
                   title="Configurações da Tabela"
                 >
                    <Settings2 className="h-3.5 w-3.5" />
                 </Button>
               }
             />
          )}

          {actions}

          {/* Menu de Mais Ações (3 Pontos) */}
          {dataActions && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0 border-border/40">
                  <MoreVertical className="h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel className="text-[10px] uppercase text-muted-foreground tracking-wider font-bold p-2">
                  Gestão de Dados
                </DropdownMenuLabel>
                
                {dataActions.onImport && (
                  <DropdownMenuItem onClick={dataActions.onImport} className="gap-2 text-xs py-2 cursor-pointer">
                    <Upload className="h-3.5 w-3.5" /> Importar Dados
                  </DropdownMenuItem>
                )}
                
                {dataActions.onDownloadTemplate && (
                  <DropdownMenuItem onClick={dataActions.onDownloadTemplate} className="gap-2 text-xs py-2 cursor-pointer">
                    <FileJson className="h-3.5 w-3.5" /> Baixar Template
                  </DropdownMenuItem>
                )}
                
                {dataActions.onExport && (
                  <DropdownMenuItem onClick={dataActions.onExport} className="gap-2 text-xs py-2 cursor-pointer">
                    <Download className="h-3.5 w-3.5" /> Baixar Dados
                  </DropdownMenuItem>
                )}

                {dateRange && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel className="text-[10px] uppercase text-muted-foreground tracking-wider font-bold p-2">
                      Filtrar por Período
                    </DropdownMenuLabel>
                    <DropdownMenuItem className="gap-2 text-xs py-2 cursor-not-allowed opacity-50">
                      <Calendar className="h-3.5 w-3.5" /> Intervalo Personalizado
                    </DropdownMenuItem>
                  </>
                )}

                {dataActions.options?.map((opt, i) => (
                  <DropdownMenuItem key={i} onClick={opt.onClick} className="gap-2 text-xs py-2 cursor-pointer">
                    {opt.icon && <opt.icon className="h-3.5 w-3.5" />} {opt.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </div>
  );
}
