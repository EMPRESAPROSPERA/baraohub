import React from 'react';
import { Editor } from '@tiptap/react';
import { X, HelpCircle, Layers, Search, Undo, Redo, Check } from 'lucide-react';
import { DiviIcon } from '../icons/DiviIcon';
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/core/ui/library/tabs";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Accordion } from "@/core/ui/library/accordion";
import { Button } from "@/core/ui/library/button";

import { WoodModuleContent } from '../properties/WoodModuleContent';
import { WoodTypographyControl } from '../properties/WoodTypographyControl';
import { WoodLayersContent } from '../properties/WoodLayersContent';

// Import Styling Controls
import { 
    BackgroundStyling, SpacingStyling, BorderStyling, 
    ShadowStyling, LayoutStyling, CustomCssStyling, AttributesStyling
} from '../properties/StylingSections';

interface WoodPropertiesPanelProps {
    editor: Editor | null;
    activePanel: 'none' | 'wood-doc' | 'wood-logo' | 'wood-details' | 'wood-customer-info' | 'wood-table' | 'wood-order-info' | 'wood-section' | 'wood-row' | 'wood-column' | 'wood-module' | 'wood-layers';
    onClose: () => void;
}

export const WoodPropertiesPanel: React.FC<WoodPropertiesPanelProps> = ({ editor, activePanel, onClose }) => {
    if (!editor || activePanel === 'none') return null;

    // --- Data Handling ---
    const getAttributes = () => {
        const { selection } = editor.state;
        const node = selection.$from.node();
        return node?.attrs || {};
    };

    const updateAttributes = (newAttrs: any) => {
        editor.chain().focus().updateAttributes(editor.state.selection.$from.node().type.name, newAttrs).run();
    };

    const isDoc = activePanel === 'wood-doc';
    const attrs = isDoc ? (editor.state.doc.attrs || {}) : getAttributes();

    const handleDocUpdate = (key: string, val: any) => {
        const newLayout = { ...(attrs.layout || {}), [key]: val };
        editor.chain().command(({ tr }) => {
            tr.setDocAttribute('layout', newLayout);
            return true;
        }).run();
    };

    // Wrapper to convert (attrs) => void signature to (key, val) => void
    const docUpdateWrapper = (newAttrs: any) => {
        Object.entries(newAttrs).forEach(([key, val]) => {
            handleDocUpdate(key, val);
        });
    };

    // --- UI Logic ---
    let title = 'Configurações';
    const isLayers = activePanel === 'wood-layers';

    if (isLayers) title = 'Camadas';
    else if (activePanel === 'wood-section') title = 'Seção';
    else if (activePanel === 'wood-row') title = 'Linha';
    else if (activePanel === 'wood-column') title = 'Coluna';
    else if (activePanel === 'wood-doc') title = 'Página';
    else title = 'Módulo';

    if (isLayers) {
        return (
            <div className="divi-prop-panel border-l border-[#e1e5eb] bg-white h-full flex flex-col">
                <div className="divi-prop-header h-12 flex items-center justify-between px-4 border-b border-[#e1e5eb]">
                    <span className="font-semibold text-sm text-zinc-700">{title}</span>
                    <button onClick={onClose}><X size={16} className="text-zinc-400 hover:text-red-500" /></button>
                </div>
                <div className="flex-1 overflow-hidden">
                    <WoodLayersContent editor={editor} />
                </div>
            </div>
        )
    }

    return (
        <div className="divi-prop-panel border-l border-[#e1e5eb] bg-white h-full flex flex-col shadow-xl z-50 transition-all duration-300">
            {/* Header */}
            <div className="divi-prop-header flex items-center justify-between h-12 px-4 shadow-sm z-10 bg-white">
                <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-zinc-800">{title}</span>
                    <span className="text-[10px] text-zinc-400 bg-zinc-100 px-1.5 py-0.5 rounded">Configurações</span>
                </div>
                <div className="flex items-center gap-3">
                     <button className="text-zinc-400 hover:text-blue-500 transition-colors">
                        <HelpCircle size={15} />
                     </button>
                     <div className="w-[1px] h-3 bg-zinc-200"></div>
                     <button onClick={onClose} className="text-zinc-400 hover:text-red-500 transition-colors">
                        <X size={18} />
                     </button>
                </div>
            </div>

            {/* Content using Tabs */}
            <Tabs defaultValue="content" className="flex-1 flex flex-col min-h-0 bg-[#f8f9fa]">
                <div className="bg-white border-b border-[#e1e5eb]">
                    <TabsList className="divi-tab-list w-full p-0 h-auto bg-transparent gap-0">
                        <TabsTrigger value="content" className="divi-tab-trigger flex-1 rounded-none border-b-2 border-transparent data-[state=active]:border-[#6c2eb9] data-[state=active]:text-[#6c2eb9] data-[state=active]:shadow-none py-3">Content</TabsTrigger>
                        <TabsTrigger value="design" className="divi-tab-trigger flex-1 rounded-none border-b-2 border-transparent data-[state=active]:border-[#6c2eb9] data-[state=active]:text-[#6c2eb9] data-[state=active]:shadow-none py-3">Design</TabsTrigger>
                        <TabsTrigger value="advanced" className="divi-tab-trigger flex-1 rounded-none border-b-2 border-transparent data-[state=active]:border-[#6c2eb9] data-[state=active]:text-[#6c2eb9] data-[state=active]:shadow-none py-3">Advanced</TabsTrigger>
                    </TabsList>
                </div>

                <div className="flex-1 overflow-hidden relative">
                    <ScrollArea className="h-full divi-scrollbars">
                        <div className="p-0 pb-20"> 
                            {/* --- CONTENT TAB --- */}
                            <TabsContent value="content" className="m-0 focus-visible:outline-none animate-in fade-in-50 duration-200">
                                <WoodModuleContent 
                                    activePanel={activePanel} 
                                    attrs={attrs} 
                                    updateAttributes={updateAttributes} 
                                    editor={editor}
                                    isDoc={isDoc}
                                    handleDocUpdate={handleDocUpdate}
                                />
                            </TabsContent>

                            {/* --- DESIGN TAB --- */}
                            <TabsContent value="design" className="m-0 focus-visible:outline-none animate-in fade-in-50 duration-200">
                                <div className="space-y-1">
                                    {(isDoc || activePanel === 'wood-module' || activePanel.startsWith('wood-') || activePanel === 'wood-column') && (
                                        <WoodTypographyControl 
                                            attributes={attrs} 
                                            updateAttributes={isDoc ? docUpdateWrapper : updateAttributes} 
                                        />
                                    )}
                                    <Accordion type="multiple" defaultValue={["spacing", "background"]} className="w-full space-y-px">
                                        <SpacingStyling attributes={attrs} updateAttributes={isDoc ? docUpdateWrapper : updateAttributes} />
                                        <BackgroundStyling attributes={attrs} updateAttributes={isDoc ? docUpdateWrapper : updateAttributes} />
                                        <BorderStyling attributes={attrs} updateAttributes={isDoc ? docUpdateWrapper : updateAttributes} />
                                        <ShadowStyling attributes={attrs} updateAttributes={isDoc ? docUpdateWrapper : updateAttributes} />
                                        
                                        {activePanel === 'wood-row' && <LayoutStyling attributes={attrs} updateAttributes={updateAttributes} />}
                                    </Accordion>
                                </div>
                            </TabsContent>

                            {/* --- ADVANCED TAB --- */}
                            <TabsContent value="advanced" className="m-0 focus-visible:outline-none animate-in fade-in-50 duration-200">
                                 <Accordion type="multiple" defaultValue={["custom_css", "attributes"]} className="w-full space-y-px">
                                     <CustomCssStyling attributes={attrs} updateAttributes={isDoc ? docUpdateWrapper : updateAttributes} />
                                     <AttributesStyling attributes={attrs} updateAttributes={isDoc ? docUpdateWrapper : updateAttributes} />
                                 </Accordion>
                            </TabsContent>
                        </div>
                    </ScrollArea>
                </div>

                {/* Footer Actions */}
                <div className="h-14 bg-white border-t border-[#e1e5eb] shrink-0 flex items-center justify-between px-4">
                     <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-400" onClick={onClose}>
                        <X size={18} />
                     </Button>
                     <div className="flex gap-2">
                         <Button className="bg-[#3fb950] hover:bg-[#36a545] text-white rounded-full w-8 h-8 p-0 flex items-center justify-center shadow-lg hover:scale-105 transition-transform" onClick={onClose}>
                             <Check size={18} />
                         </Button>
                     </div>
                </div>
            </Tabs>
        </div>
    );
};
