import React from 'react';
import { BuilderNode } from '../../types';
import { resolveStyle, resolveDesignStyles } from '../../utils/style-utils';
import { useBuilderStore } from '../../store/useBuilderStore';

interface ImageModuleRendererProps {
  node: BuilderNode;
}

export const ImageModuleRenderer: React.FC<ImageModuleRendererProps> = ({ node }) => {
  const settings = node.settings || {};
  const activeViewport = useBuilderStore(state => state.activeViewport);
  const designStyles = resolveDesignStyles(settings, activeViewport);
  
  // Defaults
  const src = settings.src || 'https://via.placeholder.com/400x300';
  const alt = settings.alt || 'Image';
  const align = settings.align || 'center'; // left, center, right
  
  const alignClass = {
      left: 'text-left',
      center: 'text-center',
      right: 'text-right'
  }[align as string] || 'text-center';

  return (
    <div 
      className={`w-full ${alignClass}`}
      style={{
          marginTop: designStyles.marginTop,
          marginBottom: designStyles.marginBottom,
      }}
    >
      <img 
        src={src} 
        alt={alt}
        className="max-w-full h-auto inline-block transition-all duration-300"
        style={{
            ...designStyles,
            marginTop: undefined, // Handled by wrapper
            marginBottom: undefined, // Handled by wrapper
        }}
      />
    </div>
  );
};
