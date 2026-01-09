/**
 * Divi Column Renderer
 * Renders column elements
 */

import React, { useMemo } from 'react';
import { DiviElementBase } from '../../../data-store/types/divi-types';
import { generateElementStyles, getResponsiveValue } from '../../../support/src/style-generator';
import { useDiviStore } from '../../../data-store/src/document-store';
import { Icon } from '../../../icon-library/src/Icon';
import { getContextMenuOptions } from '../../../app-ui/src/utils/ContextMenuUtils';
import { SortableZone } from '../../../draggable/src/components/SortableZone';

interface ColumnRendererProps {
  element: DiviElementBase;
  isSelected?: boolean;
  isHovered?: boolean;
  viewMode?: 'desktop' | 'tablet' | 'phone';
  onSelect?: (id: string) => void;
  onHover?: (id: string | null) => void;
  children?: React.ReactNode;
}

export const DiviColumnRenderer: React.FC<ColumnRendererProps> = ({
  element,
  isSelected = false,
  isHovered = false,
  viewMode = 'desktop',
  onSelect,
  onHover,
  children
}) => {
  const addElement = useDiviStore((state) => state.addElement);

  // Generate styles
  const columnStyles = useMemo(() => {
    return generateElementStyles(element.attrs.module?.decoration, viewMode);
  }, [element.attrs.module?.decoration, viewMode]);

  // Handle click
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelect?.(element.id);
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    const openContextMenu = useDiviStore.getState().openContextMenu;
    const options = getContextMenuOptions(element.id, 'column', 'Column');
    
    openContextMenu({ x: e.clientX, y: e.clientY }, element.id, 'column', options);
  };

  // Add Module
  const handleAddModule = () => {
    // Open Insert Module Modal
    const store = useDiviStore.getState();
    store.setInsertionTarget({ parentId: element.id, index: element.children?.length || 0 });
    store.openModal('insert-module');
  };

  // Build class names
  const classNames = [
    'et_pb_column',
    `et_pb_column_${element.id.split('-')[1] || '0'}`,
    isSelected && 'et_pb_column--selected',
    isHovered && 'et_pb_column--hovered',
    // Column span class (e.g. et_pb_column_4_4) should be derived from attrs
    element.attrs.layout?.span ? `et_pb_column_${element.attrs.layout.span}` : 'et_pb_column_4_4'
  ].filter(Boolean).join(' ');

  return (
    <div
      className={classNames}
      style={{ 
          ...columnStyles, 
          position: 'relative', 
          minHeight: '50px',
          height: '100%',
          display: 'flex',
          flexDirection: 'column'
      }}
      onClick={handleClick}
      onContextMenu={handleContextMenu}
      onMouseEnter={() => onHover?.(element.id)}
      onMouseLeave={() => onHover?.(null)}
      data-element-id={element.id}
      data-element-type="column"
    >
      {/* Column outline for Visual Builder */}
      {(isHovered || isSelected) && (
        <div className="et-vb-column-outline" data-outline-color="var(--divi-column-color, #f8a055)" style={{ pointerEvents: 'none', border: '1px solid #f8a055', position: 'absolute', inset: 0, zIndex: 10 }}>
          {/* Controls can be added here if needed */}
        </div>
      )}

      {/* Column content (modules) */}
      <SortableZone id={element.id} items={element.children || []} className="et_pb_column_inner" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {children}
      </SortableZone>
      
      {/* Add Module button (always accessible at bottom of column) */}
       <div className="et-vb-add-module-wrapper" style={{ padding: '10px', display: 'flex', justifyContent: 'center' }}>
        <button 
          className="et-vb-add-module-button"
          onClick={(e) => { e.stopPropagation(); handleAddModule(); }}
          title="Add New Module"
          style={{
             width: '30px',
             height: '30px',
             borderRadius: '50%',
             background: '#333',
             color: '#fff',
             border: 'none',
             cursor: 'pointer',
             display: 'flex', 
             alignItems: 'center', 
             justifyContent: 'center'
          }}
        >
          <span className="et-vb-add-icon" style={{ fontSize: '18px', fontWeight: 'bold' }}>+</span>
        </button>
      </div>
    </div>
  );
};
