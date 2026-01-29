import React, { useState } from 'react';
import { FieldContainer } from './FieldContainer';
import { Icon } from '../../../icon-library/src/Icon';

interface ColorPickerProps {
  label: string;
  description?: string;
  value: string;
  onChange: (value: string) => void;
}

export const ColorPicker: React.FC<ColorPickerProps> = ({
  label,
  description,
  value,
  onChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <FieldContainer label={label} description={description} hasDynamicContent>
      <div className="et-core-control-color-picker-wrapper">
        <div 
            className="et-core-control-color-picker-swatch" 
            style={{ backgroundColor: value }}
            onClick={() => setIsOpen(!isOpen)}
        >
             {!value && <span className="et-core-control-color-picker-no-color" />}
        </div>
        <input
            type="text"
            className="et-core-control-input et-core-control-input--color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
        />
         {/* Placeholder for actual color picker modal/popover */}
         {isOpen && (
             <div className="et-core-color-picker-popover" style={{ 
                 position: 'absolute', 
                 zIndex: 100, 
                 background: '#fff', 
                 border: '1px solid #eee',
                 padding: '10px',
                 borderRadius: '4px',
                 boxShadow: '0 5px 15px rgba(0,0,0,0.1)'
             }}>
                 <div className="et-core-color-swatches">
                     {['#000000', '#FFFFFF', '#E02B20', '#E09900', '#EDF000', '#7CDA24', '#0C71C3', '#8300E9'].map(color => (
                         <div 
                            key={color} 
                            style={{ 
                                width: '20px', 
                                height: '20px', 
                                backgroundColor: color, 
                                display: 'inline-block', 
                                margin: '2px', 
                                cursor: 'pointer',
                                border: '1px solid #ddd'
                            }}
                            onClick={() => { onChange(color); setIsOpen(false); }}
                         />
                     ))}
                 </div>
             </div>
         )}
      </div>
    </FieldContainer>
  );
};
