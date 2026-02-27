import React from 'react';
import { BuilderNode } from '../../types';
import { useBuilderStore } from '../../store/useBuilderStore';
import { resolveDesignStyles, resolveStyle } from '../../utils/style-utils';

interface FormModuleRendererProps {
  node: BuilderNode;
  isActive?: boolean;
}

export const FormModuleRenderer: React.FC<FormModuleRendererProps> = ({ node, isActive }) => {
  const settings = node.settings || {};
  const activeViewport = useBuilderStore((state) => state.activeViewport);
  const resolve = (val: unknown, appendPx: boolean = false) => resolveStyle(val, activeViewport, appendPx);

  const title = settings.title || 'Get In Touch';
  const buttonText = settings.buttonText || 'Submit';
  const fields = settings.fields || [
    { id: 'name', label: 'Name', type: 'text', placeholder: 'Enter your name' },
    { id: 'email', label: 'Email', type: 'email', placeholder: 'Enter your email' },
    { id: 'message', label: 'Message', type: 'textarea', placeholder: 'How can we help?' }
  ];

  const designStyles = resolveDesignStyles(settings, activeViewport);

  const inputStyle = {
    backgroundColor: '#eee',
    border: 'none',
    padding: '16px',
    borderRadius: '0px', // Divi default is usually sharp or slight rounded
    fontSize: '14px',
    color: '#333',
    width: '100%',
    outline: 'none',
  };

  return (
    <div className={`p-8 bg-white border border-[#ebebeb] shadow-sm transition-all duration-300 ${isActive ? 'ring-2 ring-blue-500/50' : ''}`} style={designStyles}>
      {title && (
          <h2 className="text-2xl font-bold text-[#333] mb-6 tracking-wide">
              {title}
          </h2>
      )}
      
      <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
          {fields.map((field: unknown) => (
              <div key={field.id} className="space-y-1">
                  {field.type === 'textarea' ? (
                      <textarea 
                        className="min-h-[120px] focus:ring-2 focus:ring-[#2ea3f2]/20 focus:bg-gray-100 transition-all border-l-4 border-transparent focus:border-[#2ea3f2]"
                        style={inputStyle}
                        placeholder={field.placeholder}
                      />
                  ) : (
                      <input 
                        type={field.type}
                        className="focus:ring-2 focus:ring-[#2ea3f2]/20 focus:bg-gray-100 transition-all border-l-4 border-transparent focus:border-[#2ea3f2]"
                        style={inputStyle}
                        placeholder={field.placeholder}
                      />
                  )}
              </div>
          ))}
          
          <div className="pt-2">
              <button 
                className="bg-[#2ea3f2] text-white px-10 py-3.5 text-sm font-bold uppercase tracking-widest hover:bg-blue-600 transition-all shadow-[0_10px_20px_rgba(46,163,242,0.2)]"
                type="button"
              >
                  {buttonText}
              </button>
          </div>
      </form>
    </div>
  );
};
