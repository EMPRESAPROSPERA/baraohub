/**
 * Divi Image Module Renderer
 */

import React, { useMemo } from 'react';
import { DiviElementBase } from '../../../data-store/types/divi-types';
import { generateElementStyles, getResponsiveValue } from '../../../support/src/style-generator';

interface ImageRendererProps {
  element: DiviElementBase;
  isSelected?: boolean;
  isHovered?: boolean;
  viewMode?: 'desktop' | 'tablet' | 'phone';
  onSelect?: (id: string) => void;
  onHover?: (id: string | null) => void;
}

export const DiviImageRenderer: React.FC<ImageRendererProps> = ({
  element,
  isSelected = false,
  isHovered = false,
  viewMode = 'desktop',
  onSelect,
  onHover
}) => {
  // Get image attributes
  const imageAttrs = useMemo(() => {
    const contentAttr = element.attrs.image?.innerContent;
    return getResponsiveValue(contentAttr, viewMode) || { src: '', alt: '' };
  }, [element.attrs.image?.innerContent, viewMode]);

  // Generate styles
  const moduleStyles = useMemo(() => {
    return generateElementStyles(element.attrs.module?.decoration, viewMode);
  }, [element.attrs.module?.decoration, viewMode]);

  const imageStyles = useMemo(() => {
    return generateElementStyles(element.attrs.image?.decoration, viewMode);
  }, [element.attrs.image?.decoration, viewMode]);

  // Handle click
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelect?.(element.id);
  };

  // Build class names
  const classNames = [
    'et_pb_module',
    'et_pb_image',
    `et_pb_image_${element.id.split('-')[1] || '0'}`,
    isSelected && 'et_pb_module--selected',
    isHovered && 'et_pb_module--hovered',
  ].filter(Boolean).join(' ');

  return (
    <div
      className={classNames}
      style={moduleStyles}
      onClick={handleClick}
      onMouseEnter={() => onHover?.(element.id)}
      onMouseLeave={() => onHover?.(null)}
      data-element-id={element.id}
      data-element-type="image"
    >
      {/* Module outline */}
      <div className="et-vb-module-outline" data-outline-color="var(--divi-module-color, #222c39)">
        <div className="et-vb-module-controls">
          <span className="et-vb-module-label">Image</span>
        </div>
      </div>

      {/* Image content */}
      <span className="et_pb_image_wrap">
        {(imageAttrs as unknown).src ? (
          <img
            src={(imageAttrs as unknown).src}
            alt={(imageAttrs as unknown).alt || ''}
            style={{ ...imageStyles, maxWidth: '100%', height: 'auto' }}
          />
        ) : (
          <div className="et-vb-image-placeholder" style={{ 
            backgroundColor: '#f5f5f5', 
            minHeight: '150px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#999'
          }}>
            <span>Click to add image</span>
          </div>
        )}
      </span>
    </div>
  );
};
