import React from 'react';
import { Label } from "@/core/ui/library/label";
import { Slider } from "@/core/ui/library/slider";
import { Input } from "@/core/ui/library/input";
import { AlignCenter, AlignLeft, AlignRight, Maximize2, Monitor } from 'lucide-react';
import { DiviIcon } from '../icons/DiviIcon';

// TODO: Replace Lucide icons with WoodDiviIcon when available for alignments

interface SizingProps {
    attrs: unknown;
    updateAttributes: (attrs: unknown) => void;
}

export const WoodSizingControl = ({ attrs, updateAttributes }: SizingProps) => {
    // Helper to safely get value, default to 100% or auto
    const getVal = (key: string, def: string) => (attrs.layout && attrs.layout[key]) ? attrs.layout[key] : def;
    const styles = attrs.layout || {};
    
    // Generic updater
    const update = (key: string, value: string) => {
        updateAttributes({
            ...attrs,
            layout: { ...styles, [key]: value }
        });
    };

    // Alignment helper
    const AlignmentButton = ({ value, label, icon: Icon }: unknown) => (
        <button
            onClick={() => update('moduleAlignment', value)}
            className={`p-2 rounded border transition-colors ${styles.moduleAlignment === value 
                ? 'bg-purple-100 border-purple-200 text-purple-700' 
                : 'bg-white border-zinc-200 text-zinc-500 hover:bg-zinc-50'}`}
            title={label}
        >
            <Icon size={16} />
        </button>
    );

    return (
        <div className="space-y-4">
            {/* Width Controls */}
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold text-zinc-600">Largura</Label>
                    <DiviIcon icon={Monitor} size={12} className="text-zinc-400 opacity-0 group-hover:opacity-100" />
                </div>
                <div className="flex gap-2">
                    <Slider 
                        defaultValue={[parseInt(getVal('width', '100'))]} 
                        max={100} 
                        step={1}
                        className="flex-1"
                        onValueChange={(v) => update('width', `${v[0]}%`)}
                    />
                    <div className="w-16">
                         <input 
                            className="w-full text-xs h-8 border rounded px-2 text-right"
                            value={getVal('width', 'auto')}
                            onChange={(e) => update('width', e.target.value)}
                        />
                    </div>
                </div>
            </div>

            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold text-zinc-600">Largura Máxima</Label>
                </div>
                <div className="flex gap-2">
                    <Slider 
                        defaultValue={[parseInt(getVal('maxWidth', '100'))]} 
                        max={100} 
                        step={1}
                        className="flex-1"
                        onValueChange={(v) => update('maxWidth', `${v[0]}%`)}
                    />
                    <div className="w-16">
                         <input 
                            className="w-full text-xs h-8 border rounded px-2 text-right"
                            value={getVal('maxWidth', 'none')}
                            onChange={(e) => update('maxWidth', e.target.value)}
                        />
                    </div>
                </div>
            </div>

            {/* Alignment (Only relevant if width < 100%) */}
            <div className="space-y-2">
                <Label className="text-xs font-semibold text-zinc-600">Alinhamento do Módulo</Label>
                <div className="flex gap-1 bg-zinc-50 p-1 rounded border border-zinc-100">
                    <AlignmentButton value="left" label="Esquerda" icon={AlignLeft} />
                    <AlignmentButton value="center" label="Centro" icon={AlignCenter} />
                    <AlignmentButton value="right" label="Direita" icon={AlignRight} />
                </div>
            </div>

            {/* Min Height */}
            <div className="space-y-3 pt-2 border-t border-zinc-100">
                <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold text-zinc-600">Altura Mínima</Label>
                </div>
                 <div className="flex gap-2">
                    <div className="w-full">
                         <input 
                            className="w-full text-xs h-8 border rounded px-2"
                            value={getVal('minHeight', 'auto')}
                            onChange={(e) => update('minHeight', e.target.value)}
                            placeholder="ex: 300px, 50vh"
                        />
                    </div>
                </div>
            </div>
             
             {/* Height - Usually auto but allows override */}
             <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold text-zinc-600">Altura</Label>
                </div>
                 <div className="flex gap-2">
                     <div className="w-full">
                         <input 
                            className="w-full text-xs h-8 border rounded px-2"
                            value={getVal('height', 'auto')}
                            onChange={(e) => update('height', e.target.value)}
                            placeholder="ex: 500px"
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};
