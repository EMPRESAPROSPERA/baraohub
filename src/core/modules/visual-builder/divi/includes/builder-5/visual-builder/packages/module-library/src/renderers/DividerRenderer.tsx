/**
 * Divi Divider Module Renderer
 */

import React, { useMemo } from 'react';
import { DiviElementBase } from '../../../data-store/types/divi-types';
import { generateElementStyles, getResponsiveValue } from '../../../support/src/style-generator';

interface DividerRendererProps {
  element: DiviElementBase;
  isSelected?: boolean;
  isHovered?: boolean;
  viewMode?: 'desktop' | 'tablet' | 'phone';
  onSelect?: (id: string) => void;
  onHover?: (id: string | null) => void;
}

export const DiviDividerRenderer: React.FC<DividerRendererProps> = ({
  element,
  isSelected = false,
  isHovered = false,
  viewMode = 'desktop',
  onSelect,
  onHover
}) => {
  // Get divider visibility
  const showDivider = useMemo(() => {
    const showAttr = (element.attrs as unknown).divider?.advanced?.show;
    return getResponsiveValue(showAttr, viewMode) === 'on';
  }, [(element.attrs as unknown).divider?.advanced?.show, viewMode]);

  // Get divider styling
  const dividerStyle = useMemo(() => {
    const decorAttr = (element.attrs as unknown).divider?.decoration?.divider;
    return getResponsiveValue(decorAttr, viewMode) || { style: 'solid', weight: '1px', color: '#333' };
  }, [(element.attrs as unknown).divider?.decoration?.divider, viewMode]);

  // Generate module styles
  const moduleStyles = useMemo(() => {
    const baseStyles = generateElementStyles(element.attrs.module?.decoration, viewMode);
    return {
      ...baseStyles,
      margin: '20px 0',
    };
  }, [element.attrs.module?.decoration, viewMode]);

  // Handle click
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelect?.(element.id);
  };

  // Build class names
  const classNames = [
    'et_pb_module',
    'et_pb_divider',
    `et_pb_divider_${element.id.split('-')[1] || '0'}`,
    isSelected && 'et_pb_module--selected',
    isHovered && 'et_pb_module--hovered',
  ].filter(Boolean).join(' ');

  const style = dividerStyle as unknown;

  return (
    <div
      className={classNames}
      style={moduleStyles}
      onClick={handleClick}
      onMouseEnter={() => onHover?.(element.id)}
      onMouseLeave={() => onHover?.(null)}
      data-element-id={element.id}
      data-element-type="divider"
    >
      {/* Module outline */}
      <div className="et-vb-module-outline" data-outline-color="var(--divi-module-color, #222c39)">
        <div className="et-vb-module-controls">
          <span className="et-vb-module-label">Divider</span>
        </div>
      </div>

      {/* Divider line */}
      {showDivider && (
        <div 
          className="et_pb_divider_internal"
          style={{
            borderTop: `${style.weight || '1px'} ${style.style || 'solid'} ${style.color || '#333'}`,
          }}
        />
      )}
    </div>
  );
};
