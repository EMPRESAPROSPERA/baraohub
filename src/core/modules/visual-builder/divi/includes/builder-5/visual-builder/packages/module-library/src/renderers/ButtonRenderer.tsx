/**
 * Divi Button Module Renderer
 */

import React, { useMemo } from 'react';
import { DiviElementBase } from '../../../data-store/types/divi-types';
import { generateElementStyles, getResponsiveValue } from '../../../support/src/style-generator';

interface ButtonRendererProps {
  element: DiviElementBase;
  isSelected?: boolean;
  isHovered?: boolean;
  viewMode?: 'desktop' | 'tablet' | 'phone';
  onSelect?: (id: string) => void;
  onHover?: (id: string | null) => void;
}

export const DiviButtonRenderer: React.FC<ButtonRendererProps> = ({
  element,
  isSelected = false,
  isHovered = false,
  viewMode = 'desktop',
  onSelect,
  onHover
}) => {
  // Get button attributes
  const buttonAttrs = useMemo(() => {
    const contentAttr = element.attrs.button?.innerContent;
    return getResponsiveValue(contentAttr, viewMode) || { text: 'Click Here', linkUrl: '#' };
  }, [element.attrs.button?.innerContent, viewMode]);

  // Get button styling
  const buttonDecor = useMemo(() => {
    const decorAttr = element.attrs.button?.decoration?.button;
    return getResponsiveValue(decorAttr, viewMode) || {};
  }, [element.attrs.button?.decoration?.button, viewMode]);

  // Handle interaction state locally for button specific effects
  const [isButtonHovered, setIsButtonHovered] = React.useState(false);

  // Generate styles
  const moduleStyles = useMemo(() => {
    const baseStyles = generateElementStyles(element.attrs.module?.decoration, viewMode);
    // alignment is stored in module.advanced
    const advancedAttrs = element.attrs.module?.advanced as Record<string, unknown> | undefined;
    const alignmentAttr = advancedAttrs?.alignment as { desktop?: { value: string } } | undefined;
    const alignment = alignmentAttr?.desktop?.value || 'left';
    return {
      ...baseStyles,
      textAlign: alignment as React.CSSProperties['textAlign']
    };
  }, [element.attrs.module?.decoration, element.attrs.module?.advanced, viewMode]);

  const buttonStyles = useMemo((): React.CSSProperties => {
    const decor = buttonDecor as unknown;
    
    // Default Style (if custom styles off)
    if (decor.enable !== 'on') {
      return {
        backgroundColor: isButtonHovered ? 'rgba(0,0,0,0.05)' : 'rgba(0,0,0,0)', 
        color: '#2ea3f2',
        border: '2px solid #2ea3f2',
        padding: '0.3em 2em',
        borderRadius: '30px', 
        fontSize: '20px',
        fontWeight: 500,
        fontFamily: 'inherit',
        lineHeight: '1.7em',
        cursor: 'pointer',
        display: 'inline-block',
        textDecoration: 'none',
        transition: 'all 0.3s ease',
        transform: isButtonHovered ? 'scale(1.02)' : 'scale(1)',
        opacity: isButtonHovered ? 0.8 : 1
      };
    }
    
    // Custom Style
    return {
      backgroundColor: decor.backgroundColor || 'var(--app-color, #2ea3f2)',
      color: decor.textColor || '#ffffff',
      border: `${decor.borderWidth || '0px'} solid ${decor.borderColor || 'transparent'}`,
      borderRadius: decor.borderRadius || '3px',
      padding: '0.3em 1em',
      fontSize: '20px',
      fontWeight: 'bold', 
      cursor: 'pointer',
      display: 'inline-block',
      textDecoration: 'none',
      transition: 'all 0.3s',
      opacity: isButtonHovered ? 0.9 : 1
    };
  }, [buttonDecor, isButtonHovered]);

  // Handle click
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    onSelect?.(element.id);
  };

  // Build class names
  const classNames = [
    'et_pb_module',
    'et_pb_button_module_wrapper',
    `et_pb_button_${element.id.split('-')[1] || '0'}`,
    isSelected && 'et_pb_module--selected',
    isHovered && 'et_pb_module--hovered',
  ].filter(Boolean).join(' ');

  return (
    <div
      className={classNames}
      style={moduleStyles as React.CSSProperties}
      onClick={handleClick}
      onMouseEnter={() => onHover?.(element.id)}
      onMouseLeave={() => onHover?.(null)}
      data-element-id={element.id}
      data-element-type="button"
    >
      {/* Module outline */}
      <div className="et-vb-module-outline" data-outline-color="var(--divi-module-color, #222c39)">
        <div className="et-vb-module-controls">
          <span className="et-vb-module-label">Button</span>
        </div>
      </div>

      {/* Button */}
      <a
        className="et_pb_button"
        href={(buttonAttrs as unknown).linkUrl || '#'}
        style={buttonStyles}
        onClick={(e) => e.preventDefault()}
        onMouseEnter={() => setIsButtonHovered(true)}
        onMouseLeave={() => setIsButtonHovered(false)}
      >
        {(buttonAttrs as unknown).text || 'Click Here'}
        {(buttonDecor as unknown)?.icon?.enable === 'on' && (
          <span className="et_pb_button_icon" style={{ marginLeft: '0.5em' }}>→</span>
        )}
      </a>
    </div>
  );
};
