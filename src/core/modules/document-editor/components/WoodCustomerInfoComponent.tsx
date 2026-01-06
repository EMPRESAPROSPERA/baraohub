import { NodeViewWrapper, NodeViewProps } from '@tiptap/react';
import { WoodBlockWrapper } from './WoodBlockWrapper';
import React from 'react';

export const WoodCustomerInfoComponent = (props: NodeViewProps) => {
  const { node, updateAttributes } = props;

  const handleChange = (field: string, value: string) => {
    updateAttributes({ [field]: value });
  };
  
  const getFontStyle = (style: any) => ({
      fontSize: style?.fontSize || 'inherit',
      fontWeight: style?.fontWeight || 'normal',
      color: style?.color || 'inherit',
      textAlign: style?.textAlign || 'left',
      textDecoration: style?.textDecoration || 'none',
      fontFamily: style?.fontFamily === 'serif' ? '"Times New Roman", Times, serif' : 'ui-sans-serif, system-ui, sans-serif'
  });

  return (
    <WoodBlockWrapper 
      node={node}
      selected={props.selected}
      getPos={props.getPos}
      updateAttributes={props.updateAttributes}
      deleteNode={props.deleteNode}
      editor={props.editor}
      className={`mb-4 transition-all duration-200 ${props.selected ? 'rounded-lg shadow-lg p-3 bg-zinc-50/50' : ''}`}
    >
      {/* Inputs Section (Dynamic) */}
      <div className="w-full text-xs font-bold text-zinc-800 space-y-2">
          {(node.attrs.config?.rows || []).map((row: any) => (
              <div key={row.id} className="flex gap-4">
                  {row.fields.map((field: any) => (
                      <div 
                        key={field.id} 
                        className="flex items-end gap-2 border-b border-zinc-300 pb-0.5"
                        style={{ width: field.width || '100%', flex: field.width ? 'none' : 1 }}
                      >
                          <span 
                            className="shrink-0"
                            style={field.style ? getFontStyle(field.style) : undefined}
                          >
                              {field.label}:
                          </span>
                          <input 
                              className="w-full bg-transparent outline-none font-normal"
                              placeholder={field.placeholder}
                              value={node.attrs[field.id] || ''}
                              onChange={(e) => handleChange(field.id, e.target.value)}
                          />
                      </div>
                  ))}
              </div>
          ))}
          
          {(!node.attrs.config?.rows) && <div className="text-zinc-400 italic">Configure os campos nas propriedades</div>}
      </div>

      {/* Divider */}
      <div className="border-b-2 border-black my-2 mt-4 opacity-10"></div>

      {/* Delivery & Seller Row */}
      <div className="flex justify-between items-center text-xs mt-4">
          <div className="flex gap-2">
              <span className="font-bold uppercase">Previsão de Entrega</span>
              <span className="font-normal w-24 border-b border-zinc-400 text-center"> /  / </span>
          </div>
          <div className="flex gap-2">
              <span className="font-bold uppercase">Vendedor(a):</span>
              <span className="font-normal uppercase">{node.attrs.sellerName || '(000) -'}</span>
          </div>
      </div>
    </WoodBlockWrapper>
  );
};
