import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { ColorControl, RangeControl, SelectControl } from './StyleControls';
import { Input } from "@/core/ui/library/input";
import { Disc, Grid3X3, Image as ImageIcon, PaintBucket, Trash2, Video } from 'lucide-react';

interface WoodBackgroundControlProps {
    attributes: unknown;
    updateAttributes: (attrs: unknown) => void;
}

export const WoodBackgroundControl: React.FC<WoodBackgroundControlProps> = ({ attributes, updateAttributes }) => {
    // Divi uses icons for tabs: [PaintBucket (Color), Gradient, Image, Video, Pattern, Mask]
    
    // Helper to clear specific background type
    const clearBackground = (type: string) => {
        if (type === 'color') updateAttributes({ backgroundColor: '' });
        if (type === 'gradient') updateAttributes({ backgroundGradient: '' });
        if (type === 'image') updateAttributes({ backgroundImage: '' });
        if (type === 'video') updateAttributes({ backgroundVideo: '' }); // Future
    };

    return (
        <div className="space-y-4">
            <Tabs defaultValue="color" className="w-full">
                <TabsList className="grid w-full grid-cols-4 bg-zinc-100 p-1 h-9 mb-2">
                    <TabsTrigger value="color" title="Cor de Fundo" className="h-7 text-xs data-[state=active]:bg-white data-[state=active]:text-[#2ea3f2] data-[state=active]:shadow-sm">
                        <PaintBucket size={14} />
                    </TabsTrigger>
                    <TabsTrigger value="gradient" title="Gradiente" className="h-7 text-xs data-[state=active]:bg-white data-[state=active]:text-[#2ea3f2] data-[state=active]:shadow-sm">
                        <Disc size={14} />
                    </TabsTrigger>
                    <TabsTrigger value="image" title="Imagem" className="h-7 text-xs data-[state=active]:bg-white data-[state=active]:text-[#2ea3f2] data-[state=active]:shadow-sm">
                        <ImageIcon size={14} />
                    </TabsTrigger>
                    {/* Video, Pattern, Mask reserved for future complexity if requested, keeping to 3 core for now as video is huge */}
                    <TabsTrigger value="video" title="Vídeo" disabled className="h-7 text-xs opacity-50 cursor-not-allowed">
                        <Video size={14} />
                    </TabsTrigger>
                </TabsList>

                {/* COLOR TAB */}
                <TabsContent value="color" className="space-y-4 animate-in fade-in-50 duration-200">
                    <div className="space-y-2">
                         <div className="flex justify-between items-center">
                            <label className="text-[10px] font-bold text-zinc-500 uppercase">Cor Sólida</label>
                            {attributes.backgroundColor && (
                                <button onClick={() => clearBackground('color')} className="text-zinc-400 hover:text-red-500 transition-colors" title="Limpar Cor">
                                    <Trash2 size={12}/>
                                </button>
                            )}
                         </div>
                        <ColorControl 
                            label="" // Hidden label
                            value={attributes.backgroundColor} 
                            onChange={(val) => updateAttributes({ backgroundColor: val })} 
                        />
                    </div>
                </TabsContent>

                {/* GRADIENT TAB */}
                <TabsContent value="gradient" className="space-y-4 animate-in fade-in-50 duration-200">
                    <div className="space-y-2">
                         <div className="flex justify-between items-center">
                            <label className="text-[10px] font-bold text-zinc-500 uppercase">Gradiente CSS</label>
                            {attributes.backgroundGradient && (
                                <button onClick={() => clearBackground('gradient')} className="text-zinc-400 hover:text-red-500 transition-colors" title="Limpar Gradiente">
                                    <Trash2 size={12}/>
                                </button>
                            )}
                         </div>
                        <Input 
                            value={attributes.backgroundGradient || ''}
                            onChange={(e) => updateAttributes({ backgroundGradient: e.target.value })}
                            placeholder="linear-gradient(...)"
                            className="text-[11px] font-mono h-8"
                        />
                        <p className="text-[10px] text-zinc-400">
                           Ex: linear-gradient(90deg, #6c2eb9 0%, #2ea3f2 100%)
                        </p>
                    </div>
                </TabsContent>

                {/* IMAGE TAB */}
                <TabsContent value="image" className="space-y-4 animate-in fade-in-50 duration-200">
                     <div className="space-y-2">
                         <div className="flex justify-between items-center">
                            <label className="text-[10px] font-bold text-zinc-500 uppercase">Imagem de Fundo</label>
                            {attributes.backgroundImage && (
                                <button onClick={() => clearBackground('image')} className="text-zinc-400 hover:text-red-500 transition-colors" title="Limpar Imagem">
                                    <Trash2 size={12}/>
                                </button>
                            )}
                         </div>
                        
                        <div className="flex gap-2">
                            <Input 
                                value={attributes.backgroundImage || ''}
                                onChange={(e) => updateAttributes({ backgroundImage: e.target.value })}
                                placeholder="https://..."
                                className="text-[11px] h-8 flex-1"
                            />
                             <button className="h-8 px-2 bg-zinc-100 hover:bg-zinc-200 rounded border border-zinc-200 text-zinc-500">
                                <ImageIcon size={14} />
                             </button>
                        </div>
                        
                        {attributes.backgroundImage && (
                            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-dashed border-zinc-200">
                                <SelectControl 
                                    label="Tamanho" 
                                    value={attributes.backgroundSize} 
                                    options={[
                                        { label: 'Capa (Cover)', value: 'cover' },
                                        { label: 'Conter (Contain)', value: 'contain' },
                                        { label: 'Real', value: 'auto' },
                                    ]} 
                                    onChange={(val) => updateAttributes({ backgroundSize: val })} 
                                />
                                <SelectControl 
                                    label="Posição" 
                                    value={attributes.backgroundPosition} 
                                    options={[
                                        { label: 'Centro', value: 'center' },
                                        { label: 'Topo Esquerda', value: 'top left' },
                                        { label: 'Topo Direita', value: 'top right' },
                                        { label: 'Base Esquerda', value: 'bottom left' },
                                        { label: 'Base Direita', value: 'bottom right' },
                                    ]} 
                                    onChange={(val) => updateAttributes({ backgroundPosition: val })} 
                                />
                                <SelectControl 
                                    label="Repetição" 
                                    value={attributes.backgroundRepeat} 
                                    options={[
                                        { label: 'Não Repetir', value: 'no-repeat' },
                                        { label: 'Repetir', value: 'repeat' },
                                        { label: 'Repetir X', value: 'repeat-x' },
                                        { label: 'Repetir Y', value: 'repeat-y' },
                                    ]} 
                                    onChange={(val) => updateAttributes({ backgroundRepeat: val })} 
                                />
                                <SelectControl 
                                    label="Blend Mode" 
                                    value={attributes.backgroundBlend} 
                                    options={[
                                        { label: 'Normal', value: 'normal' },
                                        { label: 'Multiply', value: 'multiply' },
                                        { label: 'Screen', value: 'screen' },
                                        { label: 'Overlay', value: 'overlay' },
                                        { label: 'Darken', value: 'darken' },
                                        { label: 'Lighten', value: 'lighten' },
                                    ]} 
                                    onChange={(val) => updateAttributes({ backgroundBlend: val })} 
                                />
                            </div>
                        )}
                    </div>
                </TabsContent>
            </Tabs>
        </div>
    );
};
