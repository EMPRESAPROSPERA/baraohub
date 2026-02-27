/**
 * Header do Kanban
 * Replicado do mp-consorcio e adaptado para Baron Hub com design tokens
 */

import React from 'react';
import { Button } from '@/core/ui/library/button';
import { Badge } from '@/core/ui/library/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/core/ui/library/select';
import { ChevronDown, MoreVertical, Plus, Trash2, Users, X } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/core/ui/library/dropdown-menu';
import { useToast } from "@/core/ui/hooks/useToast";
import { AvailableFunnel } from '../../hooks/useAvailableFunnels';

interface KanbanHeaderProps {
  selectedFunnelId: string;
  funnels: AvailableFunnel[];
  isSelectionMode: boolean;
  totalSelected: number;
  onFunnelChange: (funnelId: string) => void;
  onToggleSelectionMode: () => void;
  onBulkDelete: () => void;
  onCancelSelection: () => void;
  onCreateNegocio: () => void;
  onImportComplete: () => void;
  onToggleColumnEditMode?: () => void;
  isColumnEditMode?: boolean;
}

export const KanbanHeader = ({
  selectedFunnelId,
  funnels,
  isSelectionMode,
  totalSelected,
  onFunnelChange,
  onToggleSelectionMode,
  onBulkDelete,
  onCancelSelection,
  onCreateNegocio,
  onImportComplete,
  onToggleColumnEditMode,
  isColumnEditMode = false
}: KanbanHeaderProps) => {
  const { toast } = useToast();
  const hasFunnelSelected = !!selectedFunnelId && selectedFunnelId !== 'all';

  return (
    <div className="relative overflow-hidden bg-[--color-card] rounded-xl shadow-lg border border-[--color-border] backdrop-blur-sm">
      <div className="relative z-10 px-3 py-2">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-1.5">
          {/* Seção Esquerda - Seleção de Funil */}
          <div className="flex flex-col lg:flex-row items-start lg:items-center gap-2 min-w-0 flex-1">
            <div className="flex items-center gap-2 min-w-0 w-full lg:w-auto">
              <div className="flex items-center gap-1.5 px-2 py-1 bg-[--color-muted] rounded-lg border border-[--color-border] shadow-sm">
                <div className="w-2 h-2 bg-gradient-to-r from-[--color-primary] to-[--color-primary]/80 rounded-full"></div>
                <span className="text-xs font-semibold text-[--color-foreground]">Funil</span>
              </div>
              
              <Select value={selectedFunnelId} onValueChange={onFunnelChange}>
                <SelectTrigger className="w-full sm:w-80 lg:w-72 h-8 text-xs bg-[--color-card] border-[--color-border] shadow-sm hover:shadow-md transition-all duration-200 rounded-lg min-w-0">
                  <SelectValue placeholder="Selecione um funil" className="truncate text-left" />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-[--color-border] shadow-xl">
                  {funnels && funnels.length > 0 && (
                    <>
                      <div className="px-3 py-2 text-xs font-semibold text-[--color-muted-foreground] bg-[--color-muted] border-b border-[--color-border]">
                        📊 Funis Disponíveis
                      </div>
                      {funnels.map((funnel) => (
                        <SelectItem key={funnel.id} value={funnel.id} className="rounded-lg mx-2 my-1">
                          <div className="flex items-center gap-3 min-w-0 w-full">
                            <span className="font-medium truncate flex-1">{funnel.name}</span>
                            {funnel.type && (
                              <Badge variant="default" className="text-xs bg-[--color-primary] text-white border-0 flex-shrink-0">
                                {funnel.type}
                              </Badge>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Seção Direita - Ações */}
          <div className="flex items-center gap-3">
            {isSelectionMode ? (
              <>
                <div className="flex items-center gap-3 px-4 py-2 bg-[--color-destructive]/10 border border-[--color-destructive]/20 rounded-xl">
                  <Badge variant="outline" className="px-3 py-1 bg-[--color-card] border-[--color-destructive]/20 text-[--color-destructive]">
                    {totalSelected} selecionados
                  </Badge>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={onBulkDelete}
                    disabled={totalSelected === 0}
                    className="h-9 px-4 rounded-lg shadow-sm hover:shadow-md transition-all duration-200"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Excluir
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onCancelSelection}
                    className="h-9 px-4 rounded-lg border-[--color-border] hover:border-[--color-border] shadow-sm hover:shadow-md transition-all duration-200"
                  >
                    <X className="h-4 w-4 mr-2" />
                    Cancelar
                  </Button>
                </div>
              </>
            ) : (
              <>
                <Button
                  variant="default"
                  size="sm"
                  onClick={onCreateNegocio}
                  disabled={!hasFunnelSelected}
                  className="h-7 px-3 rounded-lg bg-[--color-primary] text-white hover:bg-[--color-primary]/90 shadow-sm hover:shadow-md transition-all duration-200 text-xs font-medium"
                >
                  <Plus className="h-3 w-3 mr-1.5" />
                  Novo Negócio
                </Button>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button 
                      variant="outline" 
                      size="sm"
                      className="h-7 px-3 rounded-lg border-[--color-border] hover:border-[--color-border] shadow-sm hover:shadow-md transition-all duration-200 bg-[--color-card] text-xs font-medium"
                    >
                      <Users className="h-3 w-3 mr-1.5" />
                      <span className="font-medium">Selecionar</span>
                      <ChevronDown className="h-3 w-3 ml-1.5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuItem onClick={onToggleSelectionMode}>
                      <Users className="h-4 w-4 mr-2" />
                      <span>Selecionar Negócios</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                {onToggleColumnEditMode && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onToggleColumnEditMode}
                    className={`h-7 px-2 rounded-lg border-[--color-border] hover:border-[--color-border] shadow-sm hover:shadow-md transition-all duration-200 ${
                      isColumnEditMode 
                        ? 'bg-[--color-primary]/10 border-[--color-primary] text-[--color-primary]' 
                        : 'bg-[--color-card]'
                    }`}
                    title={isColumnEditMode ? 'Sair do modo de edição de colunas' : 'Editar colunas'}
                  >
                    <MoreVertical className="h-3 w-3" />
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

