import React from 'react';
import { FieldContainer } from './FieldContainer';

interface Option {
  label: string;
  value: string;
}

interface SelectProps {
  label: string;
  description?: string;
  value: string;
  onChange: (value: string) => void;
  options: Option[] | Record<string, { label: string }>;
}

export const Select: React.FC<SelectProps> = ({
  label,
  description,
  value,
  onChange,
  options,
}) => {
  // Normalize options to array
  const formattedOptions = Array.isArray(options) 
    ? options 
    : Object.entries(options).map(([val, opt]) => ({ label: opt.label, value: val }));

  return (
    <FieldContainer label={label} description={description}>
      <div className="et-core-control-select-wrapper">
        <select
            className="et-core-control-input et-core-control-input--select"
            value={value}
            onChange={(e) => onChange(e.target.value)}
        >
            {formattedOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                    {opt.label}
                </option>
            ))}
        </select>
        <span className="et-core-control-select-arrow" />
      </div>
    </FieldContainer>
  );
};
