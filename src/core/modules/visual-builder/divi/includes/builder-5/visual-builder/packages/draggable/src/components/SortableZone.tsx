import React from 'react';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';

interface SortableZoneProps {
    id: string; // The container ID (e.g., column-id)
    items: string[]; // List of item IDs
    children: React.ReactNode;
}

export const SortableZone: React.FC<SortableZoneProps> = ({ id, items, children }) => {
    return (
        <SortableContext 
            id={id} 
            items={items} 
            strategy={verticalListSortingStrategy}
        >
            {children}
        </SortableContext>
    );
};
