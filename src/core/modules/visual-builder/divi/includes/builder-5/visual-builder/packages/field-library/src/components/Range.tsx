import React from 'react';
import { FieldContainer } from './FieldContainer';

interface RangeProps {
  label: string;
  description?: string;
  value: string;
  onChange: (value: string) => void;
  min?: number;
  max?: number;
  step?: number;
  defaultUnit?: string;
}

export const Range: React.FC<RangeProps> = ({
  label,
  description,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  defaultUnit = 'px'
}) => {
  // Extract number and unit
  const match = value.match(/^([\d.-]+)([a-z%]+)?$/);
  const numericValue = match ? parseFloat(match[1]) : parseFloat(value) || 0;
  const unit = match ? match[2] || defaultUnit : defaultUnit;

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(`${e.target.value}${unit}`);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(`${e.target.value}${unit}`);
  };

  return (
    <FieldContainer label={label} description={description} onReset={() => onChange(`0${defaultUnit}`)}>
      <div className="et-core-control-range-wrapper">
        <input
          type="range"
          className="et-core-control-range"
          min={min}
          max={max}
          step={step}
          value={numericValue}
          onChange={handleSliderChange}
        />
        <div className="et-core-control-range-input-wrapper">
            <input
            type="number"
            className="et-core-control-input et-core-control-input--number"
            value={numericValue}
            onChange={handleInputChange}
            />
             <span className="et-core-control-unit">{unit}</span>
        </div>
      </div>
    </FieldContainer>
  );
};
