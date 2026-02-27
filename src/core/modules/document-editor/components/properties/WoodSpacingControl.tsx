import React, { useState } from 'react';
import { Link, Link2Off } from 'lucide-react';
import { Input } from "@/core/ui/library/input";

interface WoodSpacingControlProps {
    label: string;
    type: 'margin' | 'padding';
    attributes: unknown;
    updateAttributes: (attrs: unknown) => void;
}

export const WoodSpacingControl = ({ label, type, attributes, updateAttributes }: WoodSpacingControlProps) => {
    const [linked, setLinked] = useState(false);
    const [unit, setUnit] = useState('px'); // Default unit

    const sides = ['Top', 'Right', 'Bottom', 'Left'];
    
    // Helper to get raw value
    const getValue = (side: string) => {
        const val = attributes[`${type}${side}`];
        if (val === undefined || val === null) return '';
        // If string with unit, strip it for display in number input if same unit
        if (typeof val === 'string' && val.endsWith(unit)) {
            return val.replace(unit, '');
        }
        return val;
    };

    const handleChange = (side: string, val: string) => {
        const numVal = val === '' ? undefined : (parseFloat(val) || 0);
        const finalVal = numVal === undefined ? undefined : `${numVal}${unit}`;

        if (linked) {
            const updates: unknown = {};
            sides.forEach(s => updates[`${type}${s}`] = finalVal);
            updateAttributes(updates);
        } else {
            updateAttributes({ [`${type}${side}`]: finalVal });
        }
    };

    return (
        <div className="bg-white/50 p-2 rounded border border-zinc-100 shadow-sm mb-2">
            <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">{label}</span>
                <div className="flex items-center gap-2">
                    <button 
                        onClick={() => setLinked(!linked)} 
                        className={`p-1 rounded hover:bg-zinc-100 transition-colors ${linked ? "text-blue-500 bg-blue-50" : "text-zinc-400"}`}
                        title={linked ? "Desvincular valores" : "Vincular valores"}
                    >
                        {linked ? <Link size={12} /> : <Link2Off size={12} />}
                    </button>
                    {/* Unit Selector - simplified for now */}
                    <select 
                        value={unit} 
                        onChange={(e) => setUnit(e.target.value)} 
                        className="text-[9px] font-bold bg-transparent text-zinc-400 border-none outline-none cursor-pointer hover:text-zinc-600"
                    >
                        <option value="px">px</option>
                        <option value="%">%</option>
                        <option value="em">em</option>
                        <option value="rem">rem</option>
                        <option value="vw">vw</option>
                        <option value="vh">vh</option>
                    </select>
                </div>
            </div>
            
            <div className="grid grid-cols-2 gap-2">
                {/* Top/Bottom Group */}
                <div className="space-y-2">
                     <div className="relative">
                        <Input 
                            value={getValue('Top')} 
                            onChange={(e) => handleChange('Top', e.target.value)} 
                            className="h-7 text-center text-[11px] font-mono pr-5" 
                            placeholder="0"
                        />
                        <span className="absolute right-1.5 top-1.5 text-[8px] text-zinc-300 font-bold pointer-events-none">T</span>
                     </div>
                     <div className="relative">
                        <Input 
                            value={getValue('Bottom')} 
                            onChange={(e) => handleChange('Bottom', e.target.value)} 
                            className="h-7 text-center text-[11px] font-mono pr-5"
                            placeholder="0"
                        />
                        <span className="absolute right-1.5 top-1.5 text-[8px] text-zinc-300 font-bold pointer-events-none">B</span>
                     </div>
                </div>

                {/* Left/Right Group */}
                <div className="space-y-2">
                     <div className="relative">
                        <Input 
                            value={getValue('Left')} 
                            onChange={(e) => handleChange('Left', e.target.value)} 
                            className="h-7 text-center text-[11px] font-mono pr-5" 
                            placeholder="0"
                        />
                        <span className="absolute right-1.5 top-1.5 text-[8px] text-zinc-300 font-bold pointer-events-none">L</span>
                     </div>
                     <div className="relative">
                        <Input 
                            value={getValue('Right')} 
                            onChange={(e) => handleChange('Right', e.target.value)} 
                            className="h-7 text-center text-[11px] font-mono pr-5" 
                            placeholder="0"
                        />
                        <span className="absolute right-1.5 top-1.5 text-[8px] text-zinc-300 font-bold pointer-events-none">R</span>
                     </div>
                </div>
            </div>
        </div>
    );
};
