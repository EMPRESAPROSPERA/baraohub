import React, { useState } from 'react';
import { NodeViewContent, NodeViewProps, NodeViewWrapper } from '@tiptap/react';
// import { DiviAddButton } from '@/core/modules/visual-builder/divi';
import { cn } from '@/core/ui/utils';

import { WoodModulePicker } from './WoodModulePicker';

export const WoodColumnComponent = (props: NodeViewProps) => {
    const { node, editor, getPos, selected } = props;
    const [isHovered, setIsHovered] = useState(false);
    const [showPicker, setShowPicker] = useState(false);
    
    // Check if column is effectively empty
    const hasContent = node.textContent.trim().length > 0 || (node.childCount > 0 && node.firstChild?.type.name !== 'paragraph');
    const isEmpty = !hasContent;

    const attrs = node.attrs;

    const styles: React.CSSProperties = {
        paddingTop: `${attrs.paddingTop}px`,
        paddingBottom: `${attrs.paddingBottom}px`,
        paddingLeft: `${attrs.paddingLeft}px`,
        paddingRight: `${attrs.paddingRight}px`,
        // Sizing
        width: attrs.width || 'auto',
        minHeight: attrs.minHeight || (isEmpty ? '50px' : 'auto'),
        // Layout
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        zIndex: attrs.zIndex as unknown,
    };

    return (
        <NodeViewWrapper 
            className={cn("et_pb_column", attrs.className)} 
            style={styles}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
             {/* Add Module Button (Visible when empty or hovered) */}
             {(isEmpty || isHovered) && (
                <div style={{ position: 'relative', width: '100%', display: 'flex', justifyContent: 'center', padding: '10px 0', zIndex: 10 }}>
                     <button 
                        className="bg-gray-400 text-white rounded-full p-1"
                        onClick={() => setShowPicker(true)} 
                     >
                        + Add
                     </button>
                     {showPicker && (
                         <WoodModulePicker 
                            onSelect={(html) => {
                                editor.chain().focus().insertContentAt(getPos() + 1, html).run();
                                setShowPicker(false);
                            }}
                            onClose={() => setShowPicker(false)}
                         />
                     )}
                </div>
             )}

            <NodeViewContent className="et_pb_column_inner" style={{ flex: 1, width: '100%' }} />
        </NodeViewWrapper>
    );
};
