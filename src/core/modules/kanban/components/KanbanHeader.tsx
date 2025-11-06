// Componente de header do Kanban
import React from 'react';
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { MoreVertical, Users } from 'lucide-react';
import { KanbanColumn as KanbanColumnType, KanbanConfig } from '../types';

export interface KanbanHeaderProps {
  columns: KanbanColumnType[];
  isSelectionMode: boolean;
  selectedCount: number;
  onToggleSelectionMode: () => void;
  onToggleColumnEditMode: () => void;
  isColumnEditMode: boolean;
  config: KanbanConfig;
}

export const KanbanHeader: React.FC<KanbanHeaderProps> = ({
  columns,
  isSelectionMode,
  selectedCount,
  onToggleSelectionMode,
  onToggleColumnEditMode,
  isColumnEditMode,
  config
}) => {
  const totalItems = columns.reduce((sum, column) => sum + (column.items?.length || 0), 0);

  return (
    <div className="relative overflow-hidden bg-gradient-to-r from-muted/30 dark:from-muted/20 via-background dark:via-background to-muted/30 dark:to-muted/20 rounded-lg shadow-sm border border-border/60 dark:border-border/40 backdrop-blur-sm">
      {/* Decoração de fundo */}
      <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 via-purple-500/5 to-pink-500/5"></div>
      
      <div className="relative z-10 px-3 py-2">
        {/* Layout Principal */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-2">
          
          {/* Seção Esquerda - Informações */}
          <div className="flex flex-col lg:flex-row items-start lg:items-center gap-2 min-w-0 flex-1">
            {/* Título e Estatísticas */}
            <div className="flex items-center gap-2 min-w-0 w-full lg:w-auto">
              <div className="flex items-center gap-2 px-2 py-1.5 bg-white/80 rounded-lg border border-border/60 dark:border-border/40 shadow-sm">
                <div className="w-2 h-2 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full"></div>
                <span className="text-xs font-semibold text-foreground dark:text-foreground">Kanban Board</span>
              </div>
              
              {/* Estatísticas */}
              <div className="flex items-center gap-1.5">
                <Badge variant="secondary" className="text-[10px] bg-blue-50 text-blue-700 border-blue-200 px-1.5 py-0">
                  {columns.length} colunas
                </Badge>
                <Badge variant="secondary" className="text-[10px] bg-green-50 text-green-700 border-green-200 px-1.5 py-0">
                  {totalItems} itens
                </Badge>
              </div>
            </div>
          </div>

          {/* Seção Direita - Ações */}
          <div className="flex items-center gap-2">
            {isSelectionMode ? (
              <>
                {/* Modo Seleção Ativo */}
                <div className="flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-red-50 to-pink-50 border border-red-200/60 rounded-lg">
                  <Badge variant="outline" className="px-2 py-0.5 bg-white/80 border-red-200/60 text-red-700 text-[10px]">
                    {selectedCount} selecionados
                  </Badge>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onToggleSelectionMode}
                    className="h-7 px-3 rounded-lg border-border/60 dark:border-border/40 hover:border-slate-300/60 shadow-sm hover:shadow-md transition-all duration-200 text-xs"
                  >
                    <Users className="h-3.5 w-3.5 mr-1.5" />
                    Cancelar
                  </Button>
                </div>
              </>
            ) : (
              <>
                {/* Modo Normal */}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onToggleSelectionMode}
                  className="h-8 px-3 rounded-lg border-border/60 dark:border-border/40 hover:border-slate-300/60 shadow-sm hover:shadow-md transition-all duration-200 bg-white/80 text-xs"
                >
                  <Users className="h-3.5 w-3.5 mr-1.5" />
                  <span className="font-medium">Selecionar</span>
                </Button>

                {/* Botão de Edição de Colunas */}
                {config.allowColumnEdit && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onToggleColumnEditMode}
                    className={`h-8 px-2 rounded-lg border-border/60 dark:border-border/40 hover:border-slate-300/60 shadow-sm hover:shadow-md transition-all duration-200 ${
                      isColumnEditMode 
                        ? 'bg-blue-50 border-blue-200 text-blue-700' 
                        : 'bg-white/80'
                    }`}
                    title={isColumnEditMode ? 'Sair do modo de edição de colunas' : 'Editar colunas'}
                  >
                    <MoreVertical className="h-3.5 w-3.5" />
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
