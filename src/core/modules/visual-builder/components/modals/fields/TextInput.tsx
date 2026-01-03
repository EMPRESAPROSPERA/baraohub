import React from 'react';
import { SettingFieldWrapper } from './SettingFieldWrapper';

interface TextInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: 'text' | 'number';
}

export const TextInput: React.FC<TextInputProps> = ({ label, value, onChange, placeholder, type = 'text' }) => {
  return (
    <SettingFieldWrapper label={label}>
      <input
        type={type}
        className="w-full bg-[#f1f5f9] border border-[#d9dce3] rounded text-[#32373c] text-sm px-3 py-2.5 focus:outline-none focus:border-[#2ea3f2] focus:bg-white transition-all font-sans"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </SettingFieldWrapper>
  );
};
