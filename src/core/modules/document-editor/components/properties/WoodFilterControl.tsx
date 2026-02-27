import React from 'react';
import { Label } from "@/core/ui/library/label";
import { Slider } from "@/core/ui/library/slider";


interface FilterProps {
    attrs: unknown;
    updateAttributes: (attrs: unknown) => void;
}

export const WoodFilterControl = ({ attrs, updateAttributes }: FilterProps) => {
    const getVal = (key: string, def: number) => (attrs.layout && attrs.layout[key] !== undefined) ? attrs.layout[key] : def;
    const styles = attrs.layout || {};
    
    const update = (key: string, value: number) => {
        updateAttributes({
            ...attrs,
            layout: { ...styles, [key]: value }
        });
    };

    const FilterSlider = ({ label, attr, min = 0, max = 200, def = 100, unit = '%' }: unknown) => (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold text-zinc-600">{label}</Label>
                <span className="text-[10px] text-zinc-400 font-mono">{getVal(attr, def)}{unit}</span>
            </div>
            <Slider 
                value={[getVal(attr, def)]} 
                max={max} 
                min={min}
                step={1}
                onValueChange={(v) => update(attr, v[0])}
                className="py-1"
            />
        </div>
    );

    return (
        <div className="space-y-6">
            <FilterSlider label="Matiz (Hue)" attr="filterHueRotate" min={0} max={360} def={0} unit="deg" />
            <FilterSlider label="Saturação" attr="filterSaturate" def={100} />
            <FilterSlider label="Brilho" attr="filterBrightness" def={100} />
            <FilterSlider label="Contraste" attr="filterContrast" def={100} />
            <FilterSlider label="Inverter" attr="filterInvert" min={0} max={100} def={0} />
            <FilterSlider label="Sépia" attr="filterSepia" min={0} max={100} def={0} />
            <FilterSlider label="Opacidade" attr="filterOpacity" min={0} max={100} def={100} />
            <FilterSlider label="Desfoque (Blur)" attr="filterBlur" min={0} max={50} def={0} unit="px" />
            
            {/* Blend Mode - Simple Select for now */}
            <div className="space-y-2 pt-2 border-t border-zinc-100">
                <Label className="text-xs font-semibold text-zinc-600">Modo de Mistura (Blend Mode)</Label>
                <select 
                    className="w-full h-8 text-xs border rounded px-2 bg-white"
                    value={styles.mixBlendMode || 'normal'}
                    onChange={(e) => updateAttributes({ ...attrs, layout: { ...styles, mixBlendMode: e.target.value } })}
                >
                    <option value="normal">Normal</option>
                    <option value="multiply">Multiply</option>
                    <option value="screen">Screen</option>
                    <option value="overlay">Overlay</option>
                    <option value="darken">Darken</option>
                    <option value="lighten">Lighten</option>
                    <option value="color-dodge">Color Dodge</option>
                    <option value="color-burn">Color Burn</option>
                    <option value="hard-light">Hard Light</option>
                    <option value="soft-light">Soft Light</option>
                    <option value="difference">Difference</option>
                    <option value="exclusion">Exclusion</option>
                    <option value="hue">Hue</option>
                    <option value="saturation">Saturation</option>
                    <option value="color">Color</option>
                    <option value="luminosity">Luminosity</option>
                </select>
            </div>
        </div>
    );
};
