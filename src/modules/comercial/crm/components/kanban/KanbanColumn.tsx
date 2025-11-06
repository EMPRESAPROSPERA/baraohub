
import React, { useState, useEffect, useRef } from 'react';
import { Droppable, Draggable } from '@hello-pangea/dnd';
import { Card, CardContent, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Button } from '@/core/ui/library/button';
import { Badge } from '@/core/ui/library/badge';
import { Plus, CheckSquare, Square, GripVertical } from 'lucide-react';
import { KanbanCardList } from './KanbanCardList';
import { Negocio } from '../../hooks/useNegocios';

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
  const [isColorPickerOpen, setIsColorPickerOpen] = useState(false);
  const [localStageColor, setLocalStageColor] = useState(stage.color || '#A48CF0');
  const colorPickerRef = useRef<HTMLDivElement>(null);
  const negocios = stage.negocios || [];
  const totalValue = negocios.reduce((sum, negocio) => sum + (negocio.value || 0), 0);
  const stageColor = localStageColor;

  // Fechar seletor ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (colorPickerRef.current && !colorPickerRef.current.contains(event.target as Node)) {
        setIsColorPickerOpen(false);
      }
    };

    if (isColorPickerOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isColorPickerOpen]);

  const colors = [
    // Grayscale
    '#000000', '#1a1a1a', '#333333', '#4d4d4d', '#666666', '#808080', '#999999', '#b3b3b3', '#cccccc', '#e6e6e6',
    // Row 1 - Dark colors
    '#8b0000', '#ff4500', '#ffa500', '#9acd32', '#00ced1', '#1e90ff', '#8a2be2', '#ff1493', '#ff6347', '#32cd32',
    // Row 2 - Medium colors
    '#dc143c', '#ff8c00', '#ffd700', '#adff2f', '#00ffff', '#4169e1', '#9932cc', '#ff69b4', '#ff7f50', '#00ff00',
    // Row 3 - Light colors
    '#ff6b6b', '#ffa726', '#ffeb3b', '#8bc34a', '#26c6da', '#42a5f5', '#ab47bc', '#ec407a', '#ff7043', '#66bb6a',
    // Row 4 - Pastel colors
    '#ffcdd2', '#ffe0b2', '#fff9c4', '#c8e6c9', '#b2ebf2', '#bbdefb', '#e1bee7', '#f8bbd9', '#ffccbc', '#a5d6a7'
  ];

  const themeColors = [
    '#ffffff', '#000000', '#f5f5f5', '#333333', '#2196f3', 
    '#00bcd4', '#e91e63', '#ff9800', '#ffeb3b', '#4caf50'
  ];

  const customColors = [
    '#f0f0f0', '#c0c0c0', '#808080'
  ];

  const handleColorChange = (color: string) => {
    setLocalStageColor(color);
    onUpdateStageColor?.(stage.id, color);
    setIsColorPickerOpen(false);
  };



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
          <Card className="h-full bg-gradient-to-br from-white to-muted/30 dark:to-muted/20/50 shadow-md border border-border/60 dark:border-border/40 flex flex-col hover:shadow-lg transition-all duration-200" 
                style={{ borderLeftColor: stageColor, borderLeftWidth: '4px' }}>
            <CardHeader 
              {...(isColumnEditMode ? provided.dragHandleProps : {})}
              className={`py-2 px-3 pb-1.5 border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-muted/30 dark:from-muted/20/50 to-white ${
                isColumnEditMode 
                  ? 'cursor-grab active:cursor-grabbing' 
                  : 'cursor-default'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <div 
                      className="w-3 h-3 rounded-full cursor-pointer hover:scale-110 transition-transform"
                      style={{ backgroundColor: stageColor }}
                      onClick={() => setIsColorPickerOpen(!isColorPickerOpen)}
                    ></div>
                    {isColorPickerOpen && (
                      <div 
                        ref={colorPickerRef}
                        className="absolute top-6 left-0 z-[99999] bg-background dark:bg-background border border-border/60 dark:border-border/40 rounded-lg shadow-lg p-3" 
                        style={{ width: '230px', minWidth: '230px', height: 'auto', maxHeight: '300px' }}
                      >
                        {/* Main Color Grid */}
                        <div className="grid grid-cols-10 gap-0.5 mb-2">
                          {colors.map((color) => (
                            <div
                              key={color}
                              className="w-4 h-4 rounded-full cursor-pointer hover:scale-110 transition-transform border border-gray-300"
                              style={{ backgroundColor: color }}
                              onClick={() => handleColorChange(color)}
                            />
                          ))}
                        </div>

                        {/* Theme Section */}
                        <div className="mb-2">
                          <div className="flex items-center gap-1 mb-1">
                            <span className="text-xs font-medium text-foreground dark:text-foreground">THEME</span>
                            <svg className="w-3 h-3 text-muted-foreground dark:text-muted-foreground/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                            </svg>
                          </div>
                          <div className="flex gap-0.5">
                            {themeColors.map((color, index) => (
                              <div
                                key={color}
                                className="w-4 h-4 rounded-full cursor-pointer hover:scale-110 transition-transform border border-gray-300 relative"
                                style={{ backgroundColor: color }}
                                onClick={() => handleColorChange(color)}
                              >
                                {stageColor === color && (
                                  <div className="absolute inset-0 flex items-center justify-center">
                                    <svg className="w-2 h-2 text-white" fill="currentColor" viewBox="0 0 20 20">
                                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                    </svg>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Custom Section */}
                        <div>
                          <div className="flex items-center gap-1 mb-1">
                            <span className="text-xs font-medium text-foreground dark:text-foreground">CUSTOM</span>
                          </div>
                          <div className="flex items-center gap-0.5">
                            {customColors.map((color) => (
                              <div
                                key={color}
                                className="w-4 h-4 rounded-full cursor-pointer hover:scale-110 transition-transform border border-gray-300"
                                style={{ backgroundColor: color }}
                                onClick={() => handleColorChange(color)}
                              />
                            ))}
                            <div className="w-4 h-4 rounded-full cursor-pointer hover:scale-110 transition-transform border-2 border-dashed border-gray-400 flex items-center justify-center">
                              <svg className="w-2 h-2 text-muted-foreground dark:text-muted-foreground/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                              </svg>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                  <CardTitle className="text-xs font-semibold text-foreground dark:text-foreground">
                    {stage.name}
                  </CardTitle>
                </div>
                <div className="flex items-center gap-1.5">
                  <Badge variant="secondary" className="text-[10px] bg-gradient-to-r from-blue-50 to-purple-50 text-foreground dark:text-foreground border border-border/60 dark:border-border/40 px-1.5 py-0.5">
                    {negocios.length}
                  </Badge>
                  <div className="flex gap-1">
                    <div className="w-1 h-1 bg-gray-300 rounded-full"></div>
                    <div className="w-1 h-1 bg-gray-300 rounded-full"></div>
                    <div className="w-1 h-1 bg-gray-300 rounded-full"></div>
                  </div>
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
                <p className="text-[10px] font-medium bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
                  Total: {totalValue > 0 ? new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL'
                  }).format(totalValue) : 'R$ 0,00'}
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
                        snapshot.isDraggingOver ? 'bg-gradient-to-br from-blue-50/80 to-purple-50/80 ring-2 ring-blue-300' : ''
                      }`}
                      style={{
                        maxHeight: 'calc(100% - 40px)' // Reserva espaço para o botão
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
                    
                    {/* Botão Add Task - Fixo na parte inferior */}
                    <div className="flex-shrink-0 p-1.5">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => onCreateNegocio?.(stage.id, stage.name)}
                        className="w-full h-7 text-[10px] text-muted-foreground dark:text-muted-foreground/70 hover:text-foreground dark:text-foreground hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 border border-dashed border-slate-300 hover:border-slate-400 transition-all duration-200 rounded-lg"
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

          {/* Botão Nova Proposta para etapa GANHO do funil VENDAS ADM */}
          {selectedFunnelId === '4086e01a-3316-414e-8cf7-491695e8fa9f' && 
           stage.name.toUpperCase() === 'GANHO' && 
           onCreateNegocio && (
            <div className="mt-3">
              <Button
                onClick={() => onCreateNegocio(stage.id, stage.name)}
                variant="outline"
                size="sm"
                className="w-full text-xs"
              >
                <Plus className="h-3 w-3 mr-1" />
                Nova Proposta
              </Button>
            </div>
          )}

        </div>
      )}
    </Draggable>
  );
};
