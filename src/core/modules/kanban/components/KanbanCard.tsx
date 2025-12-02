// Componente de card do Kanban
import React, { useState } from 'react';
import { Draggable } from '@hello-pangea/dnd';
import { Card } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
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
              bg-white dark:bg-gray-800 rounded-xl p-4 shadow-md 
              transition-all duration-300 cursor-pointer min-h-[140px] 
              relative group border border-gray-200 dark:border-gray-700
              hover:shadow-xl hover:-translate-y-1
              ${isSelected ? 'ring-2 ring-blue-500 bg-blue-50/50 dark:bg-blue-900/20' : ''}
              ${className}
            `}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onClick={onClick}
          >
            {/* Top Colored Bar - Mais visível */}
            <div 
              className="absolute top-0 left-0 right-0 h-1.5 rounded-t-xl" 
              style={{ backgroundColor: columnColor }}
            ></div>
            
            {/* Left Colored Border - Destaque lateral */}
            <div 
              className="absolute top-0 left-0 bottom-0 w-1 rounded-l-xl" 
              style={{ backgroundColor: columnColor, opacity: 0.6 }}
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
            <div className="flex flex-col space-y-3 mt-1 pl-1">
              <h4 className="font-semibold text-base text-gray-900 dark:text-gray-100 truncate leading-tight">
                {item.title}
              </h4>

              {/* Description */}
              {item.description && (
                <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 leading-relaxed">
                  {item.description}
                </p>
              )}

              {/* Data e Priority Row */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                  <Calendar className="h-3.5 w-3.5" />
                  <span className="font-medium">{formatDate(item.created_at)}</span>
                </div>

                {/* Priority Badge - Melhorado */}
                {item.priority && (
                  <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-700">
                    <div 
                      className="w-2 h-2 rounded-full shadow-sm"
                      style={{ backgroundColor: getPriorityColor(item.priority) }}
                    ></div>
                    <span className="text-xs font-medium text-gray-700 dark:text-gray-300 capitalize">
                      {item.priority}
                    </span>
                  </div>
                )}
              </div>

              {/* Footer com Avatar e Valor */}
              <div className="flex items-center justify-between pt-2 border-t border-gray-200 dark:border-gray-700">
                <div className="flex items-center -space-x-2">
                  {/* Avatar do usu�rio atribu�do */}
                  {item.assigned_to ? (
                    <div className="w-7 h-7 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white text-xs font-bold ring-2 ring-white dark:ring-gray-800 shadow-sm">
                      {getInitials(item.assigned_to)}
                    </div>
                  ) : (
                    <div className="w-7 h-7 bg-gradient-to-br from-gray-300 to-gray-400 rounded-full flex items-center justify-center text-gray-600 dark:text-gray-400 text-xs font-bold ring-2 ring-white dark:ring-gray-800 shadow-sm">
                      <User className="h-3.5 w-3.5" />
                    </div>
                  )}
                </div>
                
                {item.value && item.value > 0 ? (
                  <Badge variant="secondary" className="text-xs font-semibold bg-gradient-to-r from-green-50 to-emerald-50 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-700 shadow-sm">
                    <DollarSign className="h-3.5 w-3.5 mr-1" />
                    {formatCurrency(item.value)}
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-600">
                    <Tag className="h-3.5 w-3.5 mr-1" />
                    Sem Valor
                  </Badge>
                )}
              </div>
            </div>

            {/* Action Buttons - Horizontal Layout at Bottom Right */}
            {!isSelectionMode && (isHovered) && (
              <div className="absolute bottom-3 right-3 z-10 flex gap-1.5 bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-lg p-1 shadow-lg border border-gray-200 dark:border-gray-700">
                {/* Phone Button */}
                {item.phone && (
                  <Button 
                    size="sm" 
                    variant="ghost"
                    className="h-7 w-7 p-0 bg-blue-500 hover:bg-blue-600 text-white transition-all rounded-md shadow-sm hover:shadow-md hover:scale-110"
                    onClick={(e) => { e.stopPropagation(); window.open(`tel:${item.phone}`, '_self'); }}
                  >
                    <Phone className="h-3.5 w-3.5" />
                  </Button>
                )}

                {/* Edit Button */}
                {onEdit && (
                  <Button 
                    size="sm" 
                    variant="ghost"
                    className="h-7 w-7 p-0 bg-purple-500 hover:bg-purple-600 text-white transition-all rounded-md shadow-sm hover:shadow-md hover:scale-110"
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
                    className="h-7 w-7 p-0 bg-red-500 hover:bg-red-600 text-white transition-all rounded-md shadow-sm hover:shadow-md hover:scale-110"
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
