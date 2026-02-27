import React from 'react';
import { Editor } from '@tiptap/react';
import { Settings } from 'lucide-react';
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Accordion } from "@/core/ui/library/accordion";
import { 
    BackgroundStyling, 
    BorderStyling, 
    FilterStyling, 
    ShadowStyling, 
    SizingStyling, 
    SpacingStyling, 
    TransformStyling 
} from './StylingSections';

interface WoodSectionPropertiesProps {
    editor: Editor;
    tab?: string;
}

export const WoodSectionProperties = ({ editor, tab = 'content' }: WoodSectionPropertiesProps) => {
    if (!editor) return null;

    const attributes = editor.getAttributes('woodSection');

    const updateAttributes = (attrs: unknown) => {
        editor.chain().focus().updateAttributes('woodSection', attrs).run();
    };

    return (
        <div className="p-4 space-y-6 bg-white shrink-0 min-h-full">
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
