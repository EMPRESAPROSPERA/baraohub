import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface SortableItemProps {
    id: string;
    children: React.ReactNode;
    disabled?: boolean;
    className?: string; // Allow passing classes for styling
}

export const SortableItem: React.FC<SortableItemProps> = ({ id, children, disabled, className }) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging
    } = useSortable({ id, disabled });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.4 : 1, // Visual feedback for original item
        zIndex: isDragging ? 9999 : undefined,
    };

    return (
        <div 
            ref={setNodeRef} 
            style={style} 
            className={className}
            {...attributes} 
            {...listeners}
        >
            {children}
        </div>
    );
};
