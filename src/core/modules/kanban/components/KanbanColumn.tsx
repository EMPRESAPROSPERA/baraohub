// Componente de coluna do Kanban
import React, { useEffect, useRef, useState } from 'react';
import { Draggable, Droppable } from '@hello-pangea/dnd';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { CheckSquare, Plus, Square } from 'lucide-react';
import { KanbanCard } from './KanbanCard';
import { KanbanColumn as KanbanColumnType, KanbanConfig, KanbanItem } from '../types';

export interface KanbanColumnProps {
  column: KanbanColumnType;
  index: number;
  isSelectionMode: boolean;
  isColumnEditMode: boolean;
  selectedCount: number;
  
  // Handlers
  onItemClick: (item: KanbanItem) => void;
  onItemEdit?: (item: KanbanItem) => void;
  onItemDelete: (itemId: string) => void;
  onItemCreate: (columnId: string, columnName: string) => void;
  onColumnEdit: (columnId: string, updates: Partial<KanbanColumnType>) => void;
  onToggleItemSelection: (itemId: string) => void;
  isItemSelected: (itemId: string) => boolean;
  
  // Renderiza��o customizada
  renderItem?: (item: KanbanItem) => React.ReactNode;
  
  // Classes CSS
  columnClassName?: string;
  itemClassName?: string;
  
  // Configura��o
  config: KanbanConfig;
}

export const KanbanColumn: React.FC<KanbanColumnProps> = ({
  column,
  index,
  isSelectionMode,
  isColumnEditMode,
  selectedCount,
  onItemClick,
  onItemEdit,
  onItemDelete,
  onItemCreate,
  onColumnEdit,
  onToggleItemSelection,
  isItemSelected,
  renderItem,
  columnClassName = '',
  itemClassName = '',
  config
}) => {
  const [isColorPickerOpen, setIsColorPickerOpen] = useState(false);
  const [localColumnColor, setLocalColumnColor] = useState(column.color || '#3B82F6');
  const colorPickerRef = useRef<HTMLDivElement>(null);
  
  const items = column.items || [];
  const totalValue = items.reduce((sum, item) => sum + (item.value || 0), 0);
  const columnColor = localColumnColor;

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

  // Cores dispon�veis para o seletor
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
    setLocalColumnColor(color);
    onColumnEdit(column.id, { color });
    setIsColorPickerOpen(false);
  };

  const handleSelectAll = () => {
    items.forEach(item => {
      if (!isItemSelected(item.id)) {
        onToggleItemSelection(item.id);
      }
    });
  };

  const handleDeselectAll = () => {
    items.forEach(item => {
      if (isItemSelected(item.id)) {
        onToggleItemSelection(item.id);
      }
    });
  };

  return (
    <Draggable 
      draggableId={column.id} 
      index={index}
      isDragDisabled={!isColumnEditMode}
    >
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          className={`kanban-column w-70 flex-shrink-0 ${
            snapshot.isDragging ? 'rotate-2 scale-105 shadow-2xl' : ''
          } ${columnClassName}`}
          style={{ width: '280px' }}
        >
          <Card 
            className="h-full bg-gradient-to-br from-white via-gray-50/50 to-white dark:from-gray-800 dark:via-gray-800/90 dark:to-gray-800 shadow-lg border border-gray-200 dark:border-gray-700 flex flex-col hover:shadow-xl transition-all duration-300 rounded-xl overflow-hidden" 
            style={{ borderLeftColor: columnColor, borderLeftWidth: '5px' }}
          >
            <CardHeader 
              {...(isColumnEditMode ? provided.dragHandleProps : {})}
              className={`py-3 px-4 pb-2.5 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-gray-50/80 dark:from-gray-700/50 to-white dark:to-gray-800 ${
                isColumnEditMode 
                  ? 'cursor-grab active:cursor-grabbing' 
                  : 'cursor-default'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="relative">
                    <div 
                      className="w-3.5 h-3.5 rounded-full cursor-pointer hover:scale-125 transition-transform shadow-sm ring-2 ring-white dark:ring-gray-700"
                      style={{ backgroundColor: columnColor }}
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
                                {columnColor === color && (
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
                  <CardTitle className="text-sm font-bold text-gray-900 dark:text-gray-100 tracking-tight">
                    {column.name}
                  </CardTitle>
                </div>
                <div className="flex items-center gap-2">
                  {config.showItemCount && (
                    <Badge variant="secondary" className="text-xs font-bold bg-gradient-to-r from-blue-500 to-purple-500 text-white border-0 px-2 py-0.5 shadow-sm">
                      {items.length}
                    </Badge>
                  )}
                  <div className="flex gap-1">
                    <div className="w-1.5 h-1.5 bg-gray-400 dark:bg-gray-500 rounded-full"></div>
                    <div className="w-1.5 h-1.5 bg-gray-400 dark:bg-gray-500 rounded-full"></div>
                    <div className="w-1.5 h-1.5 bg-gray-400 dark:bg-gray-500 rounded-full"></div>
                  </div>
                </div>
              </div>
              
              {/* Selection Controls */}
              {isSelectionMode && (
                <div className="flex items-center gap-2 pt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={selectedCount > 0 ? handleDeselectAll : handleSelectAll}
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
              {config.showColumnCount && totalValue > 0 && (
                <div className="pt-1">
                  <p className="text-[10px] font-medium bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
                    Total: {new Intl.NumberFormat('pt-BR', {
                      style: 'currency',
                      currency: 'BRL'
                    }).format(totalValue)}
                  </p>
                </div>
              )}
            </CardHeader>

            <CardContent className="pt-1 flex-1 overflow-hidden flex flex-col px-2 pb-1">
              <Droppable droppableId={column.id} type="ITEM">
                {(provided, snapshot) => (
                  <div className="flex-1 flex flex-col h-full justify-between">
                    <div
                      {...provided.droppableProps}
                      ref={provided.innerRef}
                      className={`space-y-3 flex-1 overflow-y-auto transition-colors duration-300 kanban-column-scroll px-1 ${
                        snapshot.isDraggingOver ? 'bg-gradient-to-br from-blue-50/90 to-purple-50/90 dark:from-blue-900/20 dark:to-purple-900/20 ring-2 ring-blue-400 dark:ring-blue-500 rounded-lg' : ''
                      }`}
                      style={{
                        maxHeight: 'calc(100% - 40px)' // Reserva espa�o para o bot�o (reduzido)
                      }}
                    >
                      {items.map((item, itemIndex) => (
                        <div key={item.id}>
                          {renderItem ? (
                            renderItem(item)
                          ) : (
                            <KanbanCard
                              item={item}
                              index={itemIndex}
                              isSelectionMode={isSelectionMode}
                              isSelected={isItemSelected(item.id)}
                              onToggleSelection={() => onToggleItemSelection(item.id)}
                              onClick={() => onItemClick(item)}
                              onEdit={onItemEdit ? () => onItemEdit(item) : undefined}
                              onDelete={() => onItemDelete(item.id)}
                              columnColor={columnColor}
                              className={itemClassName}
                            />
                          )}
                        </div>
                      ))}
                      {provided.placeholder}
                    </div>
                    
                    {/* Bot�o Add Item - Fixo na parte inferior */}
                    <div className="flex-shrink-0 p-2">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => onItemCreate(column.id, column.name)}
                        className="w-full h-8 text-xs font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 dark:hover:from-blue-900/20 dark:hover:to-purple-900/20 border border-dashed border-gray-300 dark:border-gray-600 hover:border-blue-400 dark:hover:border-blue-500 transition-all duration-200 rounded-lg shadow-sm hover:shadow-md"
                      >
                        <Plus className="h-3.5 w-3.5 mr-1.5" />
                        Add item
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
