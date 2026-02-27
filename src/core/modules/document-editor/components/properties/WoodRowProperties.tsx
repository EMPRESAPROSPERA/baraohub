import React from 'react';
import { Editor } from '@tiptap/react';
import { Layout, Sliders } from 'lucide-react';
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/core/ui/library/accordion";
import { RangeControl, SelectControl } from './StyleControls';
import { 
    BackgroundStyling, 
    BorderStyling, 
    FilterStyling, 
    ShadowStyling, 
    SizingStyling, 
    SpacingStyling, 
    TransformStyling 
} from './StylingSections';

interface WoodRowPropertiesProps {
    editor: Editor;
    tab?: string;
}

export const WoodRowProperties = ({ editor, tab = 'content' }: WoodRowPropertiesProps) => {
    if (!editor) return null;

    const attributes = editor.getAttributes('woodMultiColumnRow');

    const updateAttributes = (attrs: unknown) => {
        editor.chain().focus().updateAttributes('woodMultiColumnRow', attrs).run();
    };

    const columnOptions = [
        { label: '1 Coluna', value: "['100%']" },
        { label: '2 Colunas (50/50)', value: "['50%', '50%']" },
        { label: '2 Colunas (70/30)', value: "['70%', '30%']" },
        { label: '3 Colunas (33/33/33)', value: "['33.33%', '33.33%', '33.33%']" },
        { label: '4 Colunas (25/25/25/25)', value: "['25%', '25%', '25%', '25%']" },
    ];

    return (
        <div className="p-4 space-y-6 bg-white shrink-0 min-h-full">
            {tab === 'content' && (
                <div className="space-y-4">
                    <SelectControl 
                        label="Estrutura de Colunas" 
                        value={attributes.columns} 
                        options={columnOptions} 
                        onChange={(val) => updateAttributes({ columns: val })} 
                    />
                    
                    <div className="flex items-center gap-2">
                            <RangeControl 
                            label="Espaço entre Colunas" 
                            value={attributes.gutterWidth} 
                            min={0} max={100} 
                            onChange={(val) => updateAttributes({ gutterWidth: val })} 
                            />
                    </div>
                </div>
            )}

            <Accordion type="multiple" className="w-full" defaultValue={["background"]}>
                {tab === 'content' && (
                    <BackgroundStyling attributes={attributes} updateAttributes={updateAttributes} />
                )}
                
                {tab === 'design' && (
                    <>
                        <SizingStyling attributes={attributes} updateAttributes={updateAttributes} />
                        <SpacingStyling attributes={attributes} updateAttributes={updateAttributes} />
                        <BorderStyling attributes={attributes} updateAttributes={updateAttributes} />
                        <ShadowStyling attributes={attributes} updateAttributes={updateAttributes} />
                    </>
                )}

                {tab === 'advanced' && (
                    <>
                        <FilterStyling attributes={attributes} updateAttributes={updateAttributes} />
                        <TransformStyling attributes={attributes} updateAttributes={updateAttributes} />
                    </>
                )}
            </Accordion>
        </div>
    );
};
