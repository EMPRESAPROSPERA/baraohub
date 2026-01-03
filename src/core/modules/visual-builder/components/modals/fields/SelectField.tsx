import React from 'react';
import { ResponsiveField, ResponsiveValue } from './ResponsiveField';
import { ChevronDown } from 'lucide-react';

interface SelectFieldOption {
  label: string;
  value: string;
}

interface SelectFieldProps {
  label: string;
  value: ResponsiveValue<string>;
  options: SelectFieldOption[];
  onChange: (value: ResponsiveValue<string>) => void;
}

export const SelectField: React.FC<SelectFieldProps> = ({ label, value, options, onChange }) => {
  return (
    <ResponsiveField label={label} value={value} onChange={onChange}>
        {(currentValue, updateValue) => (
             <div className="relative">
                <select
                  className="w-full appearance-none bg-[#f1f5f9] border border-[#d9dce3] rounded text-[#32373c] text-sm px-3 py-2.5 focus:outline-none focus:border-[#2ea3f2] focus:bg-white transition-all font-sans pr-8 cursor-pointer"
                  value={String(currentValue || '')}
                  onChange={(e) => updateValue(e.target.value)}
                >
                  {options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500">
                  <ChevronDown size={14} />
                </div>
              </div>
        )}
    </ResponsiveField>
  );
};
