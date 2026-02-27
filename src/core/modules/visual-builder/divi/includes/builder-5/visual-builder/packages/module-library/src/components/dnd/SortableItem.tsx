import React, { useRef } from 'react';
import { DropTargetMonitor, useDrag, useDrop } from 'react-dnd';
import { XYCoord } from 'dnd-core';
import { useDiviStore } from '../../../../data-store/src/document-store';

// Types of items that can be dragged
export const ItemTypes = {
  MODULE: 'module',
  ROW: 'row',
  SECTION: 'section',
};

export interface DragItem {
  index: number;
  id: string;
  type: string;
  parentId: string | null;
}

interface SortableItemProps {
  id: string;
  index: number;
  parentId: string | null;
  type: string; // 'module' | 'row' | 'section'
  children: React.ReactNode;
  className?: string;
}

export const SortableItem: React.FC<SortableItemProps> = ({ 
    id, 
    index, 
    parentId, 
    type, 
    children, 
    className 
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const moveElement = useDiviStore((state) => state.moveElement);

  // 1. Drop Target Configuration
  const [, drop] = useDrop({
    accept: type === 'module' ? ItemTypes.MODULE : type === 'row' ? ItemTypes.ROW : ItemTypes.SECTION,
    hover(item: DragItem, monitor: DropTargetMonitor) {
      if (!ref.current) return;
      
      const dragIndex = item.index;
      const hoverIndex = index;
      const dragParentId = item.parentId;
      const hoverParentId = parentId;

      // Don't replace items with themselves (same index, same parent)
      if (dragIndex === hoverIndex && dragParentId === hoverParentId) {
        return;
      }

      // Determine rectangle on screen
      const hoverBoundingRect = ref.current?.getBoundingClientRect();

      // Get vertical middle
      const hoverMiddleY = (hoverBoundingRect.bottom - hoverBoundingRect.top) / 2;

      // Determine mouse position
      const clientOffset = monitor.getClientOffset();

      // Get pixels to the top
      const hoverClientY = (clientOffset as XYCoord).y - hoverBoundingRect.top;

      // Only perform the move when the mouse has crossed half of the items height
      // When dragging downwards, only move when the cursor is below 50%
      // When dragging upwards, only move when the cursor is above 50%

      // Dragging downwards
      if (dragIndex < hoverIndex && hoverClientY < hoverMiddleY) {
        return;
      }

      // Dragging upwards
      if (dragIndex > hoverIndex && hoverClientY > hoverMiddleY) {
        return;
      }

      // Time to actually perform the action
      // We use moveElement from the store which handles cross-parent moves via ID
      moveElement(item.id, hoverParentId, hoverIndex);

      // Note: we're mutating the monitor item here!
      // Generally it's better to avoid mutations,
      // but it's good here for the sake of performance
      // to avoid expensive index searches.
      item.index = hoverIndex;
      item.parentId = hoverParentId;
    }
  });

  // 2. Drag Source Configuration
  const [{ isDragging }, drag] = useDrag({
    type: type === 'module' ? ItemTypes.MODULE : type === 'row' ? ItemTypes.ROW : ItemTypes.SECTION,
    item: () => {
      // Must return the ID so moveElement can find it
      return { id, index, type, parentId };
    },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  });

  // Connect drag and drop refs
  drag(drop(ref));

  return (
    <div 
        ref={ref} 
        className={className}
        style={{ 
            opacity: isDragging ? 0.4 : 1, 
            cursor: 'move',
            transition: 'opacity 0.2s',
        }}
        data-id={id}
    >
      {children}
    </div>
  );
};
