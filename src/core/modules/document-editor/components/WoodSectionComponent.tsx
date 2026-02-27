import React, { useState } from 'react';
import { NodeViewContent, NodeViewProps, NodeViewWrapper } from '@tiptap/react';
// import { DiviToolbar, DiviAddButton } from '@/core/modules/visual-builder/divi'; -- Legacy components removed
import { cn } from '@/core/ui/utils';

export const WoodSectionComponent = (props: NodeViewProps) => {
    const { node, editor, getPos, selected } = props;
    const [isHovered, setIsHovered] = useState(false);

    const attrs = node.attrs;

    // Use Divi V5 naming convention for inline styles derived from attributes
    const styles: React.CSSProperties = {
        paddingTop: `${attrs.paddingTop}px`,
        paddingBottom: `${attrs.paddingBottom}px`,
        paddingLeft: `${attrs.paddingLeft}px`,
        paddingRight: `${attrs.paddingRight}px`,
        backgroundColor: attrs.backgroundColor,
        // ... mapped attributes would go here ... 
        position: 'relative',
        outline: 'none', // Reset Tiptap default
    };
    
    // Tiptap selection combined with hover
    const isActive = selected || isHovered;

    return (
        <NodeViewWrapper 
            className={cn("et_pb_section", attrs.className)} 
            style={styles}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            data-et-vb-editable-element="true"
        >
            {isActive && (
                <>
                    {/* Highlight Borders (Divi 5 uses separate elements for sides) */}
                    <div className="et-vb-module-highlight" data-side="top"></div>
                    <div className="et-vb-module-highlight" data-side="bottom"></div>
                    <div className="et-vb-module-highlight" data-side="left"></div>
                    <div className="et-vb-module-highlight" data-side="right"></div>
                    
                    {/* Toolbar - Placeholder for V5 Toolbar */}
                    {/* <DiviToolbar /> */}

                    {/* Add Section Button (Bottom) - Replaced with standard button for compatibility */}
                    <button 
                        className="et-vb-button et-vb-button--add-section"
                        style={{ position: 'absolute', bottom: '-20px', left: '50%', transform: 'translateX(-50%)', zIndex: 100 }}
                        onClick={() => {
                        // Tiptap Logic: Insert new Section below
                        editor.chain().focus().insertContentAt(getPos() + node.nodeSize, `
                            <wood-section>
                                <wood-multi-column-row>
                                    <wood-column><wood-text><p>New Section</p></wood-text></wood-column>
                                </wood-multi-column-row>
                            </wood-section>
                        `).run();
                    }}>
                        + Add Section
                    </button>
                </>
            )}

            {/* Inner Content (Rows) */}
            <NodeViewContent className="et_pb_section_inner" />
            
        </NodeViewWrapper>
    );
};

