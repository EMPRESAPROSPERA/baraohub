import React from 'react';
import { BuilderNode } from '../../types';
import { useBuilderStore } from '../../store/useBuilderStore';
import { resolveStyle, resolveDesignStyles } from '../../utils/style-utils';
import { Image, Star, Shield, Layout, Zap, Heart, Database, Code, Globe } from 'lucide-react';
import { sanitizeHTML } from '../../../../utils/sanitize';

interface BlurbModuleRendererProps {
  node: BuilderNode;
  isActive?: boolean;
}

export const BlurbModuleRenderer: React.FC<BlurbModuleRendererProps> = ({ node, isActive }) => {
  const settings = node.settings || {};
  const activeViewport = useBuilderStore((state) => state.activeViewport);
  const updateModuleSettings = useBuilderStore((state) => state.updateModuleSettings);
  const resolve = (val: any, appendPx: boolean = false) => resolveStyle(val, activeViewport, appendPx);

  const handleBlur = (e: React.FocusEvent<HTMLElement>, key: string) => {
      const newVal = e.currentTarget.innerText; // Use innerText for title to avoid HTML
      if (settings[key] !== newVal) {
          updateModuleSettings(node.id, { [key]: newVal });
      }
  };

  const handleContentBlur = (e: React.FocusEvent<HTMLElement>, key: string) => {
      const newVal = e.currentTarget.innerHTML;
      if (settings[key] !== newVal) {
          updateModuleSettings(node.id, { [key]: newVal });
      }
  };

  const placement = settings.placement || 'top'; // top | left

  // Mock Icon Mapping (Normally this would be dynamic or use a proper icon set)
  const getIcon = (iconName: string) => {
      // Simple mapping for demo purposes
      switch(iconName) {
          case 'star': return <Star size={32} />;
          case 'shield': return <Shield size={32} />;
          case 'layout': return <Layout size={32} />;
          case 'zap': return <Zap size={32} />;
          case 'heart': return <Heart size={32} />;
          case 'database': return <Database size={32} />;
          case 'code': return <Code size={32} />;
          case 'globe': return <Globe size={32} />;
          default: return <Image size={32} />;
      }
  };

  // Centralized Design Styles (Spacing, Border, Shadow, Sizing, Alignment)
  const designStyles = resolveDesignStyles(settings, activeViewport);

  const TitleTag = (settings.header_level || 'h4') as keyof JSX.IntrinsicElements;
  const Wrapper = settings.url ? 'a' : 'div';
  const wrapperProps = settings.url ? { href: settings.url, target: settings.url_new_window ? '_blank' : undefined } : {};

  return (
    <Wrapper 
       {...wrapperProps}
       className={`relative group/blurb transition-all duration-300 ${placement === 'left' ? 'flex flex-row gap-4 text-left' : 'flex flex-col items-center text-center'} ${settings.url ? 'cursor-pointer hover:opacity-90' : ''}`}
       style={designStyles}
    >
        {/* Icon / Image Area */}
        {settings.useIcon !== false && (
            <div 
              className={`transition-transform duration-300 group-hover/blurb:scale-110 ${placement === 'left' ? 'mt-1 shrink-0' : 'mb-4'}`}
              style={{ color: resolve(settings.iconColor) || '#2ea3f2' }}
            >
               {settings.use_circle ? (
                   <div 
                     className="rounded-full inline-flex items-center justify-center"
                     style={{
                        backgroundColor: resolve(settings.circle_color) || '#f4f4f4',
                        padding: '16px', // Standard Divi padding
                        border: settings.use_circle_border ? `2px solid ${resolve(settings.circle_border_color) || '#2ea3f2'}` : undefined
                     }}
                   >
                        {getIcon(settings.icon)}
                   </div>
               ) : (
                   getIcon(settings.icon)
               )}
            </div>
        )}

        {/* Content Area */}
        <div className="flex-1 min-w-0">
            {settings.title && (
                <TitleTag 
                  className="mb-2 pb-2 leading-tight outline-none"
                  contentEditable={isActive}
                  suppressContentEditableWarning={true}
                  onBlur={(e) => handleBlur(e, 'title')}
                  style={{ 
                      color: resolve(settings.header_text_color) || '#333',
                      fontFamily: resolve(settings.header_font) !== 'Default' ? resolve(settings.header_font) : undefined,
                      fontWeight: resolve(settings.header_font_weight) || 'bold',
                      fontStyle: resolve(settings.header_font_style)?.includes('italic') ? 'italic' : 'normal',
                      textTransform: resolve(settings.header_font_style)?.includes('uppercase') ? 'uppercase' : 'none',
                      fontSize: resolve(settings.header_font_size) || '18px',
                   }}
                >
                    {settings.title}
                </TitleTag>
            )}
            <div 
               className="leading-relaxed text-gray-600 prose prose-sm max-w-none outline-none"
               contentEditable={isActive}
               suppressContentEditableWarning={true}
               onBlur={(e) => handleContentBlur(e, 'content')}
               dangerouslySetInnerHTML={{ __html: sanitizeHTML(settings.content) }}
               style={{ 
                   color: resolve(settings.body_text_color) || '#666',
                   fontFamily: resolve(settings.body_font) !== 'Default' ? resolve(settings.body_font) : undefined,
                   fontSize: resolve(settings.body_font_size) || '14px',
                   lineHeight: resolve(settings.body_line_height) || '1.7em',
                }}
            />
        </div>
    </Wrapper>
  );
};
