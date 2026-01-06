import { useState, useRef } from 'react';
import { NodeViewWrapper, NodeViewContent, NodeViewProps } from '@tiptap/react';
import { WoodAddButton } from './WoodActionToolbar';
import { WoodModulePicker } from './WoodModulePicker';

export const WoodColumnComponent = (props: NodeViewProps) => {
    const { node, editor, getPos } = props;
    const [showModuleMenu, setShowModuleMenu] = useState(false);
    const [isDragOver, setIsDragOver] = useState(false);
    const anchorRef = useRef<HTMLDivElement>(null);
    
    const selected = props.selected;
    
    // Check if column is effectively empty (no children, or just empty paragraphs/breaks)
    const hasContent = node.textContent.trim().length > 0 || (node.childCount > 0 && node.firstChild?.type.name !== 'paragraph');
    const isEmpty = !hasContent;

    const insertModule = (html: string) => {
        const pos = getPos();
        editor.chain()
            .deleteRange({ from: pos + 1, to: pos + node.nodeSize - 1 })
            .insertContentAt(pos + 1, html)
            .run();
        setShowModuleMenu(false);
    };
    
    const handleDragOver = (e: React.DragEvent) => {
        // Only show indicator if dragging a valid component
        const isSidebarDrag = e.dataTransfer.types.includes('componenttype');
        const isInternalDrag = editor.view.dragging;
        
        if (isSidebarDrag || isInternalDrag) {
             setIsDragOver(true);
             // We preventDefault here to tell the browser this IS a drop target.
             // This allows the 'drop' event to fire and Tiptap to handle it.
             e.preventDefault();
        }
    };

    const handleDragLeave = (e: React.DragEvent) => {
        setIsDragOver(false);
    };

    const handleDrop = (e: React.DragEvent) => {
        setIsDragOver(false);
        // We do NOT preventDefault here for internal moves, 
        // as we want the event to bubble up to Tiptap's internal handler.
    };

    return (
        <NodeViewWrapper 
            className={`relative min-h-[50px] transition-all duration-200 flex flex-col group/col 
                ${selected ? 'ring-2 ring-zinc-400 bg-zinc-50/50' : 'hover:bg-zinc-50/30'} 
                ${isEmpty ? 'bg-zinc-50/20 border-2 border-dashed border-zinc-300/60 rounded-md min-h-[80px]' : ''} 
                ${showModuleMenu ? 'z-[100]' : ''}
                ${isDragOver ? 'ring-2 ring-emerald-500 bg-emerald-50/40 border-emerald-400 scale-[1.02] shadow-lg z-50' : ''}
            `}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
        >
             <div className={`h-full border border-dashed border-transparent hover:border-zinc-300/50 rounded transition-colors p-2 ${isEmpty ? 'flex flex-col' : ''}`}>
                 {isEmpty && (
                     <div className="flex flex-col items-center justify-center gap-2 py-4 select-none cursor-default pointer-events-none">
                         <span className={`text-xs font-medium transition-colors ${isDragOver ? 'text-emerald-600 font-bold scale-110' : 'text-slate-400'}`}>
                            {isDragOver ? 'Soltar aqui' : 'Arraste conteúdo aqui'}
                         </span>
                         {!isDragOver && (
                             <div className="relative pointer-events-auto" ref={anchorRef}>
                                <WoodAddButton 
                                    color="gray" 
                                    className="relative"
                                    onClick={() => setShowModuleMenu(!showModuleMenu)}
                                />
                                
                                {/* Module Picker Menu */}
                                {showModuleMenu && (
                                    <WoodModulePicker 
                                        onSelect={insertModule}
                                        onClose={() => setShowModuleMenu(false)}
                                        anchorElement={anchorRef.current}
                                    />
                                )}
                             </div>
                         )}
                     </div>
                 )}
                 
                 <div className="flex-1 min-h-[50px]">
                    <NodeViewContent className="h-full min-h-[50px]" />
                 </div>
                 
                 {/* Visual Drop Overlay for Non-Empty Columns */}
                 {!isEmpty && isDragOver && (
                     <div className="absolute inset-0 bg-emerald-500/10 border-2 border-emerald-500 rounded pointer-events-none z-50 flex items-center justify-center">
                         <span className="bg-emerald-600 text-white text-xs font-bold px-2 py-1 rounded shadow-sm">
                             Soltar Módulo
                         </span>
                     </div>
                 )}
             </div>
        </NodeViewWrapper>
    );
};
