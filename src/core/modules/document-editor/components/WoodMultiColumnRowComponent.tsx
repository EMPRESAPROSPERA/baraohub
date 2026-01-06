import React, { useState } from 'react';
import { NodeViewWrapper, NodeViewContent, NodeViewProps } from '@tiptap/react';
import { WoodActionToolbar, WoodAddButton } from './WoodActionToolbar';
import { LayoutTemplate, X } from 'lucide-react';

export const WoodMultiColumnRowComponent = (props: NodeViewProps) => {
    const { node, updateAttributes, deleteNode, editor, getPos } = props;
    const { columns } = node.attrs;
    const selected = props.selected;
    const [showSettings, setShowSettings] = useState(false);

    const layouts = [
        { label: '1 Coluna', cols: ['1fr'] },
        { label: '2 Colunas (50/50)', cols: ['1fr', '1fr'] },
        { label: '3 Colunas', cols: ['1fr', '1fr', '1fr'] },
        { label: '4 Colunas', cols: ['1fr', '1fr', '1fr', '1fr'] },
        { label: '30/70', cols: ['30%', '70%'] },
        { label: '70/30', cols: ['70%', '30%'] },
    ];

    const handleLayoutChange = (newCols: string[]) => {
        const currentCount = node.childCount;
        const newCount = newCols.length;
        const pos = getPos();

        // Update attributes first to change grid CSS
        updateAttributes({ columns: newCols });

        if (newCount > currentCount) {
            // Need to ADD columns
            const diff = newCount - currentCount;
            // Create array of new column nodes - COMPACT HTML to avoid schema whitespace issues
            const newNodes = Array(diff).fill('<wood-column><p></p></wood-column>').join('');
            
            // Insert at the END of the row
            // Position = start of row + content size
            editor.chain().insertContentAt(pos + node.content.size + 1, newNodes).run();

        } else if (newCount < currentCount) {
             // Need to REMOVE columns (from the end)
             // Tiptap doesn't have a simple "remove last N children" command easily accessible by index without mapping.
             // But we can delete a range.
             // We need to find the position of the Nth child.
             // For simplicity/safety, we might just warn the user or leave them in the DOM (hidden by CSS grid?).
             // Actually, if we leave them, they might overflow the grid or just stack weirdly.
             // Let's NOT delete content for now to avoid accidental data loss. Divi often keeps modules in a "unused" pile or just reflows them.
             // If we just switch 2 cols to 1 col, both columns will just stack or squeeze if we change the grid css.
             // BUT our grid logic uses `gridTemplateColumns`. 
             // If we have 2 contents but 1 col def, grid will usually put 2nd item in a new implicit row.
             // That's acceptable behavior for "switching to smaller layout" - user sees content is still there.
             // So we only handle adding.
        }

        setShowSettings(false);
    };

    // State for the "Add New Row" picker (bottom of component)
    const [showAddRowMenu, setShowAddRowMenu] = useState(false);

    const handleAddRow = (cols: string[]) => {
       const pos = getPos();
       const nodeSize = node.nodeSize;
       
       // Construct HTML for the new row with correct number of columns
       const columnsHTML = cols.map(() => `<wood-column><p></p></wood-column>`).join('');
       const newRowHTML = `<wood-multi-column-row columns="${JSON.stringify(cols).replace(/"/g, "'")}">${columnsHTML}</wood-multi-column-row>`;
       
       editor.chain()
             .insertContentAt(pos + nodeSize, newRowHTML)
             .run();
             
       setShowAddRowMenu(false);
    };

    const isMenuOpen = showSettings || showAddRowMenu;

    return (
        <NodeViewWrapper 
            className={`relative group/row transition-all border-2 border-transparent rounded-sm ${selected ? 'border-[#39c65d] ring-1 ring-[#39c65d]/20' : 'hover:border-[#39c65d]/50'} ${isMenuOpen ? 'z-[100]' : 'z-[40] hover:z-[70] focus-within:z-[100]'}`}
        >
             {/* Divi-style Toolbar (Green) - Offset Left 30px */}
             <div className={`transition-opacity duration-200 ${selected ? 'opacity-100' : 'opacity-0 group-hover/row:opacity-100'}`}>
                <WoodActionToolbar 
                    type="row" 
                    label="Linha"
                    onSettings={() => setShowSettings(!showSettings)}
                    onDuplicate={() => {
                        const json = node.toJSON();
                        editor.chain().insertContentAt(getPos() + node.nodeSize, json).run();
                    }}
                    onDelete={deleteNode}
                />
            </div>

            {/* Settings Layout Configuration Panel (Top) */}
            {showSettings && (
                <div className="absolute top-8 left-10 z-[100] bg-white shadow-xl border border-zinc-200 rounded-lg p-3 w-64 animate-in fade-in zoom-in-95 duration-200 cursor-default" onClick={e => e.stopPropagation()}>
                    <div className="flex justify-between items-center mb-2 border-b border-zinc-100 pb-2">
                        <span className="text-xs font-bold text-zinc-600 flex items-center gap-1">
                            <LayoutTemplate size={12} /> Configurações da Linha
                        </span>
                        <button onClick={() => setShowSettings(false)} className="text-zinc-400 hover:text-red-500">
                            <X size={12} />
                        </button>
                    </div>
                    
                    {/* Layouts */}
                    <div className="mb-4">
                        <label className="text-[10px] uppercase font-bold text-zinc-400 mb-1 block">Estrutura</label>
                        <div className="grid grid-cols-2 gap-2">
                            {layouts.map((layout, i) => (
                                <button 
                                    key={i}
                                    onClick={() => handleLayoutChange(layout.cols)}
                                    className="flex gap-1 items-center justify-center p-2 rounded border border-zinc-200 hover:border-[#39c65d] hover:bg-[#39c65d]/10 transition-colors bg-zinc-50"
                                    title={layout.label}
                                >
                                    {layout.cols.map((c, idx) => (
                                        <div key={idx} className="bg-zinc-300 h-3 rounded-sm" style={{ width: c === '1fr' ? '10px' : c.includes('70') ? '14px' : '6px', flex: c === '1fr' ? 1 : 'none' }}></div>
                                    ))}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Spacing */}
                    <div>
                        <label className="text-[10px] uppercase font-bold text-zinc-400 mb-1 block">Espaçamento</label>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                             <div>
                                <label className="block text-zinc-500 mb-1">Topo</label>
                                <input 
                                    type="number" 
                                    value={node.attrs.paddingTop || 0}
                                    onChange={(e) => updateAttributes({ paddingTop: parseInt(e.target.value) || 0 })}
                                    className="w-full border rounded p-1"
                                />
                             </div>
                             <div>
                                <label className="block text-zinc-500 mb-1">Base</label>
                                <input 
                                    type="number" 
                                    value={node.attrs.paddingBottom || 0}
                                    onChange={(e) => updateAttributes({ paddingBottom: parseInt(e.target.value) || 0 })}
                                    className="w-full border rounded p-1"
                                />
                             </div>
                        </div>
                    </div>
                </div>
            )}

            {/* 
                Deep Selector Fix:
                Tiptap wraps content in data-node-view-content-react. 
                We must target THAT div to apply the grid, otherwise it acts as a single block child.
            */}
            <div 
                className="[&_[data-node-view-content-react]]:grid [&_[data-node-view-content-react]]:gap-4 [&_[data-node-view-content-react]]:min-h-[50px] [&_[data-node-view-content-react]]:w-full"
                style={{ 
                    // Pass the calculated columns as a CSS variable for the child to use
                    '--wood-cols': (Array.isArray(columns) ? columns : ['1fr', '1fr'])
                        .map((w: string) => w.endsWith('%') ? `${w}` : w)
                        .join(' '),
                    '--wood-mt': `${node.attrs.marginTop || 0}px`,
                    '--wood-mb': `${node.attrs.marginBottom || 0}px`,
                    '--wood-ml': `${node.attrs.marginLeft || 0}px`,
                    '--wood-mr': `${node.attrs.marginRight || 0}px`,
                } as React.CSSProperties}
            >
                <style>{`
                    [data-node-view-content-react] {
                        grid-template-columns: var(--wood-cols);
                        padding-top: ${node.attrs.paddingTop || 0}px;
                        padding-bottom: ${node.attrs.paddingBottom || 0}px;
                        padding-left: ${node.attrs.paddingLeft || 0}px;
                        padding-right: ${node.attrs.paddingRight || 0}px;
                        margin-top: var(--wood-mt);
                        margin-bottom: var(--wood-mb);
                        margin-left: var(--wood-ml);
                        margin-right: var(--wood-mr);
                    }
                `}</style>
                 <NodeViewContent className="contents" />
            </div>

            {/* Add Row Button (Green) */}
            <WoodAddButton 
                color="green" 
                onClick={() => setShowAddRowMenu(!showAddRowMenu)} 
            />

             {/* Add Row Picker (Bottom) */}
             {showAddRowMenu && (
                <div className="absolute left-1/2 -translate-x-1/2 -bottom-36 z-[100] bg-white shadow-xl border border-zinc-200 rounded-lg p-3 w-64 animate-in fade-in zoom-in-95 duration-200 cursor-default" onClick={e => e.stopPropagation()}>
                    <div className="flex justify-between items-center mb-2 border-b border-zinc-100 pb-2">
                        <span className="text-xs font-bold text-zinc-600 flex items-center gap-1">
                            <LayoutTemplate size={12} /> Nova Linha
                        </span>
                        <button onClick={() => setShowAddRowMenu(false)} className="text-zinc-400 hover:text-red-500">
                            <X size={12} />
                        </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        {layouts.map((layout, i) => (
                            <button 
                                key={i}
                                onClick={() => handleAddRow(layout.cols)}
                                className="flex gap-1 items-center justify-center p-2 rounded border border-zinc-200 hover:border-[#39c65d] hover:bg-[#39c65d]/10 transition-colors bg-zinc-50"
                                title={`Adicionar Linha: ${layout.label}`}
                            >
                                {layout.cols.map((c, idx) => (
                                    <div key={idx} className="bg-zinc-300 h-3 rounded-sm" style={{ width: c === '1fr' ? '10px' : c.includes('70') ? '14px' : '6px', flex: c === '1fr' ? 1 : 'none' }}></div>
                                ))}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </NodeViewWrapper>
    );
};
