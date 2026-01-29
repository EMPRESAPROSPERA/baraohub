/**
 * Divi Section Renderer
 * Renders section elements with proper Divi classes and structure
 */

import React, { useMemo } from 'react';
import { DiviElementBase, DiviSection } from '../../../data-store/types/divi-types';
import { generateElementStyles, getResponsiveValue } from '../../../support/src/style-generator';
import { useDiviStore } from '../../../data-store/src/document-store';
import { Icon } from '../../../icon-library/src/Icon';
import { getContextMenuOptions } from '../../../app-ui/src/utils/ContextMenuUtils';
import { BuilderControls, InsertionPoint } from '../components/ui/BuilderControls';

interface SectionRendererProps {
  element: DiviElementBase;
  isSelected?: boolean;
  isHovered?: boolean;
  viewMode?: 'desktop' | 'tablet' | 'phone';
  onSelect?: (id: string) => void;
  onHover?: (id: string | null) => void;
  children?: React.ReactNode;
}

export const DiviSectionRenderer: React.FC<SectionRendererProps> = ({
  element,
  isSelected = false,
  isHovered = false,
  viewMode = 'desktop',
  onSelect,
  onHover,
  children
}) => {
  const addElement = useDiviStore((state) => state.addElement);

  // Get section type
  const sectionType = useMemo(() => {
    const typeAttr = element.attrs.module?.advanced?.type;
    return getResponsiveValue(typeAttr, viewMode) || 'regular';
  }, [element.attrs.module?.advanced?.type, viewMode]);

  // Generate styles
  const sectionStyles = useMemo(() => {
    return generateElementStyles(element.attrs.module?.decoration);
  }, [element.attrs.module?.decoration]);

  // Handle click
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelect?.(element.id);
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    const openContextMenu = useDiviStore.getState().openContextMenu;
    const options = getContextMenuOptions(element.id, 'section', 'Section');
    
    openContextMenu({ x: e.clientX, y: e.clientY }, element.id, 'section', options);
  };

  // Add row
  const handleAddRow = () => {
    // addElement('row', element.id);
    const store = useDiviStore.getState();
    store.setInsertionTarget({ parentId: element.id, index: element.children?.length || 0 });
    store.openModal('insert-row');
  };

  // Build class names
  const classNames = [
    'et_pb_section',
    `et_pb_section_${element.id.split('-')[1] || '0'}`,
    sectionType === 'fullwidth' && 'et_pb_fullwidth_section',
    sectionType === 'specialty' && 'et_pb_specialty_section',
    isSelected && 'et_pb_section--selected',
    isHovered && 'et_pb_section--hovered',
  ].filter(Boolean).join(' ');

  return (
    <div
      className={classNames}
      style={sectionStyles}
      onClick={handleClick}
      onContextMenu={handleContextMenu}
      onMouseEnter={() => onHover?.(element.id)}
      onMouseLeave={() => onHover?.(null)}
      data-element-id={element.id}
      data-element-type="section"
    >
      {/* Section outline for Visual Builder - Only show on hover/select or wireframe */}
      {/* Section Controls */}
      {(isHovered || isSelected) && (
        <BuilderControls 
          type="section" 
          label="Section"
          onSettings={(e) => { e.stopPropagation(); console.log('Settings', element.id); }}
          onDuplicate={(e) => { e.stopPropagation(); console.log('Duplicate', element.id); }}
          onDelete={(e) => { e.stopPropagation(); console.log('Delete', element.id); }}
          onSave={(e) => { e.stopPropagation(); console.log('Save', element.id); }}
        />
      )}

      {/* Section content */}
      <div className="et_pb_section_inner">
        {children}
        
        {/* Add Row button if no children */}
        {(!element.children || element.children.length === 0) && (
           <div style={{ padding: '20px', position: 'relative', minHeight: '50px' }}>
              <InsertionPoint 
                type="row" 
                onClick={handleAddRow} 
                visible={true} // Always visible if empty, or use isHovered
              />
           </div>
        )}
      </div>
    </div>
  );
};
