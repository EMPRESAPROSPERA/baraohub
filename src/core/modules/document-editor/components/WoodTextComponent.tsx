
import React, { useState } from 'react';
import { NodeViewContent, NodeViewProps, NodeViewWrapper } from '@tiptap/react';
// import { DiviToolbar, DiviAddButton, DiviTextToolbar } from '@/core/modules/visual-builder/divi';
import { cn } from '@/core/ui/utils';

export const WoodTextComponent = (props: NodeViewProps) => {
    const { node, editor, getPos, selected } = props;
    const [isHovered, setIsHovered] = useState(false);
    const attrs = node.attrs;

    const styles: React.CSSProperties = {
        paddingTop: `${attrs.paddingTop}px`,
        paddingBottom: `${attrs.paddingBottom}px`,
        paddingLeft: `${attrs.paddingLeft}px`,
        paddingRight: `${attrs.paddingRight}px`,
        // Basic positioning
        position: 'relative',
        zIndex: attrs.zIndex as unknown,
    };

    // Tiptap selection combined with hover
    const isActive = selected || isHovered;

    return (
        <NodeViewWrapper 
            className={cn("et_pb_module et_pb_text", attrs.className)} 
            style={styles}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            data-et-vb-editable-element="true"
        >
            {isActive && (
                <>
                    {/* Highlight Border (Gray for Module) */}
                    <div className="et-vb-module-highlight" style={{ border: '1px solid #333', pointerEvents: 'none', position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10 }}></div>

                    {/* Toolbar */}
                    {/* <DiviToolbar /> */}
                    
                    {/* Add Module Button (Bottom) */}
                    <div style={{ position: 'absolute', bottom: 0, left: '50%', transform: 'translateX(-50%) translateY(50%)', zIndex: 20 }}>
                         <button 
                            className="bg-gray-500 text-white rounded-full p-1 text-xs"
                             onClick={() => {
                             // Tiptap Logic: Insert new Text Module below
                             editor.chain().focus().insertContentAt(getPos() + node.nodeSize, `
                                <wood-text><p>New Text Module</p></wood-text>
                            `).run();
                         }}>
                            + Mod
                         </button>
                    </div>
                </>
            )}

            {/* Inline Text Toolbar (Visible when text selected inside this NodeView) */}
            {/* <DiviTextToolbar editor={editor} /> */}

            <div className="et_pb_module_inner">
                 <NodeViewContent className="et_pb_text_inner outline-none" />
            </div>

        </NodeViewWrapper>
    );
};
