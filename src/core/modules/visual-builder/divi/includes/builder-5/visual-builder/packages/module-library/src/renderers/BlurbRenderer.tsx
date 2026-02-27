/**
 * Divi Blurb Module Renderer
 */

import React, { useMemo } from 'react';
import { DiviElementBase } from '../../../data-store/types/divi-types';
import { BuilderControls } from '../components/ui/BuilderControls';
import { generateElementStyles, generateFontStyles, getResponsiveValue } from '../../../support/src/style-generator';

interface BlurbRendererProps {
  element: DiviElementBase;
  isSelected?: boolean;
  isHovered?: boolean;
  viewMode?: 'desktop' | 'tablet' | 'phone';
  onSelect?: (id: string) => void;
  onHover?: (id: string | null) => void;
}

export const DiviBlurbRenderer: React.FC<BlurbRendererProps> = ({
  element,
  isSelected = false,
  isHovered = false,
  viewMode = 'desktop',
  onSelect,
  onHover
}) => {
  // Get title
  const titleAttrs = useMemo(() => {
    const contentAttr = element.attrs.title?.innerContent;
    return getResponsiveValue(contentAttr, viewMode) || { text: 'Your Title Goes Here' };
  }, [element.attrs.title?.innerContent, viewMode]);

  // Get content
  const content = useMemo(() => {
    const contentAttr = element.attrs.content?.innerContent;
    return getResponsiveValue(contentAttr, viewMode) || 'Your content goes here.';
  }, [element.attrs.content?.innerContent, viewMode]);

  // Define attrs type helper
  type BlurbAttrs = typeof element.attrs & {
    imageIcon?: {
      innerContent?: { desktop?: { value: Record<string, unknown> } };
      advanced?: { 
        placement?: { desktop?: { value: string } };
        color?: { desktop?: { value: string } };
      };
    };
  };
  const attrs = element.attrs as BlurbAttrs;

  // Get image/icon
  const imageIconAttrs = useMemo(() => {
    const contentAttr = attrs.imageIcon?.innerContent;
    return getResponsiveValue(contentAttr as unknown, viewMode) || { useIcon: 'off' };
  }, [attrs.imageIcon?.innerContent, viewMode]);

  // Get placement
  const placement = useMemo(() => {
    const placementAttr = attrs.imageIcon?.advanced?.placement;
    return getResponsiveValue(placementAttr as unknown, viewMode) || 'top';
  }, [attrs.imageIcon?.advanced?.placement, viewMode]);

  // Generate styles
  const moduleStyles = useMemo(() => {
    return generateElementStyles(element.attrs.module?.decoration);
  }, [element.attrs.module?.decoration, viewMode]);

  const titleStyles = useMemo(() => {
    const fontAttr = element.attrs.title?.decoration?.font;
    const fontValue = getResponsiveValue(fontAttr, viewMode);
    return generateFontStyles((fontValue as unknown)?.font);
  }, [element.attrs.title?.decoration?.font, viewMode]);

  // Handle click
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelect?.(element.id);
  };

  // Build class names
  const classNames = [
    'et_pb_module',
    'et_pb_blurb',
    `et_pb_blurb_${element.id.split('-')[1] || '0'}`,
    `et_pb_blurb_position_${placement}`,
    isSelected && 'et_pb_module--selected',
    isHovered && 'et_pb_module--hovered',
  ].filter(Boolean).join(' ');

  const containerStyles: React.CSSProperties = {
    display: placement === 'left' ? 'flex' : 'block',
    alignItems: 'flex-start',
    textAlign: placement === 'top' ? 'center' : 'left',
    ...moduleStyles,
  };

  return (
    <div
      className={classNames}
      style={containerStyles}
      onClick={handleClick}
      onMouseEnter={() => onHover?.(element.id)}
      onMouseLeave={() => onHover?.(null)}
      data-element-id={element.id}
      data-element-type="blurb"
    >
      {/* Module Controls */}
      {(isHovered || isSelected) && (
        <BuilderControls 
          type="module" 
          label="Blurb" // Or generic Module
          onSettings={(e) => { e.stopPropagation(); console.log('Blurb Settings', element.id); }}
          onDuplicate={(e) => { e.stopPropagation(); console.log('Duplicate Blurb', element.id); }}
          onDelete={(e) => { e.stopPropagation(); console.log('Delete Blurb', element.id); }}
          onSave={(e) => { e.stopPropagation(); console.log('Save Blurb', element.id); }}
        />
      )}

      {/* Image/Icon */}
      <div 
        className="et_pb_main_blurb_image" 
        style={{ marginBottom: placement === 'top' ? '15px' : '0', marginRight: placement === 'left' ? '15px' : '0' }}
      >
        {(imageIconAttrs as unknown).useIcon === 'on' ? (
          <span className="et_pb_blurb_icon" style={{ fontSize: '96px', color: 'var(--app-color, #2ea3f2)' }}>
            {(imageIconAttrs as unknown).icon || '★'}
          </span>
        ) : (imageIconAttrs as unknown).src ? (
          <img src={(imageIconAttrs as unknown).src} alt={(imageIconAttrs as unknown).alt || ''} style={{ maxWidth: '100%' }} />
        ) : (
          <span className="et_pb_blurb_icon" style={{ fontSize: '96px', color: 'var(--app-color, #2ea3f2)' }}>★</span>
        )}
      </div>

      {/* Content */}
      <div className="et_pb_blurb_container">
        <h4 className="et_pb_module_header" style={titleStyles}>
          {(titleAttrs as unknown).text || 'Your Title Goes Here'}
        </h4>
        <div 
          className="et_pb_blurb_content"
          dangerouslySetInnerHTML={{ __html: content as string }}
        />
      </div>
    </div>
  );
};
