import React, { useState } from 'react';
import { Slider } from "@/core/ui/library/slider";
import { Input } from "@/core/ui/library/input";
import { StateMode, ViewMode, WoodFieldWrapper } from './WoodFieldWrapper';

// Helper to handle value resolution
// Value can be T or { desktop: T, tablet: T, phone: T }
const getEffectiveValue = (value: unknown, mode: ViewMode, state: StateMode): unknown => {
    // 1. Handle Hover
    const stateVal = (value && value.default !== undefined) ? (state === 'hover' ? value.hover : value.default) : value;
    
    // 2. Handle Responsive
    if (stateVal && typeof stateVal === 'object' && stateVal.desktop !== undefined) {
        // We are in a responsive object
        // Specific mode value ?? Fallback to Desktop ?? undefined
        if (mode === 'desktop') return stateVal.desktop;
        if (mode === 'tablet') return stateVal.tablet ?? stateVal.desktop;
        if (mode === 'phone') return stateVal.phone ?? stateVal.tablet ?? stateVal.desktop;
    }
    
    // 3. Simple Value
    return stateVal;
};

// Helper to create update payload
const createUpdateValue = (currentValue: unknown, newValue: unknown, mode: ViewMode, state: StateMode): unknown => {
    // This is complex. We need to preserve existing structure while updating specific leaf.
    
    // Case A: Converting simple value to structure
    // If it was just "10px", now we need { desktop: "10px", phone: "5px" }
    
    // Strategy: 
    // If updating 'desktop' 'default' -> just set the value if it was simple before.
    // If updating 'phone' -> convert to object if it wasn't.
    
    let base = currentValue;
    
    // If we are in HOVER mode, we need a wrap
    if (state === 'hover') {
        if (typeof base !== 'object' || base.default === undefined) {
            base = { default: base, hover: undefined };
        }
        // now targeting base.hover
    }

    if (mode === 'desktop' && state === 'default') {
        // If it was already an object, update desktop key. Else return raw value.
        if (base && typeof base === 'object' && base.desktop !== undefined) {
            return { ...base, desktop: newValue };
        }
         return newValue;
    }

    // Promoting to Responsive Object (if it's not already)
    const currentObj = (base && typeof base === 'object' && base.desktop !== undefined) 
        ? base 
        : { desktop: base }; // Promote simple value to desktop

    return {
        ...currentObj,
        [mode]: newValue
    };
};

interface ControlProps {
    label: string;
    value: unknown;
    onChange: (val: unknown) => void;
    min?: number;
    max?: number;
    step?: number;
    unit?: string;
    className?: string; // Additional classes
}

export const RangeControl = ({ label, value, onChange, min = 0, max = 100, step = 1, unit = 'px' }: ControlProps) => {
    const [viewMode, setViewMode] = useState<ViewMode>('desktop');
    const [stateMode, setStateMode] = useState<StateMode>('default');

    const effectiveValue = getEffectiveValue(value, viewMode, stateMode) ?? 0;

    const handleUpdate = (newVal: number) => {
        const payload = createUpdateValue(value, newVal, viewMode, stateMode);
        onChange(payload);
    };

    return (
        <WoodFieldWrapper 
            label={label}
            viewMode={viewMode} onViewModeChange={setViewMode}
            stateMode={stateMode} onStateModeChange={setStateMode}
        >
            <div className={`space-y-3 ${stateMode === 'hover' ? 'border-l-2 border-[#2ea3f2] pl-2' : ''}`}>
                <div className="flex items-center justify-between h-4">
                     {/* Sub-label for context if needed */}
                     {(viewMode !== 'desktop' || stateMode !== 'default') && (
                        <span className="text-[9px] text-[#2ea3f2] uppercase font-bold">
                            {stateMode === 'hover' ? 'Hover ' : ''}
                            {viewMode !== 'desktop' ? viewMode : ''}
                        </span>
                     )}
                    <span className="text-[10px] text-zinc-400 font-mono ml-auto">{Math.round(effectiveValue)}{unit}</span>
                </div>
                <Slider 
                    value={[effectiveValue || 0]} 
                    max={max} 
                    min={min}
                    step={step}
                    onValueChange={(v) => handleUpdate(v[0])}
                    className="py-1"
                />
            </div>
        </WoodFieldWrapper>
    );
};

export interface SelectControlProps {
  label: string;
  value: unknown;
  onChange: (val: unknown) => void;
  options: { label: string; value: string }[];
  className?: string; 
}

export const SelectControl = ({ label, value, options, onChange }: SelectControlProps) => {
    const [viewMode, setViewMode] = useState<ViewMode>('desktop');
    const [stateMode, setStateMode] = useState<StateMode>('default');

    const effectiveValue = getEffectiveValue(value, viewMode, stateMode) || options[0]?.value;

    const handleUpdate = (newVal: string) => {
         const payload = createUpdateValue(value, newVal, viewMode, stateMode);
        onChange(payload);
    };

    return (
        <WoodFieldWrapper 
            label={label}
            viewMode={viewMode} onViewModeChange={setViewMode}
            stateMode={stateMode} onStateModeChange={setStateMode}
        >
             <div className={stateMode === 'hover' ? 'border-l-2 border-[#2ea3f2] pl-2' : ''}>
                <select 
                    className="w-full h-8 text-xs border rounded px-2 bg-white focus:border-[#2ea3f2] outline-none transition-colors text-zinc-700"
                    value={effectiveValue}
                    onChange={(e) => handleUpdate(e.target.value)}
                >
                    {options.map((opt: unknown) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                </select>
            </div>
        </WoodFieldWrapper>
    );
};

export const ColorControl = ({ label, value, onChange }: ControlProps) => {
    const [viewMode, setViewMode] = useState<ViewMode>('desktop');
    const [stateMode, setStateMode] = useState<StateMode>('default');
    
    // Divi-Standard Palette
    const presets = [
        'transparent', '#ffffff', '#000000', '#888888', '#e02b20', 
        '#ff8a00', '#edf000', '#7cda24', '#2ea3f2', '#8300e9', '#e022da'
    ];
    
    const effectiveValue = getEffectiveValue(value, viewMode, stateMode) || 'transparent';

    const handleUpdate = (newVal: string) => {
         const payload = createUpdateValue(value, newVal, viewMode, stateMode);
        onChange(payload);
    };

     return (
        <WoodFieldWrapper 
            label={label}
            viewMode={viewMode} onViewModeChange={setViewMode}
            stateMode={stateMode} onStateModeChange={setStateMode}
        >
            <div className={`space-y-2 ${stateMode === 'hover' ? 'border-l-2 border-[#2ea3f2] pl-2' : ''}`}>
                 {/* Palette */}
                 <div className="flex flex-wrap gap-1.5 mb-2">
                    {presets.map(color => (
                        <button
                            key={color}
                            onClick={() => handleUpdate(color)}
                            className={`w-5 h-5 rounded-full border border-zinc-200 transition-all transform hover:scale-110 shadow-sm ${effectiveValue === color ? 'ring-2 ring-blue-500 ring-offset-1 border-blue-500' : ''}`}
                            style={{ 
                                backgroundColor: color === 'transparent' ? 'white' : color,
                                backgroundImage: color === 'transparent' ? 'linear-gradient(45deg, #ddd 25%, transparent 25%, transparent 75%, #ddd 75%, #ddd), linear-gradient(45deg, #ddd 25%, transparent 25%, transparent 75%, #ddd 75%, #ddd)' : 'none',
                                backgroundSize: color === 'transparent' ? '6px 6px' : 'none',
                                backgroundPosition: color === 'transparent' ? '0 0, 3px 3px' : 'none'
                            }}
                            title={color === 'transparent' ? 'Transparente' : color}
                        />
                    ))}
                </div>

                <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded border border-zinc-200 overflow-hidden shrink-0 relative bg-white"
                        style={{ 
                             backgroundImage: 'linear-gradient(45deg, #ddd 25%, transparent 25%, transparent 75%, #ddd 75%, #ddd), linear-gradient(45deg, #ddd 25%, transparent 25%, transparent 75%, #ddd 75%, #ddd)',
                             backgroundSize: '6px 6px',
                             backgroundPosition: '0 0, 3px 3px'
                        }}
                    >
                         <div className="absolute inset-0" style={{ backgroundColor: effectiveValue === 'transparent' || !effectiveValue ? 'transparent' : effectiveValue }}></div>
                         <input 
                            type="color" 
                            value={(effectiveValue && effectiveValue !== 'transparent' && effectiveValue.startsWith('#')) ? effectiveValue : '#ffffff'} 
                            onChange={(e) => handleUpdate(e.target.value)}
                            className="absolute -top-1/2 -left-1/2 w-[200%] h-[200%] cursor-pointer p-0 m-0 border-0 opacity-0"
                        />
                    </div>
                    <Input 
                        value={effectiveValue} 
                        onChange={(e) => handleUpdate(e.target.value)}
                        className="h-8 text-[11px] font-mono text-zinc-700 bg-white border-zinc-200 focus:border-[#2ea3f2] transition-colors"
                        placeholder="Hex / RGB"
                    />
                </div>
            </div>
        </WoodFieldWrapper>
    );
};
