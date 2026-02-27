/**
 * Coluna do Kanban
 * Replicado do mp-consorcio e adaptado para Baron Hub com design tokens
 */

import React, { useEffect, useRef, useState } from 'react';
import { Draggable, Droppable } from '@hello-pangea/dnd';
import { Card, CardContent, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Button } from '@/core/ui/library/button';
import { Badge } from '@/core/ui/library/badge';
import { CheckSquare, Plus, Square } from 'lucide-react';
import { KanbanCardList } from './KanbanCardList';
import { Negocio } from '../../services/negociosService';
import { formatCurrency } from '../../utils/formatters';
import { mapColorToToken } from '@/modules/comercial/crm/utils/colorMappings';

interface FunnelStage {
  id: string;
  name: string;
  color?: string;
  position: number;
  negocios?: Negocio[];
}

interface KanbanColumnProps {
  stage: FunnelStage;
  index: number;
  isSelectionMode: boolean;
  selectedCount: number;
  isDragging: boolean;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onToggleNegocioSelection: (negocioId: string) => void;
  isNegocioSelected: (negocioId: string) => boolean;
  onViewDetails: (negocio: Negocio) => void;
  onEditNegocio?: (negocio: Negocio) => void;
  onDeleteNegocio?: (negocioId: string) => void;
  onCreateNegocio?: (stageId: string, stageName: string) => void;
  selectedFunnelId?: string;
  onUpdateStageColor?: (stageId: string, color: string) => void;
  isColumnEditMode?: boolean;
}

export const KanbanColumn = ({
  stage,
  index,
  isSelectionMode,
  selectedCount,
  isDragging,
  onSelectAll,
  onDeselectAll,
  onToggleNegocioSelection,
  isNegocioSelected,
  onViewDetails,
  onEditNegocio,
  onDeleteNegocio,
  onCreateNegocio,
  selectedFunnelId,
  onUpdateStageColor,
  isColumnEditMode = false
}: KanbanColumnProps) => {
  const negocios = stage.negocios || [];
  const totalValue = negocios.reduce((sum, negocio) => sum + (negocio.value || 0), 0);
  const stageColor = stage.color ? mapColorToToken(stage.color) : mapColorToToken('#A48CF0');

  return (
    <Draggable 
      draggableId={stage.id} 
      index={index}
      isDragDisabled={!isColumnEditMode}
    >
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          className={`kanban-column w-70 flex-shrink-0 ${
            snapshot.isDragging ? 'rotate-2 scale-105 shadow-2xl' : ''
          }`}
          style={{ width: '280px' }}
        >
          <Card 
            className="h-full bg-[--color-card] shadow-md border border-[--color-border] flex flex-col hover:shadow-lg transition-all duration-200" 
            style={{ borderLeftColor: stageColor, borderLeftWidth: '4px' }}
          >
            <CardHeader 
              {...(isColumnEditMode ? provided.dragHandleProps : {})}
              className={`py-2 px-3 pb-1.5 border-b border-[--color-border] bg-[--color-muted]/50 ${
                isColumnEditMode 
                  ? 'cursor-grab active:cursor-grabbing' 
                  : 'cursor-default'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div 
                    className="w-3 h-3 rounded-full cursor-pointer hover:scale-110 transition-transform"
                    style={{ backgroundColor: stageColor }}
                  ></div>
                  <CardTitle className="text-xs font-semibold text-[--color-foreground]">
                    {stage.name}
                  </CardTitle>
                </div>
                <div className="flex items-center gap-1.5">
                  <Badge variant="secondary" className="text-[10px] bg-[--color-muted] text-[--color-foreground] border border-[--color-border] px-1.5 py-0.5">
                    {negocios.length}
                  </Badge>
                </div>
              </div>
              
              {/* Selection Controls */}
              {isSelectionMode && (
                <div className="flex items-center gap-2 pt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={selectedCount > 0 ? onDeselectAll : onSelectAll}
                    className="flex items-center gap-1 text-xs"
                  >
                    {selectedCount > 0 ? (
                      <>
                        <CheckSquare className="h-3 w-3" />
                        Desmarcar ({selectedCount})
                      </>
                    ) : (
                      <>
                        <Square className="h-3 w-3" />
                        Marcar Todos
                      </>
                    )}
                  </Button>
                </div>
              )}

              {/* Total Value */}
              <div className="pt-1">
                <p className="text-[10px] font-medium text-[--color-success]">
                  Total: {totalValue > 0 ? formatCurrency(totalValue) : 'R$ 0,00'}
                </p>
              </div>
            </CardHeader>

            <CardContent className="pt-2 flex-1 overflow-hidden flex flex-col px-2 pb-1.5">
              <Droppable droppableId={stage.id} type="NEGOCIO">
                {(provided, snapshot) => (
                  <div className="flex-1 flex flex-col h-full justify-between">
                    <div
                      {...provided.droppableProps}
                      ref={provided.innerRef}
                      className={`space-y-2 flex-1 overflow-y-auto transition-colors duration-200 kanban-column-scroll ${
                        snapshot.isDraggingOver ? 'bg-[--color-primary]/10 ring-2 ring-[--color-primary]' : ''
                      }`}
                      style={{
                        maxHeight: 'calc(100% - 40px)'
                      }}
                    >
                      <KanbanCardList
                        negocios={negocios}
                        isSelectionMode={isSelectionMode}
                        onToggleSelection={onToggleNegocioSelection}
                        isSelected={isNegocioSelected}
                        onViewDetails={onViewDetails}
                        onEdit={onEditNegocio}
                        onDelete={onDeleteNegocio}
                        stageColor={stageColor}
                      />
                      {provided.placeholder}
                    </div>
                    
                    {/* Botão Add Task */}
                    <div className="flex-shrink-0 p-1.5">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => onCreateNegocio?.(stage.id, stage.name)}
                        className="w-full h-7 text-[10px] text-[--color-muted-foreground] hover:text-[--color-foreground] hover:bg-[--color-muted] border border-dashed border-[--color-border] hover:border-[--color-primary] transition-all duration-200 rounded-lg"
                      >
                        <Plus className="h-2.5 w-2.5 mr-1" />
                        Add task
                      </Button>
                    </div>
                  </div>
                )}
              </Droppable>
            </CardContent>
          </Card>
        </div>
      )}
    </Draggable>
  );
};

