import React, { useState } from 'react';

interface BorderSettingsProps {
  settings: unknown;
  onChange: (key: string, value: unknown) => void;
}

export const BorderSettings: React.FC<BorderSettingsProps> = ({ settings, onChange }) => {
  const [activeTab, setActiveTab] = useState<'all' | 'top' | 'right' | 'bottom' | 'left'>('all');

  // Simple version: uniform borders for now to save time, can expand to per-side later if needed.
  // Actually, let's just do "Rounded Corners" and "Border Styles" sections like Divi.

  const handleChange = (key: string, value: string) => {
    onChange(key, value);
  };

  return (
    <div className="space-y-6">
       {/* Rounded Corners */}
       <div className="space-y-3">
          <div className="flex justify-between items-center text-xs font-bold text-gray-600 uppercase tracking-widest">
             Rounded Corners
          </div>
          <div className="flex gap-2 items-center bg-gray-50/50 p-2 border rounded">
             <div className="flex flex-col gap-1 flex-1">
                 <input 
                   type="text" 
                   value={settings.borderRadius || ''}
                   onChange={(e) => handleChange('borderRadius', e.target.value)}
                   placeholder="0px"
                   className="border p-2 text-xs rounded text-center focus:outline-blue-400 bg-white"
                 />
                 <span className="text-[9px] text-gray-400 text-center uppercase tracking-wider font-semibold">Radius</span>
             </div>
             {/* We could add individual corners here later */}
          </div>
       </div>

       {/* Border Styles */}
       <div className="space-y-3">
          <div className="flex justify-between items-center text-xs font-bold text-gray-600 uppercase tracking-widest">
             Border Styles
          </div>
          <div className="space-y-3 bg-gray-50/50 p-3 border rounded">
             
             {/* Border Width */}
             <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-gray-400">Border Width</label>
                <div className="flex items-center gap-2">
                    <input 
                        type="range" min="0" max="20" 
                        value={parseInt(settings.borderWidth || '0')} 
                        onChange={(e) => handleChange('borderWidth', `${e.target.value}px`)}
                        className="flex-1 accent-[#2ea3f2]"
                    />
                    <input 
                        type="text" 
                        value={settings.borderWidth || '0px'}
                        onChange={(e) => handleChange('borderWidth', e.target.value)}
                        className="w-12 border p-1 text-xs rounded text-center"
                    />
                </div>
             </div>

             {/* Border Color */}
             <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-gray-400">Border Color</label>
                <div className="flex gap-2 items-center">
                    <input 
                      type="color" 
                      value={settings.borderColor || '#000000'}
                      onChange={(e) => handleChange('borderColor', e.target.value)}
                      className="w-8 h-8 rounded border-none cursor-pointer"
                    />
                    <input 
                      type="text" 
                      value={settings.borderColor || '#000000'}
                      onChange={(e) => handleChange('borderColor', e.target.value)}
                      className="flex-1 border p-1 text-xs rounded"
                    />
                </div>
             </div>

             {/* Border Style */}
             <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-gray-400">Border Style</label>
                <select 
                   value={settings.borderStyle || 'solid'}
                   onChange={(e) => handleChange('borderStyle', e.target.value)}
                   className="w-full border p-2 text-xs rounded bg-white"
                >
                    <option value="solid">Solid</option>
                    <option value="dashed">Dashed</option>
                    <option value="dotted">Dotted</option>
                    <option value="double">Double</option>
                    <option value="none">None</option>
                </select>
             </div>

          </div>
       </div>
    </div>
  );
};
