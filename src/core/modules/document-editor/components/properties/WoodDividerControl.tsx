import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { ColorControl, RangeControl, SelectControl } from './StyleControls';
import { DIVIDER_STYLES, DividerStyleKey } from './WoodDividerSvgs';
import { ArrowDown, ArrowUp, Divide, FlipHorizontal, FlipVertical } from 'lucide-react';
import { Switch } from "@/core/ui/library/switch";
import { Label } from "@/core/ui/library/label";

interface WoodDividerControlProps {
    attributes: unknown;
    updateAttributes: (attrs: unknown) => void;
}

export const WoodDividerControl: React.FC<WoodDividerControlProps> = ({ attributes, updateAttributes }) => {
    
    const DividerTab = ({ type }: { type: 'Top' | 'Bottom' }) => {
        const prefix = `divider${type}`;
        const currentStyle = attributes[`${prefix}Style`] as DividerStyleKey || 'none';
        
        return (
            <div className="space-y-4 pt-2">
                 {/* Style Picker */}
                 <div className="space-y-1">
                    <label className="text-[10px] font-bold text-zinc-500 uppercase">Estilo do Divisor</label>
                    <div className="grid grid-cols-3 gap-2">
                         {Object.entries(DIVIDER_STYLES).map(([key, def]) => (
                             <button 
                                key={key}
                                onClick={() => updateAttributes({ [`${prefix}Style`]: key })}
                                className={`h-12 border rounded flex items-center justify-center p-2 transition-all overflow-hidden ${currentStyle === key ? 'border-[#6c2eb9] bg-[#6c2eb9]/5' : 'border-zinc-200 hover:border-zinc-300'}`}
                                title={def.label}
                             >
                                 {def.path ? (
                                     <svg viewBox={def.viewBox} preserveAspectRatio="none" className="w-full h-full text-current" style={{ color: currentStyle === key ? '#6c2eb9' : '#cbd5e1' }}>
                                         <path d={def.path} fill="currentColor" />
                                     </svg>
                                 ) : (
                                     <span className="text-[10px] text-zinc-400">Nenhum</span>
                                 )}
                             </button>
                         ))}
                    </div>
                 </div>

                 {currentStyle !== 'none' && (
                     <div className="space-y-4 animate-in fade-in-50">
                        <ColorControl 
                            label="Cor do Divisor" 
                            value={attributes[`${prefix}Color`]} 
                            onChange={(val) => updateAttributes({ [`${prefix}Color`]: val })} 
                        />
                        
                        <RangeControl 
                            label="Altura do Divisor (px)" 
                            value={attributes[`${prefix}Height`]} // TODO: Handle responsive check? attributes[`${prefix}Height`] could be object
                            // Assuming responsive disabled for MVP of this field, or passing simplified value
                            onChange={(val) => updateAttributes({ [`${prefix}Height`]: val })} 
                            min={0}
                            max={500}
                        />

                        {/* Flip Controls */}
                        <div className="flex gap-4">
                            <div className="flex items-center gap-2">
                                <Switch 
                                    id={`${prefix}FlipH`}
                                    checked={attributes[`${prefix}FlipH`]} 
                                    onCheckedChange={(c) => updateAttributes({ [`${prefix}FlipH`]: c })}
                                />
                                <Label htmlFor={`${prefix}FlipH`} className="text-[10px] font-bold text-zinc-500 uppercase flex items-center gap-1">
                                    <FlipHorizontal size={12}/> Horizontal
                                </Label>
                            </div>
                            <div className="flex items-center gap-2">
                                <Switch 
                                    id={`${prefix}FlipV`}
                                    checked={attributes[`${prefix}FlipV`]} 
                                    onCheckedChange={(c) => updateAttributes({ [`${prefix}FlipV`]: c })}
                                />
                                <Label htmlFor={`${prefix}FlipV`} className="text-[10px] font-bold text-zinc-500 uppercase flex items-center gap-1">
                                    <FlipVertical size={12}/> Vertical
                                </Label>
                            </div>
                        </div>

                        <SelectControl 
                            label="Arranjo do Divisor"
                            value={attributes[`${prefix}Arrangement`]}
                            options={[
                                { label: 'Abaixo do Conteúdo', value: 'below' },
                                { label: 'Acima do Conteúdo', value: 'above' },
                            ]}
                            onChange={(val) => updateAttributes({ [`${prefix}Arrangement`]: val })}
                        />
                     </div>
                 )}
            </div>
        );
    };

    return (
        <Tabs defaultValue="top" className="w-full">
            <TabsList className="grid w-full grid-cols-2 bg-zinc-100 p-1 h-9">
                <TabsTrigger value="top" className="h-7 text-xs data-[state=active]:bg-white data-[state=active]:text-[#6c2eb9] data-[state=active]:shadow-sm">
                    <ArrowUp size={12} className="mr-1"/> Superior
                </TabsTrigger>
                <TabsTrigger value="bottom" className="h-7 text-xs data-[state=active]:bg-white data-[state=active]:text-[#6c2eb9] data-[state=active]:shadow-sm">
                    <ArrowDown size={12} className="mr-1"/> Inferior
                </TabsTrigger>
            </TabsList>
            <TabsContent value="top">
                <DividerTab type="Top" />
            </TabsContent>
            <TabsContent value="bottom">
                <DividerTab type="Bottom" />
            </TabsContent>
        </Tabs>
    );
};
