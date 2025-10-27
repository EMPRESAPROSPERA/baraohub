// Componente de card do Kanban
import React, { useState } from 'react';
import { Draggable } from '@hello-pangea/dnd';
import { Card } from '@/core/ui/library/card';
import { Badge } from '@/core/ui/library/badge';
import { Button } from '@/core/ui/library/button';
import { DollarSign, User, Check, Phone, Calendar, Tag } from 'lucide-react';
import { KanbanItem } from '../types';

export interface KanbanCardProps {
  item: KanbanItem;
  index: number;
  isSelectionMode: boolean;
  isSelected: boolean;
  onToggleSelection?: () => void;
  onClick?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  columnColor?: string;
  className?: string;
}

export const KanbanCard: React.FC<KanbanCardProps> = ({
  item,
  index,
  isSelectionMode,
  isSelected,
  onToggleSelection,
  onClick,
  onEdit,
  onDelete,
  columnColor = '#3B82F6',
  className = ''
}) => {
  const [isHovered, setIsHovered] = useState(false);

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete?.();
  };

  const handleSelectionClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleSelection?.();
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short'
    });
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const getInitials = (name?: string | null) => {
    if (!name) return 'N';
    const parts = name.split(' ');
    if (parts.length > 1) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0][0]?.toUpperCase() || 'N';
  };

  const getPriorityColor = (priority?: string) => {
    switch (priority) {
      case 'high': return '#EF4444';
      case 'medium': return '#F59E0B';
      case 'low': return '#10B981';
      default: return '#6B7280';
    }
  };

  return (
    <Draggable draggableId={item.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className={`transition-all duration-300 ${
            snapshot.isDragging 
              ? 'rotate-8 scale-105 shadow-2xl z-50' 
              : ''
          }`}
        >
          <Card 
            className={`
              bg-background dark:bg-background rounded-lg p-3 shadow 
              transition-all duration-300 cursor-pointer min-h-[120px] 
              relative group 
              hover:shadow-lg
              ${isSelected ? 'ring-2 ring-blue-500 bg-blue-50/30' : ''}
              ${className}
            `}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onClick={onClick}
          >
            {/* Top Colored Bar */}
            <div 
              className="absolute top-0 left-0 right-0 h-1 rounded-t-lg" 
              style={{ backgroundColor: columnColor }}
            ></div>

            {/* Selection Mode */}
            {isSelectionMode && (
              <div className="absolute top-2 left-2 z-10">
                <Button
                  size="sm"
                  variant="ghost"
                  className={`h-6 w-6 p-0 rounded-full ${
                    isSelected 
                      ? 'bg-blue-500 hover:bg-blue-600 text-white' 
                      : 'bg-white/80 hover:bg-background dark:bg-background text-gray-600'
                  }`}
                  onClick={handleSelectionClick}
                >
                  {isSelected ? <Check className="h-3 w-3" /> : null}
                </Button>
              </div>
            )}

            {/* Content */}
            <div className="flex flex-col space-y-2 mt-2">
              <h4 className="font-semibold text-sm text-foreground dark:text-foreground truncate">
                {item.title}
              </h4>

              {/* Description */}
              {item.description && (
                <p className="text-xs text-muted-foreground dark:text-muted-foreground/80 truncate">
                  {item.description}
                </p>
              )}

              {/* Data */}
              <div className="flex items-center gap-2 text-xs text-muted-foreground dark:text-muted-foreground/70">
                <Calendar className="h-3 w-3" />
                <span>{formatDate(item.created_at)}</span>
              </div>

              {/* Priority Badge */}
              {item.priority && (
                <div className="flex items-center gap-1">
                  <div 
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: getPriorityColor(item.priority) }}
                  ></div>
                  <span className="text-xs text-muted-foreground dark:text-muted-foreground/80 capitalize">
                    {item.priority}
                  </span>
                </div>
              )}

              {/* Footer com Avatar e Valor */}
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center -space-x-1">
                  {/* Avatar do usuário atribuído */}
                  {item.assigned_to ? (
                    <div className="w-6 h-6 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-xs font-bold ring-2 ring-white">
                      {getInitials(item.assigned_to)}
                    </div>
                  ) : (
                    <div className="w-6 h-6 bg-gray-300 rounded-full flex items-center justify-center text-muted-foreground dark:text-muted-foreground/80 text-xs font-bold ring-2 ring-white">
                      <User className="h-3 w-3" />
                    </div>
                  )}
                </div>
                
                {item.value && item.value > 0 ? (
                  <Badge variant="secondary" className="text-xs font-medium bg-green-50 text-green-700 border-green-200">
                    <DollarSign className="h-3 w-3 mr-1" />
                    {formatCurrency(item.value)}
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="text-xs font-medium bg-muted/30 dark:bg-muted/20 text-muted-foreground dark:text-muted-foreground/70 border-border/60 dark:border-border/40">
                    <Tag className="h-3 w-3 mr-1" />
                    Sem Valor
                  </Badge>
                )}
              </div>
            </div>

            {/* Action Buttons - Horizontal Layout at Bottom Right */}
            {!isSelectionMode && (isHovered) && (
              <div className="absolute bottom-2 right-2 z-10 flex gap-1">
                {/* Phone Button */}
                {item.phone && (
                  <Button 
                    size="sm" 
                    variant="ghost"
                    className={`h-6 w-6 p-0 bg-blue-500 hover:bg-blue-600 text-white transition-all ${
                      isHovered ? 'opacity-100 scale-110' : 'opacity-80'
                    }`}
                    onClick={(e) => { e.stopPropagation(); window.open(`tel:${item.phone}`, '_self'); }}
                  >
                    <Phone className="h-3 w-3" />
                  </Button>
                )}

                {/* Edit Button */}
                {onEdit && (
                  <Button 
                    size="sm" 
                    variant="ghost"
                    className={`h-6 w-6 p-0 bg-purple-500 hover:bg-purple-600 text-white transition-all ${
                      isHovered ? 'opacity-100 scale-110' : 'opacity-80'
                    }`}
                    onClick={(e) => { e.stopPropagation(); onEdit(); }}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-edit-3"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                  </Button>
                )}

                {/* Delete Button */}
                {onDelete && (
                  <Button 
                    size="sm" 
                    variant="ghost"
                    className={`h-6 w-6 p-0 bg-red-500 hover:bg-red-600 text-white transition-all ${
                      isHovered ? 'opacity-100 scale-110' : 'opacity-80'
                    }`}
                    onClick={handleDeleteClick}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-trash-2"><polyline points="3,6 5,6 21,6"/><path d="m19,6v14a2,2 0 0,1-2,2H7a2,2 0 0,1-2-2V6m3,0V4a2,2 0 0,1,2-2h4a2,2 0 0,1,2,2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
                  </Button>
                )}
              </div>
            )}
          </Card>
        </div>
      )}
    </Draggable>
  );
};
