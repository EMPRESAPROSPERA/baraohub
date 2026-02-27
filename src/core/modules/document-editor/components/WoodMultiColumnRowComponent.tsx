import React, { useState } from 'react';
import { NodeViewContent, NodeViewProps, NodeViewWrapper } from '@tiptap/react';
// import { DiviToolbar, DiviAddButton } from '@/core/modules/visual-builder/divi';
import { X } from 'lucide-react';
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { cn } from '@/core/ui/utils';

export const WoodMultiColumnRowComponent = (props: NodeViewProps) => {
    const { node, editor, getPos, selected, updateAttributes } = props;
    const { columns } = node.attrs;
    const [isHovered, setIsHovered] = useState(false);
    
    // Layout Picker State
    const [showAddRowMenu, setShowAddRowMenu] = useState(false);

    const layoutGroups = [
        {
            title: 'Colunas Iguais',
            type: 'flex',
            items: [
                { label: '1 Coluna', cols: ['100%'] },
                { label: '2 Colunas', cols: ['50%', '50%'] },
                { label: '3 Colunas', cols: ['33.33%', '33.33%', '33.33%'] },
                { label: '4 Colunas', cols: ['25%', '25%', '25%', '25%'] },
                { label: '5 Colunas', cols: ['20%', '20%', '20%', '20%', '20%'] },
                { label: '6 Colunas', cols: ['16.66%', '16.66%', '16.66%', '16.66%', '16.66%', '16.66%'] },
            ]
        },
        {
            title: 'Colunas Assimétricas',
            type: 'flex',
            items: [
                { label: '1/3 - 2/3', cols: ['33.33%', '66.66%'] },
                { label: '2/3 - 1/3', cols: ['66.66%', '33.33%'] },
                { label: '1/4 - 3/4', cols: ['25%', '75%'] },
                { label: '3/4 - 1/4', cols: ['75%', '25%'] },
                { label: '1/2 - 1/4 - 1/4', cols: ['50%', '25%', '25%'] },
                { label: '1/4 - 1/4 - 1/2', cols: ['25%', '25%', '50%'] },
            ]
        }
    ];

    const handleAddRow = (cols: string[]) => {
       const pos = getPos();
       const nodeSize = node.nodeSize;
       const columnsHTML = cols.map(() => `<wood-column><p></p></wood-column>`).join('');
       const newRowHTML = `<wood-multi-column-row columns="${JSON.stringify(cols).replace(/"/g, "'")}">${columnsHTML}</wood-multi-column-row>`;
       
       editor.chain()
             .insertContentAt(pos + nodeSize, newRowHTML)
             .run();
             
       setShowAddRowMenu(false);
    };

    const isMenuOpen = showAddRowMenu;
    const attrs = node.attrs;

    const styles: React.CSSProperties = {
        '--wood-cols': (Array.isArray(attrs.columns) ? attrs.columns : ['1fr', '1fr'])
            .map((w: string) => w.endsWith('%') ? `${w}` : w)
            .join(' '),
        '--wood-gutter': `${attrs.gutterWidth || 3}px`,
        // Mapping basic styles
        paddingTop: `${attrs.paddingTop}px`,
        paddingBottom: `${attrs.paddingBottom}px`,
        backgroundColor: attrs.backgroundColor,
        width: attrs.width || '80%', // Default row width
        margin: '0 auto', // Center row
        position: 'relative',
        zIndex: attrs.zIndex as unknown,
    } as React.CSSProperties;

    // Tiptap selection combined with hover
    const isActive = selected || isHovered || isMenuOpen;

    return (
        <NodeViewWrapper 
            className={cn("et_pb_row", attrs.className)}
            style={styles}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            data-et-vb-editable-element="true"
        >
             {isActive && (
                <>
                    {/* Highlight Border (Green for Row) */}
                    <div className="et-vb-module-highlight" style={{ border: '1px solid #0acfa0', pointerEvents: 'none', position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10 }}></div>
                    
                     {/* Toolbar - Replaced with HTML placeholder */}
                    {/* <DiviToolbar /> */}

                    {/* Add Row Button (Bottom) */}
                    <div style={{ position: 'absolute', bottom: 0, left: '50%', transform: 'translateX(-50%) translateY(50%)', zIndex: 50 }}>
                         <button 
                            className="bg-green-500 text-white rounded-full p-1"
                            onClick={() => setShowAddRowMenu(!showAddRowMenu)} 
                         >
                            +
                         </button>
                    </div>
                </>
            )}

            {/* Inner Grid for Columns */}
             <div 
                className="et_pb_row_inner"
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'var(--wood-cols)',
                    gap: 'var(--wood-gutter)',
                    alignItems: attrs.makeEqual ? 'stretch' : 'start',
                    width: '100%'
                }}
            >
                 <NodeViewContent className="contents" />
            </div>

             {/* Layout Picker Modal (Strictly positioned relative to button for now) */}
             {showAddRowMenu && (
                <div className="absolute left-1/2 -translate-x-1/2 bottom-[-420px] z-[100] bg-white shadow-[0_15px_50px_rgba(0,0,0,0.15)] border border-[#e1e5eb] rounded-xl p-0 w-[400px] animate-in fade-in slide-in-from-top-4 duration-300 cursor-default" onClick={e => e.stopPropagation()}>
                    <div className="flex justify-between items-center p-4 border-b border-[#f1f3f6]">
                        <h3 className="text-[11px] font-black text-[#32373c] uppercase tracking-widest">Escolher Layout</h3>
                        <button onClick={() => setShowAddRowMenu(false)} className="text-[#8a94a6] hover:text-red-500 transition-colors">
                            <X size={16} strokeWidth={3} />
                        </button>
                    </div>

                    <ScrollArea className="max-h-[350px]">
                        <div className="p-4 space-y-6">
                            {layoutGroups.map((group, gIdx) => (
                                <div key={gIdx} className="space-y-3">
                                    <div className="flex items-center gap-2">
                                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase text-white ${group.type === 'flex' ? 'bg-[#2ea3f2]' : 'bg-[#ff7e1d]'}`}>
                                            {group.type === group.type.toUpperCase() ? group.type : 'Flex'}
                                        </span>
                                        <span className="text-[10px] font-bold text-[#8a94a6] uppercase tracking-wider">{group.title}</span>
                                    </div>

                                    <div className="grid grid-cols-4 gap-3">
                                        {group.items.map((layout, i) => (
                                            <button 
                                                key={i}
                                                onClick={() => handleAddRow(layout.cols)}
                                                className="group/layout flex flex-col gap-1 p-2 rounded-lg border border-[#e1e5eb] hover:border-[#00c091] hover:shadow-md transition-all bg-white"
                                            >
                                                <div className="flex gap-1 w-full h-8 items-center">
                                                    {layout.cols.map((c, idx) => (
                                                        <div 
                                                            key={idx} 
                                                            className="bg-[#d5dbe5] group-hover/layout:bg-[#00c091]/20 h-full rounded-sm transition-colors" 
                                                            style={{ 
                                                                flex: c.includes('%') ? `0 0 calc(${c} - 2px)` : '1',
                                                                minWidth: '4px'
                                                            }}
                                                        ></div>
                                                    ))}
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </ScrollArea>
                </div>
            )}
        </NodeViewWrapper>
    );
};
