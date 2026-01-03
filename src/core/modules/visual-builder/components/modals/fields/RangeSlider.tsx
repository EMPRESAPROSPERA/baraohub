import React from 'react';
import { ResponsiveField, ResponsiveValue } from './ResponsiveField';

interface RangeSliderProps {
  label: string;
  value: ResponsiveValue<string | number>;
  unit?: string;
  allowedUnits?: string[];
  onChange: (value: ResponsiveValue<string | number>) => void;
  min?: number;
  max?: number;
  step?: number;
}

export const RangeSlider: React.FC<RangeSliderProps> = ({ 
  label, 
  value, 
  unit = 'px', 
  allowedUnits = ['px', '%', 'em', 'rem', 'vh', 'vw'],
  onChange, 
  min = 0, 
  max = 100, 
  step = 1 
}) => {
  
  return (
    <ResponsiveField label={label} value={value} onChange={onChange}>
       {(currentValue, updateValue) => {
           // Parse the current value (e.g., "20px" -> 20)
           const strVal = String(currentValue || '');
           let numericVal = parseFloat(strVal);
           let currentUnit = unit;
           
           // Attempt to extract unit if present
           if (!isNaN(numericVal)) {
               const match = strVal.match(/[a-z%]+$/i);
               if (match) currentUnit = match[0];
           } else {
               numericVal = 0;
           }

           const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
              updateValue(`${e.target.value}${currentUnit}`);
           };

           const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
             const newVal = e.target.value.replace(currentUnit, '').trim();
             if (newVal === '' || !isNaN(Number(newVal))) {
                updateValue(`${newVal}${currentUnit}`);
             }
           };

           const cycleUnit = () => {
             const currentIndex = allowedUnits.indexOf(currentUnit);
             const nextIndex = (currentIndex + 1) % allowedUnits.length;
             // If current unit is not in allowed, default to first allowed
             const nextUnit = currentIndex === -1 ? allowedUnits[0] : allowedUnits[nextIndex];
             updateValue(`${numericVal}${nextUnit}`);
           };

           return (
               <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={numericVal}
                    onChange={handleSliderChange}
                    className="flex-1 h-1 bg-[#d9dce3] rounded-lg appearance-none cursor-pointer accent-[#2ea3f2] hover:accent-[#2ea3f2]/80 transition-all font-sans"
                  />
                  <div className="relative flex items-center shrink-0">
                     <input
                       type="text"
                       className="w-20 bg-[#f1f5f9] border border-[#d9dce3] rounded text-[#32373c] text-xs pl-2 pr-8 py-1.5 focus:outline-none focus:border-[#2ea3f2] focus:bg-white transition-all font-sans font-semibold text-right"
                       value={strVal} // Show full string value
                       onChange={handleInputChange}
                     />
                     <button 
                        onClick={cycleUnit}
                        className="absolute right-1 px-1.5 py-0.5 text-[10px] font-bold text-[#2ea3f2] hover:bg-[#2ea3f2] hover:text-white rounded transition-colors uppercase"
                        title="Change Unit"
                     >
                        {currentUnit}
                     </button>
                  </div>
               </div>
           );
       }}
    </ResponsiveField>
  );
};
