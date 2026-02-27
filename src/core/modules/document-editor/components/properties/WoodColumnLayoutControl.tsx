import React from 'react';
import { Columns, GripVertical, LayoutTemplate } from 'lucide-react';

interface WoodColumnLayoutControlProps {
    attributes: unknown;
    updateAttributes: (attrs: unknown) => void;
}

const layouts = [
    { id: '1', label: '1 Coluna', cols: ['100%'], icon: <div className="w-full h-4 bg-zinc-300 rounded-sm" /> },
    { id: '1-1', label: '2 Colunas', cols: ['50%', '50%'], icon: <div className="flex gap-1 w-full"><div className="w-1/2 h-4 bg-zinc-300 rounded-sm" /><div className="w-1/2 h-4 bg-zinc-300 rounded-sm" /></div> },
    { id: '1-1-1', label: '3 Colunas', cols: ['33.33%', '33.33%', '33.33%'], icon: <div className="flex gap-1 w-full"><div className="w-1/3 h-4 bg-zinc-300 rounded-sm" /><div className="w-1/3 h-4 bg-zinc-300 rounded-sm" /><div className="w-1/3 h-4 bg-zinc-300 rounded-sm" /></div> },
    { id: '1-2', label: '1/3 + 2/3', cols: ['33.33%', '66.66%'], icon: <div className="flex gap-1 w-full"><div className="w-1/3 h-4 bg-zinc-300 rounded-sm" /><div className="w-2/3 h-4 bg-zinc-300 rounded-sm" /></div> },
    { id: '2-1', label: '2/3 + 1/3', cols: ['66.66%', '33.33%'], icon: <div className="flex gap-1 w-full"><div className="w-2/3 h-4 bg-zinc-300 rounded-sm" /><div className="w-1/3 h-4 bg-zinc-300 rounded-sm" /></div> },
    { id: '1-3', label: '1/4 + 3/4', cols: ['25%', '75%'], icon: <div className="flex gap-1 w-full"><div className="w-1/4 h-4 bg-zinc-300 rounded-sm" /><div className="w-3/4 h-4 bg-zinc-300 rounded-sm" /></div> },
];

export const WoodColumnLayoutControl = ({ attributes, updateAttributes }: WoodColumnLayoutControlProps) => {
    
    // Determine current layout ID based on columns array (approximate)
    const currentCols = attributes.columns || ['100%'];
    const activeLayout = layouts.find(l => JSON.stringify(l.cols) === JSON.stringify(currentCols))?.id || 'custom';

    const handleLayoutChange = (layout: unknown) => {
        updateAttributes({ columns: layout.cols });
    };

    return (
        <div className="space-y-3">
             <div className="flex items-center gap-2 mb-2">
                <Columns size={14} className="text-violet-500" />
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Estrutura de Colunas</span>
            </div>
            
            <div className="grid grid-cols-3 gap-2">
                {layouts.map(layout => (
                    <button
                        key={layout.id}
                        onClick={() => handleLayoutChange(layout)}
                        className={`p-2 rounded border transition-all hover:bg-violet-50 flex flex-col items-center gap-1 ${activeLayout === layout.id ? "border-violet-500 bg-violet-50 ring-1 ring-violet-200" : "border-zinc-200 bg-white"}`}
                        title={layout.label}
                    >
                        <div className="w-8 h-4 opacity-70 scale-90">{layout.icon}</div>
                    </button>
                ))}
            </div>

            {/* Custom Column Input for Advanced Users */}
            <div className="pt-2 border-t border-dashed border-zinc-200 mt-2">
                <label className="text-[9px] text-zinc-400 font-bold block mb-1">Personalizado (em % ou fr)</label>
                <div className="flex gap-1">
                    {currentCols.map((col: string, idx: number) => (
                        <input 
                            key={idx}
                            value={col}
                            onChange={(e) => {
                                const newCols = [...currentCols];
                                newCols[idx] = e.target.value;
                                updateAttributes({ columns: newCols });
                            }}
                            className="w-full h-6 text-[10px] text-center bg-zinc-50 border border-zinc-200 rounded focus:border-violet-500 font-mono"
                        />
                    ))}
                </div>
            </div>
        </div>
    );
};
