/**
 * Divi Placeholder Renderer
 * Fallback renderer for modules not yet implemented
 */

import React from 'react';
import { DiviElementBase } from '../../../data-store/types/divi-types';
import { getModuleSchema } from '../../../data-store/types/module-registry';

interface PlaceholderRendererProps {
  element: DiviElementBase;
  isSelected?: boolean;
  isHovered?: boolean;
  viewMode?: 'desktop' | 'tablet' | 'phone';
  onSelect?: (id: string) => void;
  onHover?: (id: string | null) => void;
}

export const DiviPlaceholderRenderer: React.FC<PlaceholderRendererProps> = ({
  element,
  isSelected = false,
  isHovered = false,
  onSelect,
  onHover
}) => {
  const schema = getModuleSchema(element.type);

  // Handle click
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelect?.(element.id);
  };

  // Build class names
  const classNames = [
    'et_pb_module',
    `et_pb_${element.type.replace('-', '_')}`,
    'et_pb_module--placeholder',
    isSelected && 'et_pb_module--selected',
    isHovered && 'et_pb_module--hovered',
  ].filter(Boolean).join(' ');

  return (
    <div
      className={classNames}
      style={{
        padding: '20px',
        backgroundColor: '#f9f9f9',
        border: '1px dashed #ddd',
        borderRadius: '4px',
        textAlign: 'center',
        color: '#999',
      }}
      onClick={handleClick}
      onMouseEnter={() => onHover?.(element.id)}
      onMouseLeave={() => onHover?.(null)}
      data-element-id={element.id}
      data-element-type={element.type}
    >
      <div style={{ fontSize: '14px', fontWeight: 500, marginBottom: '5px' }}>
        {schema?.title || element.type}
      </div>
      <div style={{ fontSize: '12px', opacity: 0.7 }}>
        Module not yet implemented
      </div>
    </div>
  );
};
