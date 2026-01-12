import React from 'react';
import { Input } from "@/core/ui/library/input";
import { Slider } from "@/core/ui/library/slider";

interface RangeControlProps {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}

export const RangeControl: React.FC<RangeControlProps> = ({
  label,
  value,
  min = 0,
  max = 100,
  step = 1,
  unit = 'px',
  onChange
}) => {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-medium text-zinc-600">{label}</label>
        <span className="text-xs text-zinc-400">{value}{unit}</span>
      </div>
      <Slider
        value={[value]}
        onValueChange={(vals) => onChange(vals[0])}
        min={min}
        max={max}
        step={step}
        className="w-full"
      />
    </div>
  );
};

interface ColorControlProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export const ColorControl: React.FC<ColorControlProps> = ({
  label,
  value,
  onChange
}) => {
  return (
    <div className="space-y-2">
      <label className="text-xs font-medium text-zinc-600">{label}</label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={value || '#000000'}
          onChange={(e) => onChange(e.target.value)}
          className="w-8 h-8 rounded border border-zinc-200 cursor-pointer"
        />
        <Input
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 h-8 text-xs font-mono"
          placeholder="#000000"
        />
      </div>
    </div>
  );
};
