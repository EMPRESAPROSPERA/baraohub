import React, { useState, useRef } from 'react';
import { NodeViewWrapper } from '@tiptap/react';
import { WoodActionToolbar, WoodAddButton } from './WoodActionToolbar';
import { WoodModulePicker } from './WoodModulePicker';

import { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { Editor } from '@tiptap/react';

interface WoodBlockWrapperProps {
    node: ProseMirrorNode;
    selected: boolean;
    getPos: () => number;
    updateAttributes: (attrs: Record<string, any>) => void;
    deleteNode: () => void;
    children: React.ReactNode;
    className?: string;
    editor?: Editor; 
}

// NOTE: SmartDocumentEditor and Extensions must pass `editor` and `deleteNode` to this wrapper now!
// We can use a context or access editor from nodeView props in the specific components using `WoodBlockWrapper`.

export const WoodBlockWrapper = ({ node, selected, getPos, updateAttributes, deleteNode, editor, children, className = '' }: WoodBlockWrapperProps) => {
    const layout = node.attrs.layout || { marginTop: 0, marginBottom: 0, paddingTop: 10, paddingBottom: 10 };
    const [showModuleMenu, setShowModuleMenu] = useState(false);
    const anchorRef = useRef<HTMLDivElement>(null);

    return (
        <NodeViewWrapper 
            className={`relative group transition-all duration-200 rounded-sm border-2 border-transparent ${selected ? 'border-[#333] z-50' : 'hover:border-[#333]/30 z-30'} ${showModuleMenu ? 'z-[100]' : 'hover:z-[60] focus-within:z-[100]'} ${className}`}
            style={{
                marginTop: `${layout.marginTop}px`,
                marginBottom: `${layout.marginBottom}px`,
                paddingTop: `${layout.paddingTop}px`,
                paddingBottom: `${layout.paddingBottom}px`,
            }}
        >
            {/* Divi-style Toolbar (Grey/Black) */}
             <div className={`transition-opacity duration-200 ${selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                <WoodActionToolbar 
                    type="module" 
                    label={node.type.name.replace('wood', '')}
                    onSettings={() => console.log('Module Settings')}
                    onDuplicate={() => {
                         if (editor) {
                             const json = node.toJSON();
                             editor.chain().insertContentAt(getPos() + node.nodeSize, json).run();
                         }
                    }}
                    onDelete={deleteNode}
                />
            </div>

            {/* Content Area */}
            <div className="relative">
                {children}
            </div>
            
             {/* Add Module Button (Grey - Optional, usually at bottom of module) */}
             <div className="relative flex justify-center" ref={anchorRef}>
                 <WoodAddButton 
                    color="gray" 
                    className="relative -mb-3.5 z-40" // Position visually at the bottom edge
                    onClick={() => setShowModuleMenu(!showModuleMenu)} 
                />
                
                {showModuleMenu && (
                    <WoodModulePicker 
                        onSelect={(html) => {
                             if (editor) {
                                 editor.chain().insertContentAt(getPos() + node.nodeSize, html).run();
                             }
                             setShowModuleMenu(false);
                        }}
                        onClose={() => setShowModuleMenu(false)}
                        anchorElement={anchorRef.current}
                    />
                )}
             </div>

            {/* Visual Margin Indicators */}
            {selected && (
                 <>
                    {layout.marginTop > 0 && (
                        <div className="absolute top-0 left-0 right-0 h-0 border-t border-dashed border-red-300" style={{ transform: `translateY(-${layout.marginTop}px)` }}>
                             <span className="absolute -top-3 left-0 text-[8px] text-red-400 font-mono">{layout.marginTop}px</span>
                        </div>
                    )}
                    {layout.marginBottom > 0 && (
                        <div className="absolute bottom-0 left-0 right-0 h-0 border-b border-dashed border-red-300" style={{ transform: `translateY(${layout.marginBottom}px)` }}>
                            <span className="absolute -bottom-3 left-0 text-[8px] text-red-400 font-mono">{layout.marginBottom}px</span>
                        </div>
                    )}
                 </>
            )}
        </NodeViewWrapper>
    );
};
