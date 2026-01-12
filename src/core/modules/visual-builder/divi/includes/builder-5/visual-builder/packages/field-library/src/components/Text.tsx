import React from 'react';
import { FieldContainer } from './FieldContainer';

interface TextProps {
  label: string;
  description?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  aiEnabled?: boolean;
}

export const Text: React.FC<TextProps> = ({
  label,
  description,
  value,
  onChange,
  placeholder,
  aiEnabled
}) => {
  return (
    <FieldContainer label={label} description={description} aiEnabled={aiEnabled}>
      <input
        type="text"
        className="et-core-control-input et-core-control-input--text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </FieldContainer>
  );
};
