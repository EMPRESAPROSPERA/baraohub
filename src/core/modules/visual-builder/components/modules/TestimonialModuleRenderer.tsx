import React from 'react';
import { BuilderNode } from '../../types';
import { useBuilderStore } from '../../store/useBuilderStore';
import { resolveStyle, resolveDesignStyles } from '../../utils/style-utils';
import { Quote } from 'lucide-react';

interface TestimonialModuleRendererProps {
  node: BuilderNode;
  isActive?: boolean;
}

export const TestimonialModuleRenderer: React.FC<TestimonialModuleRendererProps> = ({ node, isActive }) => {
  const settings = node.settings || {};
  const activeViewport = useBuilderStore((state) => state.activeViewport);
  const updateModuleSettings = useBuilderStore((state) => state.updateModuleSettings);
  
  const handleBlur = (e: React.FocusEvent<HTMLElement>, key: string) => {
      const newVal = e.currentTarget.innerText;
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
  
  // Centralized Design Styles
  const designStyles = resolveDesignStyles(settings, activeViewport);

  const Wrapper = settings.url ? 'a' : 'div';
  const wrapperProps = settings.url ? { href: settings.url, target: '_blank' } : {};

  return (
    <Wrapper 
      {...wrapperProps}
      className="relative group/testimonial flex flex-col p-8 transition-all duration-300"
      style={{
          ...designStyles,
          backgroundColor: resolveStyle(settings.backgroundColor, activeViewport) || '#ffffff',
      }}
    >
       {/* Avatar */}
       {settings.portrait_url && (
          <div className="mb-6 self-start">
             <img 
               src={settings.portrait_url} 
               alt={settings.author} 
               className="w-20 h-20 rounded-full object-cover shadow-md border-2 border-white"
             />
          </div>
       )}

       {/* Content */}
       <div className="relative">
          {settings.quote_icon !== false && (
             <div 
               className="absolute -top-4 -left-4 w-10 h-10 rounded-full flex items-center justify-center -z-10"
               style={{ 
                  color: resolveStyle(settings.quote_icon_color, activeViewport) || '#2ea3f2',
                  backgroundColor: resolveStyle(settings.quote_icon_background_color, activeViewport) || 'rgba(46,163,242,0.1)'
               }}
             >
                <Quote size={20} fill="currentColor" />
             </div>
          )}
          
          <div 
             className="text-gray-600 italic leading-relaxed mb-6 font-sans text-sm relative z-10 outline-none"
             style={{ color: resolveStyle(settings.body_text_color, activeViewport) }}
          >
             "<span 
                contentEditable={isActive}
                suppressContentEditableWarning={true}
                onBlur={(e) => handleContentBlur(e, 'body')}
                dangerouslySetInnerHTML={{ __html: settings.body }} 
             />"
          </div>
       </div>

       {/* Author Info */}
       <div className="mt-auto">
          <div 
            className="font-bold text-[#333] text-sm uppercase tracking-wider outline-none"
            style={{ color: resolveStyle(settings.header_text_color, activeViewport) }}
             contentEditable={isActive}
             suppressContentEditableWarning={true}
             onBlur={(e) => handleBlur(e, 'author')}
          >
             {settings.author}
          </div>
          {(settings.job_title || settings.company) && (
             <div className="text-[11px] text-[#8f969c] font-semibold uppercase mt-1 outline-none">
                <span 
                    contentEditable={isActive} 
                    suppressContentEditableWarning={true}
                    onBlur={(e) => handleBlur(e, 'job_title')}
                >{settings.job_title}</span>
                {settings.job_title && settings.company ? ', ' : ''}
                <span 
                    contentEditable={isActive} 
                    suppressContentEditableWarning={true}
                    onBlur={(e) => handleBlur(e, 'company')}
                >{settings.company}</span>
             </div>
          )}
       </div>
    </Wrapper>
  );
};
