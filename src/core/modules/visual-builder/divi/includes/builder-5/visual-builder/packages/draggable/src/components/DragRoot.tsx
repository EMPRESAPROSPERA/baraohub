import React, { useState } from 'react';
import { 
  DndContext, 
  DragEndEvent, 
  DragOverEvent, 
  DragOverlay, 
  DragStartEvent, 
  MouseSensor, 
  TouchSensor, 
  useSensor, 
  useSensors 
} from '@dnd-kit/core';

interface DragRootProps {
    children: React.ReactNode;
    onDragStart?: (e: DragStartEvent) => void;
    onDragEnd?: (e: DragEndEvent) => void;
    onDragOver?: (e: DragOverEvent) => void;
    overlay?: React.ReactNode; // Optional custom overlay
}

export const DragRoot: React.FC<DragRootProps> = ({ 
    children, 
    onDragStart, 
    onDragEnd, 
    onDragOver,
    overlay 
}) => {
    const sensors = useSensors(
        useSensor(MouseSensor, {
            activationConstraint: {
                distance: 5, // Prevent accidental drags
            },
        }),
        useSensor(TouchSensor)
    );

    return (
        <DndContext 
            sensors={sensors}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            onDragOver={onDragOver}
        >
            {children}
            <DragOverlay>
                {overlay}
            </DragOverlay>
        </DndContext>
    );
};
