import React from 'react';
import { Label } from "@/core/ui/library/label";
import { Slider } from "@/core/ui/library/slider";


interface TransformProps {
    attrs: unknown;
    updateAttributes: (attrs: unknown) => void;
}

export const WoodTransformControl = ({ attrs, updateAttributes }: TransformProps) => {
    const getVal = (key: string, def: number) => (attrs.layout && attrs.layout[key] !== undefined) ? attrs.layout[key] : def;
    const styles = attrs.layout || {};
    
    const update = (key: string, value: number) => {
        updateAttributes({
            ...attrs,
            layout: { ...styles, [key]: value }
        });
    };

    const updateOrigin = (val: string) => {
        updateAttributes({
            ...attrs,
            layout: { ...styles, transformOrigin: val }
        });
    }

    return (
        <div className="space-y-6">
            {/* Scale */}
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold text-zinc-600">Escala (%)</Label>
                    <span className="text-[10px] text-zinc-400 font-mono">{getVal('transformScale', 100)}%</span>
                </div>
                <Slider 
                    value={[getVal('transformScale', 100)]} 
                    max={200} 
                    min={0}
                    step={1}
                    onValueChange={(v) => update('transformScale', v[0])}
                />
            </div>

            {/* Content Translate */}
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold text-zinc-600">Transladar (X/Y)</Label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                     <div>
                        <Label className="text-[10px] text-zinc-400 mb-1 block">Eixo X (px)</Label>
                        <Slider value={[getVal('transformTranslateX', 0)]} max={200} min={-200} onValueChange={(v) => update('transformTranslateX', v[0])} />
                     </div>
                     <div>
                        <Label className="text-[10px] text-zinc-400 mb-1 block">Eixo Y (px)</Label>
                        <Slider value={[getVal('transformTranslateY', 0)]} max={200} min={-200} onValueChange={(v) => update('transformTranslateY', v[0])} />
                     </div>
                </div>
            </div>

            {/* Rotate */}
            <div className="space-y-3">
                 <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold text-zinc-600">Rotacionar</Label>
                    <span className="text-[10px] text-zinc-400 font-mono">{getVal('transformRotate', 0)}deg</span>
                </div>
                {/* 3D Rotation Mockup - Divi has X/Y/Z, we start with Z (2D) */}
                <Slider value={[getVal('transformRotate', 0)]} max={360} min={-360} onValueChange={(v) => update('transformRotate', v[0])} />
            </div>

            {/* Skew */}
            <div className="space-y-3">
                 <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold text-zinc-600">Inclinar (Skew)</Label>
                </div>
                 <div className="grid grid-cols-2 gap-2">
                     <div>
                        <Label className="text-[10px] text-zinc-400 mb-1 block">Eixo X (deg)</Label>
                        <Slider value={[getVal('transformSkewX', 0)]} max={90} min={-90} onValueChange={(v) => update('transformSkewX', v[0])} />
                     </div>
                     <div>
                        <Label className="text-[10px] text-zinc-400 mb-1 block">Eixo Y (deg)</Label>
                        <Slider value={[getVal('transformSkewY', 0)]} max={90} min={-90} onValueChange={(v) => update('transformSkewY', v[0])} />
                     </div>
                </div>
            </div>

            {/* Origin */}
            <div className="space-y-2 pt-2 border-t border-zinc-100">
                <Label className="text-xs font-semibold text-zinc-600">Origem da Transformação</Label>
                <div className="flex justify-center p-4 bg-zinc-50 rounded border border-zinc-100">
                    <div className="grid grid-cols-3 gap-2 w-24 h-24">
                        {['top left', 'top center', 'top right', 'center left', 'center center', 'center right', 'bottom left', 'bottom center', 'bottom right'].map(pos => (
                            <button
                                key={pos}
                                onClick={() => updateOrigin(pos)}
                                className={`w-full h-full rounded-sm border ${styles.transformOrigin === pos ? 'bg-purple-500 border-purple-600' : 'bg-white border-zinc-300 hover:bg-zinc-100'}`}
                                title={pos}
                            />
                        ))}
                    </div>
                </div>
            </div>

        </div>
    );
};
