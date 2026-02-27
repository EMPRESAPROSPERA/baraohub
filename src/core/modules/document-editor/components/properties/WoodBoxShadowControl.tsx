import React from 'react';
import { Label } from "@/core/ui/library/label";
import { Slider } from "@/core/ui/library/slider";
import { ColorControl, SelectControl } from './StyleControls';

interface BoxShadowProps {
    attrs: unknown;
    updateAttributes: (attrs: unknown) => void;
}

export const WoodBoxShadowControl = ({ attrs, updateAttributes }: BoxShadowProps) => {
    const getVal = (key: string, def: number | string) => (attrs.layout && attrs.layout[key] !== undefined) ? attrs.layout[key] : def;
    const styles = attrs.layout || {};
    
    const update = (key: string, value: unknown) => {
        updateAttributes({
            ...attrs,
            layout: { ...styles, [key]: value }
        });
    };

    const applyPreset = (preset: number) => {
        // Divi-like presets
        const presets: unknown = {
            0: { boxShadowBlur: 0, boxShadowSpread: 0, boxShadowVertical: 0, boxShadowHorizontal: 0, boxShadowColor: 'rgba(0,0,0,0)' },
            1: { boxShadowBlur: 5, boxShadowSpread: 0, boxShadowVertical: 2, boxShadowHorizontal: 0, boxShadowColor: 'rgba(0,0,0,0.1)' }, // Soft Card
            2: { boxShadowBlur: 10, boxShadowSpread: 0, boxShadowVertical: 5, boxShadowHorizontal: 0, boxShadowColor: 'rgba(0,0,0,0.15)' }, // Floating
            3: { boxShadowBlur: 30, boxShadowSpread: 5, boxShadowVertical: 10, boxShadowHorizontal: 0, boxShadowColor: 'rgba(0,0,0,0.1)' }, // Deep
            4: { boxShadowBlur: 0, boxShadowSpread: 0, boxShadowVertical: 4, boxShadowHorizontal: 4, boxShadowColor: 'rgba(0,0,0,0.2)' }, // Hard Edge
            5: { boxShadowBlur: 20, boxShadowSpread: 0, boxShadowVertical: 0, boxShadowHorizontal: 0, boxShadowColor: 'rgba(0,0,0,0.1)' }, // Glow
            6: { boxShadowBlur: 4, boxShadowSpread: 0, boxShadowVertical: 2, boxShadowHorizontal: 0, boxShadowColor: 'rgba(0,0,0,0.2)', inputBoxShadowPosition: 'inner' }, // Inner
        };
        const p = presets[preset];
        updateAttributes({
            ...attrs,
            layout: { ...styles, ...p }
        });
    };

    return (
        <div className="space-y-6">
            {/* Presets Row */}
            <div className="space-y-2">
                 <Label className="text-xs font-semibold text-zinc-600 block mb-2">Predefinições (Presets)</Label>
                <div className="flex gap-2 overflow-x-auto pb-2">
                    {[0, 1, 2, 3, 4, 5, 6].map(i => (
                        <button
                            key={i}
                            onClick={() => applyPreset(i)}
                            className="w-8 h-8 rounded bg-white hover:bg-zinc-50 border border-zinc-200 shrink-0 transition-all focus:ring-2 ring-purple-500"
                            style={{ 
                                boxShadow: i === 0 ? 'none' : 
                                           i === 1 ? '0 2px 5px rgba(0,0,0,0.1)' :
                                           i === 2 ? '0 5px 10px rgba(0,0,0,0.15)' :
                                           i === 3 ? '0 10px 30px rgba(0,0,0,0.1)' :
                                           i === 4 ? '4px 4px 0 rgba(0,0,0,0.2)' :
                                           i === 5 ? '0 0 20px rgba(0,0,0,0.1)' :
                                           'inset 0 2px 4px rgba(0,0,0,0.1)'
                            }}
                            title={`Preset ${i}`}
                        />
                    ))}
                </div>
            </div>

            {/* Manual Controls */}
            <div className="space-y-3 pt-2 border-t border-zinc-100">
                 <div className="space-y-3">
                    <div className="flex justify-between"><Label className="text-xs text-zinc-500">Posição Horizontal</Label><span className="text-[10px] text-zinc-400">{getVal('boxShadowHorizontal', 0)}px</span></div>
                    <Slider value={[getVal('boxShadowHorizontal', 0)]} min={-100} max={100} onValueChange={(v) => update('boxShadowHorizontal', v[0])} />
                </div>
                <div className="space-y-3">
                    <div className="flex justify-between"><Label className="text-xs text-zinc-500">Posição Vertical</Label><span className="text-[10px] text-zinc-400">{getVal('boxShadowVertical', 0)}px</span></div>
                    <Slider value={[getVal('boxShadowVertical', 0)]} min={-100} max={100} onValueChange={(v) => update('boxShadowVertical', v[0])} />
                </div>
                <div className="space-y-3">
                    <div className="flex justify-between"><Label className="text-xs text-zinc-500">Desfoque</Label><span className="text-[10px] text-zinc-400">{getVal('boxShadowBlur', 0)}px</span></div>
                    <Slider value={[getVal('boxShadowBlur', 0)]} min={0} max={100} onValueChange={(v) => update('boxShadowBlur', v[0])} />
                </div>
                 <div className="space-y-3">
                    <div className="flex justify-between"><Label className="text-xs text-zinc-500">Propagação (Spread)</Label><span className="text-[10px] text-zinc-400">{getVal('boxShadowSpread', 0)}px</span></div>
                    <Slider value={[getVal('boxShadowSpread', 0)]} min={-50} max={50} onValueChange={(v) => update('boxShadowSpread', v[0])} />
                </div>
            </div>

            {/* Color and Position */}
            <div className="grid grid-cols-2 gap-2">
                     <div className="space-y-2">
                        <Label className="text-xs font-semibold text-zinc-600">Cor da Sombra</Label>
                        <ColorControl label="" value={styles.boxShadowColor} onChange={(val) => update('boxShadowColor', val)} />
                    </div>
                     <SelectControl 
                        label="Posição" 
                        value={styles.boxShadowPosition} 
                        options={[
                        { label: 'Externa', value: 'outer' },
                        { label: 'Interna (Inset)', value: 'inner' },
                        ]} 
                        onChange={(val) => update('boxShadowPosition', val)} 
                    />
            </div>
        </div>
    );
};
