import React, { useState } from 'react';
import { Label } from "@/core/ui/library/label";
import { Slider } from "@/core/ui/library/slider";
import { ColorControl, SelectControl } from './StyleControls';
import { Link2, Link2Off } from 'lucide-react';

interface BorderProps {
    attrs: unknown;
    updateAttributes: (attrs: unknown) => void;
}

export const WoodBorderControl = ({ attrs, updateAttributes }: BorderProps) => {
    const [linked, setLinked] = useState(true);
    
    // Helper to get effective value
    const getVal = (key: string, def: number | string) => (attrs.layout && attrs.layout[key] !== undefined) ? attrs.layout[key] : def;
    const styles = attrs.layout || {};
    
    const update = (key: string, value: unknown) => {
        updateAttributes({
            ...attrs,
            layout: { ...styles, [key]: value }
        });
    };

    const handleRadiusChange = (val: number, corner?: string) => {
        if (linked) {
            updateAttributes({
                ...attrs,
                layout: { 
                    ...styles,
                    radiusTopLeft: val,
                    radiusTopRight: val,
                    radiusBottomRight: val,
                    radiusBottomLeft: val
                }
            });
        } else if (corner) {
            update(`radius${corner}`, val);
        }
    };

    const handleWidthChange = (val: number, side?: string) => {
        if (linked) {
            updateAttributes({
                ...attrs,
                layout: { 
                    ...styles,
                    borderWidthTop: val,
                    borderWidthRight: val,
                    borderWidthBottom: val,
                    borderWidthLeft: val
                }
            });
        } else if (side) {
            update(`borderWidth${side}`, val);
        }
    };

    return (
        <div className="space-y-6">
            {/* Rounded Corners */}
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold text-zinc-600">Arredondamento (px)</Label>
                    <button onClick={() => setLinked(!linked)} className="text-zinc-400 hover:text-blue-500">
                        {linked ? <Link2 size={14} /> : <Link2Off size={14} />}
                    </button>
                </div>
                
                {linked ? (
                    <Slider 
                        value={[getVal('radiusTopLeft', 0)]} 
                        max={100} 
                        step={1}
                        className="py-1"
                        onValueChange={(v) => handleRadiusChange(v[0])}
                    />
                ) : (
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <span className="text-[10px] text-zinc-400">Superior Esq.</span>
                            <Slider value={[getVal('radiusTopLeft', 0)]} max={100} onValueChange={(v) => handleRadiusChange(v[0], 'TopLeft')} />
                        </div>
                        <div className="space-y-1">
                            <span className="text-[10px] text-zinc-400">Superior Dir.</span>
                            <Slider value={[getVal('radiusTopRight', 0)]} max={100} onValueChange={(v) => handleRadiusChange(v[0], 'TopRight')} />
                        </div>
                        <div className="space-y-1">
                            <span className="text-[10px] text-zinc-400">Inferior Dir.</span>
                            <Slider value={[getVal('radiusBottomRight', 0)]} max={100} onValueChange={(v) => handleRadiusChange(v[0], 'BottomRight')} />
                        </div>
                        <div className="space-y-1">
                            <span className="text-[10px] text-zinc-400">Inferior Esq.</span>
                            <Slider value={[getVal('radiusBottomLeft', 0)]} max={100} onValueChange={(v) => handleRadiusChange(v[0], 'BottomLeft')} />
                        </div>
                    </div>
                )}
            </div>

            {/* Border Styles */}
            <div className="space-y-4 pt-2 border-t border-zinc-100">
                <div className="space-y-3">
                    <Label className="text-xs font-semibold text-zinc-600">Largura da Borda (px)</Label>
                    {linked ? (
                        <Slider 
                            value={[getVal('borderWidthTop', 0)]} 
                            max={20} 
                            step={1}
                             className="py-1"
                            onValueChange={(v) => handleWidthChange(v[0])}
                        />
                    ) : (
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1"><span className="text-[10px] text-zinc-400">Topo</span><Slider value={[getVal('borderWidthTop', 0)]} max={20} onValueChange={(v) => handleWidthChange(v[0], 'Top')} /></div>
                            <div className="space-y-1"><span className="text-[10px] text-zinc-400">Direita</span><Slider value={[getVal('borderWidthRight', 0)]} max={20} onValueChange={(v) => handleWidthChange(v[0], 'Right')} /></div>
                            <div className="space-y-1"><span className="text-[10px] text-zinc-400">Baixo</span><Slider value={[getVal('borderWidthBottom', 0)]} max={20} onValueChange={(v) => handleWidthChange(v[0], 'Bottom')} /></div>
                            <div className="space-y-1"><span className="text-[10px] text-zinc-400">Esquerda</span><Slider value={[getVal('borderWidthLeft', 0)]} max={20} onValueChange={(v) => handleWidthChange(v[0], 'Left')} /></div>
                        </div>
                    )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                     <div className="space-y-2">
                        <Label className="text-xs font-semibold text-zinc-600">Cor da Borda</Label>
                        <ColorControl label="" value={styles.borderColor} onChange={(val) => update('borderColor', val)} />
                    </div>
                    <SelectControl 
                        label="Estilo da Borda" 
                        value={styles.borderStyle} 
                        options={[
                        { label: 'Sólida', value: 'solid' },
                        { label: 'Tracejada', value: 'dashed' },
                        { label: 'Pontilhada', value: 'dotted' },
                        { label: 'Dupla', value: 'double' },
                        { label: 'Nenhuma', value: 'none' },
                        ]} 
                        onChange={(val) => update('borderStyle', val)} 
                    />
                </div>
            </div>
        </div>
    );
};
