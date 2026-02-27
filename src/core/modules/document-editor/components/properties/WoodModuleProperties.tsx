import React, { useState } from 'react';
import { Editor } from '@tiptap/react';
import { Accordion } from "@/core/ui/library/accordion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Image as ImageIcon, LayoutTemplate, Settings, Type } from 'lucide-react';
import { 
    BackgroundStyling, 
    BorderStyling, 
    CustomCssStyling, 
    DividerStyling, 
    FilterStyling, 
    IdClassesStyling, 
    LayoutStyling,
    PositionStyling,
    ShadowStyling,
    SizingStyling,
    SpacingStyling,
    TransformStyling,
    TypographyStyling,
    VisibilityStyling
} from './StylingSections';

interface WoodModulePropertiesProps {
    editor: Editor;
}

const getModuleIcon = (type: string) => {
    switch (type) {
        case 'woodSection': return <LayoutTemplate size={16} />;
        case 'woodText': return <Type size={16} />;
        case 'woodImage': return <ImageIcon size={16} />;
        default: return <Settings size={16} />;
    }
};

const getModuleName = (type: string) => {
    switch (type) {
        case 'woodSection': return 'Seção';
        case 'woodMultiColumnRow': return 'Linha';
        case 'woodText': return 'Texto';
        case 'woodImage': return 'Imagem';
        default: return type.replace('wood', '');
    }
};

export const WoodModuleProperties = ({ editor }: WoodModulePropertiesProps) => {
    const [activeTab, setActiveTab] = useState("content");

    if (!editor) return null;

    // Determine the currently selected module type
    const selection = editor.state.selection;
    const nodeType = selection.toJSON().type === 'node' ? editor.state.doc.nodeAt(selection.from)?.type.name : null;

    // If no specific node selected, return null (should be handled by parent)
    if (!nodeType || !nodeType.startsWith('wood')) return null;

    const attributes = editor.getAttributes(nodeType);

    const updateAttributes = (attrs: unknown) => {
        editor.chain().focus().updateAttributes(nodeType, attrs).run();
    };

    return (
        <div className="flex flex-col h-full bg-white border-l border-zinc-200 shadow-xl w-[350px]">
            {/* Header */}
            <div className="flex items-center gap-2 p-3 bg-[#6c2eb9] text-white shrink-0">
                <div className="p-1.5 bg-white/10 rounded">
                    {getModuleIcon(nodeType)}
                </div>
                <div className="flex-1">
                    <h3 className="text-sm font-bold leading-none">{getModuleName(nodeType)}</h3>
                    <p className="text-[10px] opacity-80 mt-0.5">Configurações do Módulo</p>
                </div>
                {/* Close button could go here */}
            </div>

            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
                <div className="px-2 pt-2 bg-zinc-50 border-b border-zinc-200 shrink-0">
                    <TabsList className="w-full grid grid-cols-3 h-9 bg-zinc-200/50 p-1">
                        <TabsTrigger value="content" className="text-[11px] font-bold uppercase data-[state=active]:bg-white data-[state=active]:shadow-sm">Conteúdo</TabsTrigger>
                        <TabsTrigger value="design" className="text-[11px] font-bold uppercase data-[state=active]:bg-white data-[state=active]:shadow-sm">Design</TabsTrigger>
                        <TabsTrigger value="advanced" className="text-[11px] font-bold uppercase data-[state=active]:bg-white data-[state=active]:shadow-sm">Avançado</TabsTrigger>
                    </TabsList>
                </div>

                <div className="flex-1 overflow-y-auto">
                    <TabsContent value="content" className="m-0 p-0 h-full">
                         <div className="p-2 space-y-2">
                             {/* Specific Content Inputs usually go first (Text, Image URL etc) */}
                             {/* Then Link, Then Background, Then Admin Label */}
                             
                             <Accordion type="multiple" className="w-full" defaultValue={["link", "background"]}>
                                 <BackgroundStyling attributes={attributes} updateAttributes={updateAttributes} />
                             </Accordion>

                             <div className="mt-4 p-4 bg-zinc-50 border border-dashed border-zinc-200 rounded text-center mx-2">
                                <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Conteúdo Principal</p>
                                <p className="text-[10px] text-zinc-300 mt-1">Edite o texto diretamente na tela.</p>
                             </div>
                         </div>
                    </TabsContent>
                    
                    <TabsContent value="design" className="m-0 p-0">
                        <Accordion type="multiple" className="w-full space-y-[1px] bg-zinc-100" defaultValue={["sizing", "spacing"]}>
                            {nodeType === 'woodMultiColumnRow' && (
                                <LayoutStyling attributes={attributes} updateAttributes={updateAttributes} />
                            )}
                            <TypographyStyling attributes={attributes} updateAttributes={updateAttributes} />
                            <SizingStyling attributes={attributes} updateAttributes={updateAttributes} />
                            <SpacingStyling attributes={attributes} updateAttributes={updateAttributes} />
                            
                            {/* Dividers typically for Sections/Rows */}
                            {(nodeType === 'woodSection' || nodeType === 'woodMultiColumnRow') && (
                                <DividerStyling attributes={attributes} updateAttributes={updateAttributes} />
                            )}
                            
                            <BorderStyling attributes={attributes} updateAttributes={updateAttributes} />
                            <ShadowStyling attributes={attributes} updateAttributes={updateAttributes} />
                            <FilterStyling attributes={attributes} updateAttributes={updateAttributes} />
                            <TransformStyling attributes={attributes} updateAttributes={updateAttributes} />
                        </Accordion>
                    </TabsContent>

                    <TabsContent value="advanced" className="m-0 p-0">
                        <Accordion type="multiple" className="w-full space-y-[1px] bg-zinc-100" defaultValue={["id_classes", "custom_css"]}>
                            <IdClassesStyling attributes={attributes} updateAttributes={updateAttributes} />
                            <CustomCssStyling attributes={attributes} updateAttributes={updateAttributes} />
                            <VisibilityStyling attributes={attributes} updateAttributes={updateAttributes} />
                            <PositionStyling attributes={attributes} updateAttributes={updateAttributes} />
                        </Accordion>
                    </TabsContent>
                </div>
            </Tabs>
        </div>
    );
};
