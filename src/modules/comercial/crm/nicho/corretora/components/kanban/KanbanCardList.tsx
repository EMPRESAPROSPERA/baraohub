/**
 * Lista de cards do Kanban
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React from 'react';
import { Draggable } from '@hello-pangea/dnd';
import { ModernNegocioCard } from './ModernNegocioCard';
import { Negocio } from '../../services/negociosService';

interface KanbanCardListProps {
  negocios: Negocio[];
  isSelectionMode: boolean;
  onToggleSelection: (negocioId: string) => void;
  isSelected: (negocioId: string) => boolean;
  onViewDetails: (negocio: Negocio) => void;
  onEdit?: (negocio: Negocio) => void;
  onDelete?: (negocioId: string) => void;
  stageColor?: string;
}

export const KanbanCardList = ({
  negocios,
  isSelectionMode,
  onToggleSelection,
  isSelected,
  onViewDetails,
  onEdit,
  onDelete,
  stageColor
}: KanbanCardListProps) => {
  return (
    <div className="space-y-3 px-4">
      {negocios.map((negocio, negocioIndex) => (
        <Draggable key={negocio.id} draggableId={negocio.id} index={negocioIndex}>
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
              <ModernNegocioCard 
                negocio={negocio}
                isSelectionMode={isSelectionMode}
                isSelected={isSelected(negocio.id)}
                onToggleSelection={() => onToggleSelection(negocio.id)}
                onViewDetails={() => onViewDetails(negocio)}
                onEdit={onEdit ? () => onEdit(negocio) : undefined}
                onDelete={onDelete ? () => onDelete(negocio.id) : undefined}
                stageColor={stageColor}
              />
            </div>
          )}
        </Draggable>
      ))}
    </div>
  );
};

