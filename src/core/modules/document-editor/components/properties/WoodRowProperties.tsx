import React from 'react';
import { Editor } from '@tiptap/react';
import { LayoutTemplate, Columns } from 'lucide-react';
import { ScrollArea } from "@/core/ui/library/scroll-area";

interface WoodRowPropertiesProps {
    editor: Editor;
}

export const WoodRowProperties = ({ editor }: WoodRowPropertiesProps) => {
    if (!editor) return null;

    const { 
        paddingTop, paddingBottom, paddingLeft, paddingRight,
        marginTop, marginBottom, marginLeft, marginRight,
        columns 
    } = editor.getAttributes('woodMultiColumnRow');

    const updateAttribute = (attr: string, value: any) => {
        editor.chain().focus().updateAttributes('woodMultiColumnRow', { [attr]: value }).run();
    };

    const layouts = [
        { label: '1 Coluna', cols: ['1fr'] },
        { label: '2 Colunas (50/50)', cols: ['1fr', '1fr'] },
        { label: '3 Colunas', cols: ['1fr', '1fr', '1fr'] },
        { label: '30/70', cols: ['30%', '70%'] },
        { label: '70/30', cols: ['70%', '30%'] },
    ];

    const handleLayoutChange = (newCols: string[]) => {
         updateAttribute('columns', newCols);
    };

    return (
        <div className="flex flex-col h-full bg-zinc-50/50">
             <div className="p-4 border-b border-border/60 bg-white">
                <div className="flex items-center gap-2 mb-1">
                    <span className="p-1 rounded bg-green-100 text-green-600">
                        <LayoutTemplate size={14} />
                    </span>
                    <h3 className="font-semibold text-sm text-zinc-800">Linha</h3>
                </div>
                <p className="text-xs text-muted-foreground">Configurar layout e espaçamento.</p>
            </div>

            <ScrollArea className="flex-1">
                <div className="p-4 space-y-6">
                    
                    {/* Layouts (Ratios only for now to avoid breaking structure) */}
                    <div className="space-y-3">
                        <label className="text-xs font-medium text-zinc-500 uppercase tracking-wider flex items-center gap-1">
                            <Columns size={12} /> Estrutura
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                             {layouts.map((layout, i) => (
                                 <button 
                                    key={i}
                                    onClick={() => handleLayoutChange(layout.cols)}
                                    className={`flex gap-1 items-center justify-center p-2 rounded border transition-colors bg-white ${JSON.stringify(columns) === JSON.stringify(layout.cols) ? 'border-green-500 ring-1 ring-green-500 bg-green-50' : 'border-zinc-200 hover:border-green-400'}`}
                                    title={layout.label}
                                >
                                    {layout.cols.map((c, idx) => (
                                        <div key={idx} className="bg-zinc-300 h-2 rounded-sm" style={{ width: c === '1fr' ? '10px' : c.includes('70') ? '14px' : '6px', flex: c === '1fr' ? 1 : 'none' }}></div>
                                    ))}
                                </button>
                             ))}
                        </div>
                    </div>

                    {/* Spacing */}
                    <div className="space-y-4">
                        <label className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Espaçamento (px)</label>
                        
                        {/* Margins */}
                        <div className="bg-orange-50/50 p-2 rounded border border-orange-100">
                             <label className="text-[10px] font-bold text-orange-400 mb-2 block uppercase">Margem Ext.</label>
                             <div className="grid grid-cols-2 gap-2">
                                <div className="space-y-1">
                                    <label className="text-[10px] text-zinc-400">Topo</label>
                                    <input type="number" value={marginTop} onChange={(e) => updateAttribute('marginTop', parseInt(e.target.value) || 0)} className="w-full text-xs border border-zinc-200 rounded px-1 py-1" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] text-zinc-400">Base</label>
                                    <input type="number" value={marginBottom} onChange={(e) => updateAttribute('marginBottom', parseInt(e.target.value) || 0)} className="w-full text-xs border border-zinc-200 rounded px-1 py-1" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] text-zinc-400">Esq</label>
                                    <input type="number" value={marginLeft} onChange={(e) => updateAttribute('marginLeft', parseInt(e.target.value) || 0)} className="w-full text-xs border border-zinc-200 rounded px-1 py-1" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] text-zinc-400">Dir</label>
                                    <input type="number" value={marginRight} onChange={(e) => updateAttribute('marginRight', parseInt(e.target.value) || 0)} className="w-full text-xs border border-zinc-200 rounded px-1 py-1" />
                                </div>
                             </div>
                        </div>

                        {/* Padding */}
                        <div className="bg-green-50/50 p-2 rounded border border-green-100">
                             <label className="text-[10px] font-bold text-green-400 mb-2 block uppercase">Preenchimento Int.</label>
                             <div className="grid grid-cols-2 gap-2">
                                <div className="space-y-1">
                                    <label className="text-[10px] text-zinc-400">Topo</label>
                                    <input type="number" value={paddingTop} onChange={(e) => updateAttribute('paddingTop', parseInt(e.target.value) || 0)} className="w-full text-xs border border-zinc-200 rounded px-1 py-1" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] text-zinc-400">Base</label>
                                    <input type="number" value={paddingBottom} onChange={(e) => updateAttribute('paddingBottom', parseInt(e.target.value) || 0)} className="w-full text-xs border border-zinc-200 rounded px-1 py-1" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] text-zinc-400">Esq</label>
                                    <input type="number" value={paddingLeft} onChange={(e) => updateAttribute('paddingLeft', parseInt(e.target.value) || 0)} className="w-full text-xs border border-zinc-200 rounded px-1 py-1" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] text-zinc-400">Dir</label>
                                    <input type="number" value={paddingRight} onChange={(e) => updateAttribute('paddingRight', parseInt(e.target.value) || 0)} className="w-full text-xs border border-zinc-200 rounded px-1 py-1" />
                                </div>
                             </div>
                        </div>
                    </div>
                </div>
            </ScrollArea>
        </div>
    );
};
