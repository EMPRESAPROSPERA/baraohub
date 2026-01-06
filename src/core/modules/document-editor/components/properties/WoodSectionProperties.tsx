import React from 'react';
import { Editor } from '@tiptap/react';
import { Settings2, Paintbucket } from 'lucide-react';
import { ScrollArea } from "@/core/ui/library/scroll-area";

interface WoodSectionPropertiesProps {
    editor: Editor;
}

export const WoodSectionProperties = ({ editor }: WoodSectionPropertiesProps) => {
    if (!editor) return null;

    const { paddingTop, paddingBottom, backgroundColor } = editor.getAttributes('woodSection');

    const updateAttribute = (attr: string, value: any) => {
        editor.chain().focus().updateAttributes('woodSection', { [attr]: value }).run();
    };

    const colors = ['transparent', '#f8fafc', '#f1f5f9', '#e2e8f0', '#bfdbfe', '#bbf7d0', '#fef3c7', '#fee2e2'];

    return (
        <div className="flex flex-col h-full bg-zinc-50/50">
             <div className="p-4 border-b border-border/60 bg-white">
                <div className="flex items-center gap-2 mb-1">
                    <span className="p-1 rounded bg-blue-100 text-blue-600">
                        <Settings2 size={14} />
                    </span>
                    <h3 className="font-semibold text-sm text-zinc-800">Seção</h3>
                </div>
                <p className="text-xs text-muted-foreground">Estize o contêiner da seção.</p>
            </div>

            <ScrollArea className="flex-1">
                <div className="p-4 space-y-6">
                    {/* Background Color */}
                    <div className="space-y-3">
                        <label className="text-xs font-medium text-zinc-500 uppercase tracking-wider flex items-center gap-1">
                            <Paintbucket size={12} /> Fundo
                        </label>
                        <div className="grid grid-cols-4 gap-2">
                             {colors.map(color => (
                                 <button
                                    key={color}
                                    onClick={() => updateAttribute('backgroundColor', color)}
                                    className={`h-8 w-full rounded border transition-all ${backgroundColor === color ? 'ring-2 ring-blue-500 ring-offset-1 border-blue-500' : 'border-zinc-200 hover:border-zinc-300'}`}
                                    style={{ 
                                        backgroundColor: color === 'transparent' ? 'white' : color,
                                        backgroundImage: color === 'transparent' ? 'linear-gradient(45deg, #f0f0f0 25%, transparent 25%, transparent 75%, #f0f0f0 75%, #f0f0f0), linear-gradient(45deg, #f0f0f0 25%, transparent 25%, transparent 75%, #f0f0f0 75%, #f0f0f0)' : 'none',
                                        backgroundSize: '8px 8px',
                                        backgroundPosition: '0 0, 4px 4px'
                                    }}
                                    title={color === 'transparent' ? 'Transparente' : color}
                                 />
                             ))}
                        </div>
                    </div>

                    {/* Spacing */}
                    <div className="space-y-3">
                        <label className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Espaçamento (px)</label>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-[10px] text-zinc-400 mb-1.5 block">Topo</label>
                                <input 
                                    type="number" 
                                    value={paddingTop}
                                    onChange={(e) => updateAttribute('paddingTop', parseInt(e.target.value) || 0)}
                                    className="w-full text-xs border border-zinc-200 rounded px-2 py-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                                />
                            </div>
                            <div>
                                <label className="text-[10px] text-zinc-400 mb-1.5 block">Base</label>
                                <input 
                                    type="number" 
                                    value={paddingBottom}
                                    onChange={(e) => updateAttribute('paddingBottom', parseInt(e.target.value) || 0)}
                                    className="w-full text-xs border border-zinc-200 rounded px-2 py-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </ScrollArea>
        </div>
    );
};
