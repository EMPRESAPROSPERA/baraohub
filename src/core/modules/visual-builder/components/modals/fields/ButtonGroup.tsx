import React from 'react';
import { SettingFieldWrapper } from './SettingFieldWrapper';

interface ButtonGroupOption {
  label: React.ReactNode;
  value: string;
  title?: string;
}

interface ButtonGroupProps {
  label: string;
  options: ButtonGroupOption[];
  value: string;
  onChange: (value: string) => void;
  allowMultiple?: boolean; // If true, simpler toggle logic would be needed externally, usually
}

export const ButtonGroup: React.FC<ButtonGroupProps> = ({ label, options, value, onChange }) => {
  return (
    <SettingFieldWrapper label={label}>
       <div className="flex bg-[#f1f5f9] rounded border border-[#d9dce3] overflow-hidden w-fit p-[2px]">
          {options.map((option) => (
             <button
               key={option.value}
               onClick={() => onChange(option.value)}
               title={option.title}
               className={`
                 px-3 py-1.5 text-xs font-semibold rounded-sm transition-all flex items-center justify-center min-w-[32px]
                 ${value === option.value 
                   ? 'bg-[#2ea3f2] text-white shadow-sm' 
                   : 'text-[#8f969c] hover:text-[#32373c] hover:bg-gray-200'}
               `}
             >
                {option.label}
             </button>
          ))}
       </div>
    </SettingFieldWrapper>
  );
};
