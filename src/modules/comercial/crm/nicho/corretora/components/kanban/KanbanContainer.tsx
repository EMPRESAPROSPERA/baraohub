/**
 * Container do Kanban
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React from 'react';
import { DragDropContext, DropResult, Droppable } from '@hello-pangea/dnd';
import { KanbanColumn } from './KanbanColumn';
import { Negocio } from '../../services/negociosService';

interface StageWithNegocios {
  id: string;
  name: string;
  position: number;
  color?: string;
  negocios?: Negocio[];
}

interface KanbanContainerProps {
  mappedStages: StageWithNegocios[];
  isSelectionMode: boolean;
  isDragging: boolean;
  selectedFunnelId: string;
  onDragStart: (start: unknown) => void;
  onDragEnd: (result: DropResult) => void;
  onSelectAll: (stageId: string, negocios: Negocio[]) => void;
  onDeselectAll: (stageId: string) => void;
  onToggleSelection: (negocioId: string, stageId: string, negocios: Negocio[]) => void;
  onViewDetails: (negocio: Negocio) => void;
  onEditNegocio?: (negocio: Negocio) => void;
  onDeleteNegocio: (negocioId: string) => void;
  onCreateNegocio: (stageId: string, stageName: string) => void;
  getColumnSelectionCount: (stageId: string) => number;
  isNegocioSelected: (negocioId: string, stageId: string) => boolean;
  isColumnEditMode?: boolean;
}

export const KanbanContainer = ({
  mappedStages,
  isSelectionMode,
  isDragging,
  selectedFunnelId,
  onDragStart,
  onDragEnd,
  onSelectAll,
  onDeselectAll,
  onToggleSelection,
  onViewDetails,
  onEditNegocio,
  onDeleteNegocio,
  onCreateNegocio,
  getColumnSelectionCount,
  isNegocioSelected,
  isColumnEditMode = false
}: KanbanContainerProps) => {
  return (
    <DragDropContext onDragEnd={onDragEnd} onDragStart={onDragStart}>
      <Droppable droppableId="board" type="STAGE" direction="horizontal">
        {(provided) => (
          <div
            {...provided.droppableProps}
            ref={provided.innerRef}
            className="kanban-scroll-container flex gap-3 overflow-x-auto overflow-y-hidden h-full pb-3 px-3"
            style={{ 
              height: '100%',
              width: '100%',
              position: 'relative',
              overflow: 'auto'
            }}
          >
            {mappedStages?.map((stage, index) => (
              <KanbanColumn
                key={stage.id}
                stage={stage}
                index={index}
                isSelectionMode={isSelectionMode}
                selectedCount={getColumnSelectionCount(stage.id)}
                isDragging={isDragging}
                selectedFunnelId={selectedFunnelId}
                onSelectAll={() => onSelectAll(stage.id, stage.negocios || [])}
                onDeselectAll={() => onDeselectAll(stage.id)}
                onToggleNegocioSelection={(negocioId) => 
                  onToggleSelection(negocioId, stage.id, stage.negocios || [])
                }
                isNegocioSelected={(negocioId) => isNegocioSelected(negocioId, stage.id)}
                onViewDetails={onViewDetails}
                onEditNegocio={onEditNegocio}
                onDeleteNegocio={onDeleteNegocio}
                onCreateNegocio={onCreateNegocio}
                isColumnEditMode={isColumnEditMode}
              />
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </DragDropContext>
  );
};

