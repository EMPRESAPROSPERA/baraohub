import React from 'react';
import { ResponsiveField, ResponsiveValue } from './ResponsiveField';

interface ColorPickerProps {
  label: string;
  value: ResponsiveValue<string>;
  onChange: (value: ResponsiveValue<string>) => void;
}

const GLOBAL_COLORS = [
  '#ffffff', '#000000', '#2ea3f2', '#81d742', '#fb8c00', '#ff4c4c', '#7c4cff', '#00bcd4'
];

export const ColorPicker: React.FC<ColorPickerProps> = ({ label, value, onChange }) => {
  return (
    <ResponsiveField label={label} value={value} onChange={onChange}>
       {(currentValue, updateValue) => {
           // Ensure value is a string for the input
           const val = String(currentValue || '');
           
           return (
              <div className="flex flex-col gap-3">
                <div className="flex gap-2 items-center">
                  {/* Swatch / Input Overlay */}
                  <div className="relative w-10 h-10 rounded shadow-inner overflow-hidden border border-[#d9dce3] shrink-0">
                     <input
                       type="color"
                       value={val.startsWith('#') ? val : '#000000'}
                       onChange={(e) => updateValue(e.target.value)}
                       className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[150%] h-[150%] p-0 m-0 border-none cursor-pointer"
                     />
                  </div>
                  
                  {/* Hex Input */}
                  <input
                    type="text"
                    className="flex-1 bg-[#f1f5f9] border border-[#d9dce3] rounded text-[#32373c] text-sm px-3 py-2.5 focus:outline-none focus:border-[#2ea3f2] focus:bg-white transition-all font-mono uppercase"
                    value={val}
                    onChange={(e) => updateValue(e.target.value)}
                    placeholder="#RRGGBB"
                  />
                </div>

                {/* Global Colors */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {GLOBAL_COLORS.map((color) => (
                    <button
                       key={color}
                       onClick={() => updateValue(color)}
                       className={`w-6 h-6 rounded-full border border-gray-100 shadow-sm transition-transform hover:scale-110 active:scale-95 ${val.toLowerCase() === color.toLowerCase() ? 'ring-2 ring-[#2ea3f2] ring-offset-1' : ''}`}
                       style={{ backgroundColor: color }}
                       title={color}
                    />
                  ))}
                </div>
              </div>
           );
       }}
    </ResponsiveField>
  );
};
