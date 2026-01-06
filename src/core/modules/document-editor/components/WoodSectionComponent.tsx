import React from 'react';
import { NodeViewContent, NodeViewWrapper, NodeViewProps } from '@tiptap/react';
import { WoodActionToolbar, WoodAddButton } from './WoodActionToolbar';

export const WoodSectionComponent = (props: NodeViewProps) => {
    const { node, updateAttributes, deleteNode, editor, getPos } = props;
    const selected = props.selected;
    const [showSettings, setShowSettings] = React.useState(false);

    const { 
        paddingTop, paddingBottom, paddingLeft, paddingRight,
        marginTop, marginBottom, marginLeft, marginRight,
        backgroundColor 
    } = node.attrs;

    return (
        <NodeViewWrapper 
            className={`relative group transition-all border-2 border-transparent rounded-sm ${selected ? 'border-[#2ea3f2] z-30 ring-1 ring-[#2ea3f2]/20' : 'hover:border-[#2ea3f2]/30 z-10'}`}
            style={{
                marginTop: `${marginTop}px`,
                marginBottom: `${marginBottom}px`,
                marginLeft: `${marginLeft}px`,
                marginRight: `${marginRight}px`,
            }}
        >
            {/* Divi-style Toolbar (Blue) - Left Aligned */}
            <div className={`transition-opacity duration-200 ${selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                <WoodActionToolbar 
                    type="section" 
                    label="Seção"
                    onSettings={() => setShowSettings(!showSettings)}
                    onDuplicate={() => {
                        const json = node.toJSON();
                        editor.chain().insertContentAt(getPos() + node.nodeSize, json).run();
                    }}
                    onDelete={deleteNode}
                />
            </div>
            <div 
                className="relative"
                style={{
                    paddingTop: `${paddingTop}px`,
                    paddingBottom: `${paddingBottom}px`,
                    paddingLeft: `${paddingLeft}px`,
                    paddingRight: `${paddingRight}px`,
                    backgroundColor: backgroundColor === 'transparent' ? 'rgba(255,255,255,0.5)' : backgroundColor
                }}
            >
                 <NodeViewContent className="contents" />
            </div>

            {/* Settings Components (Portal or Absolute) */}
            {showSettings && (
                 <div className="absolute top-10 left-0 z-[100] bg-white shadow-xl border border-zinc-200 rounded-lg p-4 w-72 animate-in fade-in zoom-in-95 duration-200 cursor-default text-xs" onClick={e => e.stopPropagation()}>
                    <h3 className="font-bold text-zinc-700 mb-3 border-b pb-2">Configurações da Seção</h3>
                    <div className="space-y-3">
                        <div>
                            <label className="block text-zinc-500 mb-1">Cor de Fundo</label>
                            <div className="flex gap-2">
                                {['transparent', '#f8fafc', '#f1f5f9', '#e2e8f0', '#bfdbfe', '#bbf7d0'].map(c => (
                                    <button 
                                        key={c}
                                        onClick={() => updateAttributes({ backgroundColor: c })}
                                        className={`w-6 h-6 rounded-full border border-zinc-300 ${backgroundColor === c ? 'ring-2 ring-blue-500' : ''}`}
                                        style={{ background: c === 'transparent' ? 'white' : c }}
                                        title={c}
                                    />
                                ))}
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-zinc-500 mb-1">Padding Top</label>
                                <input 
                                    type="number" 
                                    value={paddingTop}
                                    onChange={(e) => updateAttributes({ paddingTop: parseInt(e.target.value) || 0 })}
                                    className="w-full border rounded p-1"
                                />
                            </div>
                            <div>
                                <label className="block text-zinc-500 mb-1">Padding Bottom</label>
                                <input 
                                    type="number" 
                                    value={paddingBottom}
                                    onChange={(e) => updateAttributes({ paddingBottom: parseInt(e.target.value) || 0 })}
                                    className="w-full border rounded p-1"
                                />
                            </div>
                        </div>
                    </div>
                    <button onClick={() => setShowSettings(false)} className="mt-4 w-full bg-blue-500 text-white py-1 rounded hover:bg-blue-600">Concluir</button>
                 </div>
            )}

            {/* Add Section Button (Blue) */}
            <WoodAddButton 
                color="blue" 
                onClick={() => {
                     // ... same create logic ...
                     editor.chain().focus().insertContentAt(getPos() + node.nodeSize, `
                        <wood-section>
                            <wood-multi-column-row>
                                <wood-column><wood-text><p>Novo Texto...</p></wood-text></wood-column>
                            </wood-multi-column-row>
                        </wood-section>
                    `).run();
                }} 
            />
        </NodeViewWrapper>
    );
};
