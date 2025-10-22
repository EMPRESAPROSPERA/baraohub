// Componente de header do Kanban
import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
    <div className="relative overflow-hidden bg-gradient-to-r from-slate-50 via-white to-slate-50 rounded-2xl shadow-lg border border-slate-200/60 backdrop-blur-sm">
      {/* Decoração de fundo */}
      <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 via-purple-500/5 to-pink-500/5"></div>
      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-400/10 to-purple-600/10 rounded-full -translate-y-16 translate-x-16"></div>
      <div className="absolute bottom-0 left-0 w-24 h-24 bg-gradient-to-tr from-green-400/10 to-blue-600/10 rounded-full translate-y-12 -translate-x-12"></div>
      
      <div className="relative z-10 p-6">
        {/* Layout Principal */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          
          {/* Seção Esquerda - Informações */}
          <div className="flex flex-col lg:flex-row items-start lg:items-center gap-4 min-w-0 flex-1">
            {/* Título e Estatísticas */}
            <div className="flex items-center gap-3 min-w-0 w-full lg:w-auto">
              <div className="flex items-center gap-2 px-3 py-2 bg-white/80 rounded-xl border border-slate-200/60 shadow-sm">
                <div className="w-2 h-2 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full"></div>
                <span className="text-sm font-semibold text-slate-700">Kanban Board</span>
              </div>
              
              {/* Estatísticas */}
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                  {columns.length} colunas
                </Badge>
                <Badge variant="secondary" className="text-xs bg-green-50 text-green-700 border-green-200">
                  {totalItems} itens
                </Badge>
              </div>
            </div>
          </div>

          {/* Seção Direita - Ações */}
          <div className="flex items-center gap-3">
            {isSelectionMode ? (
              <>
                {/* Modo Seleção Ativo */}
                <div className="flex items-center gap-3 px-4 py-2 bg-gradient-to-r from-red-50 to-pink-50 border border-red-200/60 rounded-xl">
                  <Badge variant="outline" className="px-3 py-1 bg-white/80 border-red-200/60 text-red-700">
                    {selectedCount} selecionados
                  </Badge>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onToggleSelectionMode}
                    className="h-9 px-4 rounded-lg border-slate-200/60 hover:border-slate-300/60 shadow-sm hover:shadow-md transition-all duration-200"
                  >
                    <Users className="h-4 w-4 mr-2" />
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
                  className="h-10 px-4 rounded-xl border-slate-200/60 hover:border-slate-300/60 shadow-sm hover:shadow-md transition-all duration-200 bg-white/80"
                >
                  <Users className="h-4 w-4 mr-2" />
                  <span className="font-medium">Selecionar</span>
                </Button>

                {/* Botão de Edição de Colunas */}
                {config.allowColumnEdit && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onToggleColumnEditMode}
                    className={`h-10 px-3 rounded-xl border-slate-200/60 hover:border-slate-300/60 shadow-sm hover:shadow-md transition-all duration-200 ${
                      isColumnEditMode 
                        ? 'bg-blue-50 border-blue-200 text-blue-700' 
                        : 'bg-white/80'
                    }`}
                    title={isColumnEditMode ? 'Sair do modo de edição de colunas' : 'Editar colunas'}
                  >
                    <MoreVertical className="h-4 w-4" />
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
