import React, { useEffect, useRef, useState } from 'react';
import { Editor } from '@tiptap/react';
import { Check, HelpCircle, Layers, Redo, Search, Undo, X } from 'lucide-react';
import { DiviIcon } from '../icons/DiviIcon';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Accordion } from "@/core/ui/library/accordion";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";

// Import existing layout/styling controls
import { 
    AttributesStyling, BackgroundStyling, BorderStyling, 
    CustomCssStyling, LayoutStyling, ShadowStyling, SpacingStyling
} from '../properties/StylingSections';

import { WoodTypographyControl } from '../properties/WoodTypographyControl';
import { WoodModuleContent } from '../properties/WoodModuleContent';
import { WoodLayersContent } from '../properties/WoodLayersContent';

interface WoodPropertiesModalProps {
    editor: Editor | null;
    activePanel: 'none' | 'wood-doc' | 'wood-logo' | 'wood-details' | 'wood-customer-info' | 'wood-table' | 'wood-order-info' | 'wood-section' | 'wood-row' | 'wood-column' | 'wood-module' | 'wood-layers';
    onClose: () => void;
}

export const WoodPropertiesModal: React.FC<WoodPropertiesModalProps> = ({ editor, activePanel, onClose }) => {
    if (!editor || activePanel === 'none') return null;

    // Draggable Logic
    const [position, setPosition] = useState({ x: window.innerWidth - 420, y: 80 }); // Default top-right
    const [isDragging, setIsDragging] = useState(false);
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
    const modalRef = useRef<HTMLDivElement>(null);

    const handleMouseDown = (e: React.MouseEvent) => {
        // Only trigger drag on header
        if ((e.target as HTMLElement).closest('.wood-modal-header')) {
            setIsDragging(true);
            setDragOffset({
                x: e.clientX - position.x,
                y: e.clientY - position.y
            });
        }
    };

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (isDragging) {
                setPosition({
                    x: e.clientX - dragOffset.x,
                    y: e.clientY - dragOffset.y
                });
            }
        };

        const handleMouseUp = () => {
            setIsDragging(false);
        };

        if (isDragging) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        }

        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging, dragOffset]);


    // Determine Attributes based on panel type
    const getAttributes = () => {
        const { selection } = editor.state;
        const node = selection.$from.node();
        return node?.attrs || {};
    };

    const updateAttributes = (newAttrs: unknown) => {
        editor.chain().focus().updateAttributes(editor.state.selection.$from.node().type.name, newAttrs).run();
    };
    
    // Determine Color & Title based on activePanel
    let headerColor = 'bg-[#6c2eb9]'; // Default Purple (Divi)
    let title = 'Configurações';
    const icon = null;

    const isLayers = activePanel === 'wood-layers';

    if (isLayers) {
        headerColor = 'bg-[#4d515a]'; // Dark Grey for Layers
        title = 'Camadas';
    } else if (activePanel === 'wood-section') {
        headerColor = 'bg-[#6c2eb9]'; // Purple
        title = 'Configurações da Seção';
    } else if (activePanel === 'wood-row') {
        headerColor = 'bg-[#3fb950]'; // Green
        title = 'Configurações da Linha';
    } else if (activePanel === 'wood-module' || activePanel.startsWith('wood-')) {
        headerColor = 'bg-[#333333]'; // Grey
        title = 'Configurações do Módulo';
    } else if (activePanel === 'wood-doc') {
        headerColor = 'bg-[#2ea3f2]'; // Blue
        title = 'Configurações da Página';
    }

    const attrs = activePanel === 'wood-doc' ? (editor.state.doc.attrs || {}) : getAttributes();
    const isDoc = activePanel === 'wood-doc';

    const handleDocUpdate = (newAttrs: unknown) => {
        const newLayout = { ...(attrs.layout || {}), ...newAttrs };
        editor.chain().command(({ tr }) => {
            tr.setDocAttribute('layout', newLayout);
            return true;
        }).run();
    };


    return (
        <div 
            ref={modalRef}
            className="fixed w-[400px] h-[600px] bg-white rounded-lg shadow-2xl z-[9999] flex flex-col border border-zinc-200 overflow-hidden text-zinc-800 transition-shadow duration-200"
            style={{ 
                left: position.x, 
                top: position.y,
                transform: 'translate3d(0,0,0)', // Force GPU
                boxShadow: isDragging ? '0 25px 50px -12px rgba(0, 0, 0, 0.25)' : '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
            }}
            onMouseDown={handleMouseDown}
        >
            {/* Header - Divi Style */}
            <div className={`wood-modal-header h-12 ${headerColor} flex items-center justify-between px-4 shrink-0 cursor-move transition-colors`}>
                 <div className="flex items-center gap-2 text-white">
                     {isLayers && <DiviIcon icon={Layers} size={16} color="white" />}
                     <span className="font-semibold text-sm tracking-wide">{title}</span>
                 </div>
                 <div className="flex items-center gap-2 text-white/80">
                      <button className="hover:text-white transition-colors" title="Ajuda"><DiviIcon icon={HelpCircle} size={16} color="white" /></button>
                     <div className="w-[1px] h-4 bg-white/20 mx-1" />
                     <button onClick={onClose} className="hover:text-white transition-colors hover:bg-white/20 rounded p-1"><DiviIcon icon={X} size={16} color="white" /></button>
                 </div>
            </div>

            {/* Special LAYERS View (No Tabs) */}
            {isLayers ? (
                <div className="flex-1 overflow-hidden h-full">
                    <WoodLayersContent editor={editor} />
                </div>
            ) : (
                <>
                    {/* Sub-Header Search & Utility */}
                    <div className="h-10 bg-[#f6f7fb] border-b border-[#e6e9ee] flex items-center px-2 shrink-0">
                         <div className="relative flex-1">
                             <DiviIcon icon={Search} size={14} color="#a1a1aa" className="absolute left-2 top-1/2 -translate-y-1/2" />
                             <input 
                                className="w-full bg-transparent border-none text-xs focus:ring-0 pl-8 placeholder:text-zinc-400 text-zinc-600 h-full"
                                placeholder="Filtrar Configurações..." 
                            />
                         </div>
                    </div>

                    {/* Tabs & Content */}
                    <Tabs defaultValue="content" className="flex-1 flex flex-col min-h-0">
                        <div className="bg-white border-b border-[#DCDCDE]">
                            <TabsList className="divi-tabs-list">
                                <TabsTrigger value="content" className="divi-tab-trigger">Content</TabsTrigger>
                                <TabsTrigger value="design" className="divi-tab-trigger">Design</TabsTrigger>
                                <TabsTrigger value="advanced" className="divi-tab-trigger">Advanced</TabsTrigger>
                            </TabsList>
                        </div>

                        <div className="flex-1 overflow-hidden bg-[#fbfbfd]">
                            <ScrollArea className="h-full">
                                 <div className="p-4 space-y-2 pb-20"> {/* Padding bottom for footer */}
                                    
                                    {/* --- CONTENT TAB --- */}
                                    <TabsContent value="content" className="mt-0 space-y-4 data-[state=active]:animate-in data-[state=active]:fade-in-50 data-[state=active]:slide-in-from-bottom-2">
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
                                    <TabsContent value="design" className="mt-0 space-y-4 data-[state=active]:animate-in data-[state=active]:fade-in-50 data-[state=active]:slide-in-from-bottom-2">
                                         {/* Typography */}
                                         {(isDoc || activePanel === 'wood-module' || activePanel.startsWith('wood-') || activePanel === 'wood-column') && (
                                             <WoodTypographyControl 
                                                attributes={attrs} 
                                                updateAttributes={isDoc ? handleDocUpdate : updateAttributes} 
                                             />
                                         )}

                                         {/* Layout (Sizing/Spacing) */}
                                         {/* TODO: Create WoodSectionStyling, WoodRowStyling, WoodColumnStyling components */}
                                         {/* {(activePanel === 'wood-section' || isDoc) && <WoodSectionStyling attrs={attrs} updateAttributes={isDoc ? handleDocUpdate : updateAttributes} isDoc={isDoc} />} */}
                                         {/* {activePanel === 'wood-row' && <WoodRowStyling attrs={attrs} updateAttributes={updateAttributes} />} */}
                                         {/* {activePanel === 'wood-column' && <WoodColumnStyling attrs={attrs} updateAttributes={updateAttributes} />} */}
                                         
                                         {/* Common Design Groups */}
                                         <Accordion type="multiple" defaultValue={["spacing", "background"]} className="w-full">
                                             <SpacingStyling attributes={attrs} updateAttributes={isDoc ? handleDocUpdate : updateAttributes} />
                                             <BackgroundStyling attributes={attrs} updateAttributes={isDoc ? handleDocUpdate : updateAttributes} />
                                             <BorderStyling attributes={attrs} updateAttributes={isDoc ? handleDocUpdate : updateAttributes} />
                                             <ShadowStyling attributes={attrs} updateAttributes={isDoc ? handleDocUpdate : updateAttributes} />
                                             
                                             {activePanel === 'wood-row' && <LayoutStyling attributes={attrs} updateAttributes={updateAttributes} />}
                                         </Accordion>
                                    </TabsContent>

                                    {/* --- ADVANCED TAB --- */}
                                    <TabsContent value="advanced" className="mt-0 space-y-4 data-[state=active]:animate-in data-[state=active]:fade-in-50 data-[state=active]:slide-in-from-bottom-2">
                                         <Accordion type="multiple" defaultValue={["custom_css", "attributes"]} className="w-full">
                                             <CustomCssStyling attributes={attrs} updateAttributes={isDoc ? handleDocUpdate : updateAttributes} />
                                             <AttributesStyling attributes={attrs} updateAttributes={isDoc ? handleDocUpdate : updateAttributes} />
                                         </Accordion>
                                         
                                         {/* Placeholder View for Attributes */}
                                         <div className="p-4 bg-zinc-100 rounded border border-zinc-200 text-xs font-mono text-zinc-500 break-all">
                                             {JSON.stringify(attrs, null, 2)}
                                         </div>
                                    </TabsContent>

                                 </div>
                            </ScrollArea>
                        </div>
                    </Tabs>

                    {/* Footer Buttons */}
                    <div className="h-14 bg-white border-t border-[#e6e9ee] shrink-0 flex items-center justify-between px-4 z-10">
                         <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:bg-red-50 hover:text-red-600" onClick={onClose} title="Cancelar Alterações">
                             <DiviIcon icon={X} size={20} color="#ef4444" />
                         </Button>
                         
                         <div className="flex gap-2">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-400 hover:bg-zinc-100" title="Desfazer">
                                <DiviIcon icon={Undo} size={16} color="#a1a1aa" />
                            </Button>
                             <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-400 hover:bg-zinc-100" title="Refazer">
                                <DiviIcon icon={Redo} size={16} color="#a1a1aa" />
                            </Button>
                         </div>

                         <Button 
                            className={`h-9 w-9 rounded-full ${headerColor.replace('bg-', 'bg-')} text-white shadow-lg hover:brightness-110 flex items-center justify-center`}
                            onClick={onClose}
                            title="Salvar Alterações"
                        >
                             <DiviIcon icon={Check} size={20} color="white" /> 
                         </Button>
                    </div>
                </>
            )}
        </div>
    );
};
