import { NodeViewProps, NodeViewWrapper } from '@tiptap/react';
import { WoodBlockWrapper } from './WoodBlockWrapper';
import React from 'react';
import baraoMadeirasLogo from '@/assets/barao-madeiras-logo.jpg';

export const WoodCompanyHeaderComponent = (props: NodeViewProps) => {
  const { node, editor } = props;
  const config = node.attrs.config || {};
  
  const getFontStyle = (style: unknown) => ({
      fontSize: style?.fontSize || 'inherit',
      fontWeight: style?.fontWeight || 'normal',
      color: style?.color || 'inherit',
      textAlign: style?.textAlign || 'left',
      textDecoration: style?.textDecoration || 'none',
      fontFamily: style?.fontFamily === 'serif' ? '"Times New Roman", Times, serif' : 'ui-sans-serif, system-ui, sans-serif'
  });

  const titleStyle = getFontStyle(config.titleStyle || { fontSize: '24px', fontWeight: 'bold', fontFamily: 'serif', textAlign: 'center' });
  const subtitleStyle = getFontStyle(config.subtitleStyle || { fontSize: '14px', fontWeight: '500', fontFamily: 'sans', textAlign: 'center' });

  const logoAlign = config.logo?.alignment || 'left';
  const logoOpacity = (config.logo?.opacity ?? 100) / 100;
  const logoWidth = (config.logo?.width || 250);

  return (
    <WoodBlockWrapper 
      node={node}
      selected={props.selected}
      getPos={props.getPos}
      updateAttributes={props.updateAttributes}
      deleteNode={props.deleteNode}
      editor={props.editor}
      className="mb-0" // Let wrapper control spacing, but keep class prop for flexibility
    >
      <div className="flex flex-col border-b border-zinc-200 pb-2">
          {logoAlign === 'center' && (
              <div className="flex justify-center w-full mb-4">
                  <div style={{ width: logoWidth + 'px', opacity: logoOpacity }}>
                    <img 
                        src={config.logo?.src || baraoMadeirasLogo} 
                        alt="Logo" 
                        className="object-contain"
                        style={{ width: '100%', display: 'block' }}
                    />
                </div>
              </div>
          )}

          <div className="flex justify-between items-start w-full">
            {logoAlign === 'left' && (
                <div style={{ width: logoWidth + 'px', opacity: logoOpacity }}>
                    <img 
                        src={config.logo?.src || baraoMadeirasLogo} 
                        alt="Logo" 
                        className="object-contain"
                        style={{ width: '100%', display: 'block' }}
                    />
                </div>
            )}
            
            <div className={`flex-1 pt-2 px-4 ${logoAlign === 'center' ? 'text-center w-full' : ''}`}>
                <h1 style={titleStyle} className="tracking-wide leading-tight">
                    {config.title || 'BARAO DAS MADEIRAS LTDA'}
                </h1>
                {config.subtitle && (
                    <div style={subtitleStyle} className="mt-1 whitespace-pre-wrap leading-tight">
                        {config.subtitle}
                    </div>
                )}
            </div>

            <div className="w-[180px] text-right text-sm">
                <div className="mb-1">
                    <span className="font-bold">PEDIDO Nº </span>
                    <span className="text-amber-600 font-bold text-lg">0000004266</span>
                </div>
                <div className="text-xs text-zinc-500">
                    EMITIDO EM: {new Date().toLocaleDateString()}
                </div>
            </div>
          </div>
      </div>
    </WoodBlockWrapper>
  );
};
