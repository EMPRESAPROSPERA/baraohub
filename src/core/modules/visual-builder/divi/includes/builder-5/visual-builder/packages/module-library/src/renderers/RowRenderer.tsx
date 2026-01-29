/**
 * Divi Row Renderer
 * Renders row elements with column structure
 */

import React, { useMemo } from 'react';
import { DiviElementBase } from '../../../data-store/types/divi-types';
import { generateElementStyles, getResponsiveValue } from '../../../support/src/style-generator';
import { useDiviStore } from '../../../data-store/src/document-store';
import { Icon } from '../../../icon-library/src/Icon';
import { BuilderControls } from '../components/ui/BuilderControls';
import { getContextMenuOptions } from '../../../app-ui/src/utils/ContextMenuUtils';

interface RowRendererProps {
  element: DiviElementBase;
  isSelected?: boolean;
  isHovered?: boolean;
  viewMode?: 'desktop' | 'tablet' | 'phone';
  onSelect?: (id: string) => void;
  onHover?: (id: string | null) => void;
  children?: React.ReactNode;
}

export const DiviRowRenderer: React.FC<RowRendererProps> = ({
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
  const rowStyles = useMemo(() => {
    const baseStyles = generateElementStyles(element.attrs.module?.decoration);
    return {
      ...baseStyles,
      display: 'flex',
      flexWrap: 'wrap' as const,
      maxWidth: '1080px',
      margin: '0 auto',
    };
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
    const options = getContextMenuOptions(element.id, 'row', 'Row');
    
    openContextMenu({ x: e.clientX, y: e.clientY }, element.id, 'row', options);
  };

  // Add column
  const handleAddColumn = () => {
    addElement('column', element.id);
  };

  // Build class names
  const classNames = [
    'et_pb_row',
    `et_pb_row_${element.id.split('-')[1] || '0'}`,
    element.type === 'row-inner' && 'et_pb_row_inner',
    isSelected && 'et_pb_row--selected',
    isHovered && 'et_pb_row--hovered',
  ].filter(Boolean).join(' ');

  return (
    <div
      className={classNames}
      style={rowStyles}
      onClick={handleClick}
      onContextMenu={handleContextMenu}
      onMouseEnter={() => onHover?.(element.id)}
      onMouseLeave={() => onHover?.(null)}
      data-element-id={element.id}
      data-element-type={element.type}
    >
      {/* Row outline for Visual Builder - Only show on hover/select or wireframe */}
      {/* Row Controls */}
      {(isHovered || isSelected) && (
        <BuilderControls 
          type="row" 
          label="Row"
          onSettings={(e) => { e.stopPropagation(); console.log('Row Settings', element.id); }}
          onDuplicate={(e) => { e.stopPropagation(); console.log('Duplicate Row', element.id); }}
          onDelete={(e) => { e.stopPropagation(); console.log('Delete Row', element.id); }}
          // Row usually doesn't have Save to Library in quick actions, but we can add it if needed
        />
      )}

      {/* Row content (columns) */}
      {children}
      
      {/* Add Column button if no children */}
      {(!element.children || element.children.length === 0) && (
        <div className="et-vb-add-element-wrapper" style={{ width: '100%' }}>
          <button 
            className="et-vb-add-column-button"
            onClick={(e) => { e.stopPropagation(); handleAddColumn(); }}
          >
            <span className="et-vb-add-icon">+</span>
            <span>Add Column</span>
          </button>
        </div>
      )}
    </div>
  );
};
