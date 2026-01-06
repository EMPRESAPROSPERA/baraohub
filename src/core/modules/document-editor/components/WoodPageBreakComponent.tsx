import React from 'react';
import { NodeViewWrapper, NodeViewProps } from '@tiptap/react';
import { Scissors, FilePlus } from 'lucide-react';

export const WoodPageBreakComponent = (props: NodeViewProps) => {
    return (
        <NodeViewWrapper className="wood-page-break-container my-8 relative group">
            <div className="flex items-center gap-4 w-full">
                <div className="h-[1px] flex-1 bg-dashed border-t border-dashed border-primary/40 group-hover:border-primary/80 transition-colors"></div>
                <div className="flex items-center gap-2 px-3 py-1 bg-primary/10 border border-primary/30 rounded-full text-primary text-[10px] font-bold uppercase tracking-widest shadow-sm">
                    <Scissors className="w-3 h-3" />
                    <span>Quebra de Página</span>
                    <FilePlus className="w-3 h-3" />
                </div>
                <div className="h-[1px] flex-1 bg-dashed border-t border-dashed border-primary/40 group-hover:border-primary/80 transition-colors"></div>
            </div>
            
            <div className="absolute right-0 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
                 <button 
                    onClick={props.deleteNode}
                    className="p-1.5 bg-destructive/10 text-destructive rounded hover:bg-destructive hover:text-white transition-all mr-2"
                    title="Remover Quebra"
                 >
                    <Scissors className="w-3.5 h-3.5 rotate-180" />
                 </button>
            </div>
        </NodeViewWrapper>
    );
};
