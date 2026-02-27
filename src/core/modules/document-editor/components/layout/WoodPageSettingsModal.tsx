import React, { useEffect, useRef, useState } from 'react';
import { Editor } from '@tiptap/react';
import { Check, Code, FileText, HelpCircle, Image as ImageIcon, Layout, Redo, Undo, X } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { ColorControl, RangeControl } from '../properties/StyleControls';

// Reuse styling components
import { BackgroundStyling, CustomCssStyling, SpacingStyling } from '../properties/StylingSections';

interface WoodPageSettingsModalProps {
    editor: Editor;
    onClose: () => void;
}

export const WoodPageSettingsModal = ({ editor, onClose }: WoodPageSettingsModalProps) => {
    // Draggable Logic (Duplicated from PropertiesModal for independence)
    const [position, setPosition] = useState({ x: window.innerWidth / 2 - 250, y: 100 });
    const [isDragging, setIsDragging] = useState(false);
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
    const modalRef = useRef<HTMLDivElement>(null);

    const handleMouseDown = (e: React.MouseEvent) => {
        if ((e.target as HTMLElement).closest('.wood-modal-header')) {
            setIsDragging(true);
            setDragOffset({ x: e.clientX - position.x, y: e.clientY - position.y });
        }
    };

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (isDragging) setPosition({ x: e.clientX - dragOffset.x, y: e.clientY - dragOffset.y });
        };
        const handleMouseUp = () => setIsDragging(false);
        if (isDragging) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        }
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging, dragOffset]);

    // Data Binding
    // Page settings are stored in doc.attrs.layout usually, or doc.attrs.settings
    // Let's use `doc.attrs.layout` as the primary store for page-level CSS
    const attrs = editor.state.doc.attrs.layout || {};

    const updateDoc = (key: string, val: unknown) => {
        const newLayout = { ...(attrs || {}), [key]: val };
        editor.chain().command(({ tr }) => {
            tr.setDocAttribute('layout', newLayout);
            return true;
        }).run();
    };

    const updateAttributes = (newAttrs: unknown) => {
         // Merge into layout
         const merged = { ...attrs, ...newAttrs };
         editor.chain().command(({ tr }) => {
            tr.setDocAttribute('layout', merged);
            return true;
        }).run();
    };
    
    return (
        <div 
            ref={modalRef}
            className="fixed w-[500px] h-[650px] bg-white rounded-lg shadow-2xl z-[9999] flex flex-col border border-zinc-200 overflow-hidden text-zinc-800 animate-in zoom-in-95 duration-200"
            style={{ left: position.x, top: position.y }}
            onMouseDown={handleMouseDown}
        >
             {/* Header */}
             <div className={`wood-modal-header h-12 bg-[#2ea3f2] flex items-center justify-between px-4 shrink-0 cursor-move`}>
                  <div className="flex items-center gap-2 text-white">
                      <Layout size={18} />
                      <span className="font-semibold text-sm tracking-wide">Configurações da Página</span>
                  </div>
                  <div className="flex items-center gap-2 text-white/80">
                      <button className="hover:text-white transition-colors" title="Ajuda"><HelpCircle size={16}/></button>
                      <button onClick={onClose} className="hover:text-white transition-colors hover:bg-white/20 rounded p-1"><X size={18}/></button>
                  </div>
             </div>

             {/* Tabs */}
             <Tabs defaultValue="content" className="flex-1 flex flex-col min-h-0">
                 <div className="px-4 pt-4 bg-white">
                    <TabsList className="w-full grid grid-cols-3 bg-[#e8eaf1] p-1 rounded-md h-9">
                        <TabsTrigger value="content" className="text-xs font-semibold data-[state=active]:bg-white data-[state=active]:text-[#2ea3f2]">Conteúdo</TabsTrigger>
                        <TabsTrigger value="design" className="text-xs font-semibold data-[state=active]:bg-white data-[state=active]:text-[#2ea3f2]">Design</TabsTrigger>
                        <TabsTrigger value="advanced" className="text-xs font-semibold data-[state=active]:bg-white data-[state=active]:text-[#2ea3f2]">Avançado</TabsTrigger>
                    </TabsList>
                 </div>

                 <div className="flex-1 overflow-hidden bg-[#fbfbfd]">
                    <ScrollArea className="h-full">
                        <div className="p-4 space-y-4 pb-20">
                            
                            <TabsContent value="content" className="mt-0 space-y-4">
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <Label className="text-xs font-semibold text-zinc-500 uppercase">Título do Documento</Label>
                                        <Input 
                                            value={attrs.title || ''} 
                                            onChange={(e) => updateDoc('title', e.target.value)} 
                                            className="bg-white"
                                            placeholder="Ex: Orçamento #123"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label className="text-xs font-semibold text-zinc-500 uppercase">Status</Label>
                                         {/* Mock Status Selector */}
                                         <select className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm">
                                             <option>Rascunho</option>
                                             <option>Publicado</option>
                                         </select>
                                    </div>
                                    
                                    <BackgroundStyling attributes={attrs} updateAttributes={updateAttributes} />
                                </div>
                            </TabsContent>

                            <TabsContent value="design" className="mt-0 space-y-4">
                                 <SpacingStyling attributes={attrs} updateAttributes={updateAttributes} />
                                 {/* Global Typography could go here */}
                                 <div className="p-4 bg-zinc-100 rounded text-xs text-zinc-500 text-center">
                                     Defina aqui os estilos globais do documento.
                                 </div>
                            </TabsContent>

                            <TabsContent value="advanced" className="mt-0 space-y-4">
                                <CustomCssStyling attributes={attrs} updateAttributes={updateAttributes} />
                            </TabsContent>

                        </div>
                    </ScrollArea>
                 </div>
             </Tabs>

             {/* Footer */}
             <div className="h-14 bg-white border-t border-[#e6e9ee] shrink-0 flex items-center justify-between px-4 z-10">
                  <Button variant="ghost" size="icon" onClick={onClose}><X size={20} className="text-red-500"/></Button>
                  <Button size="icon" className="bg-[#2ea3f2] rounded-full hover:bg-[#1d92e0]" onClick={onClose}><Check size={20} strokeWidth={3} className="text-white"/></Button>
             </div>
        </div>
    );
};
