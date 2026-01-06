import React from 'react';
import { Settings2, MousePointer } from 'lucide-react';
import { Editor } from '@tiptap/react';
import { WoodCompanyLogoProperties } from '../properties/WoodCompanyLogoProperties';
import { WoodCompanyDetailsProperties } from '../properties/WoodCompanyDetailsProperties';
import { WoodCustomerInfoProperties } from '../properties/WoodCustomerInfoProperties';
import { WoodItemsTableProperties } from '../properties/WoodItemsTableProperties';
import { WoodDocumentProperties } from '../properties/WoodDocumentProperties';
import { WoodOrderInfoProperties } from '../properties/WoodOrderInfoProperties';
import { WoodSectionProperties } from '../properties/WoodSectionProperties';
import { WoodRowProperties } from '../properties/WoodRowProperties';

interface WoodPropertiesPanelProps {
    editor: Editor | null;
    activePanel: 'none' | 'wood-doc' | 'wood-logo' | 'wood-details' | 'wood-customer-info' | 'wood-table' | 'wood-order-info' | 'wood-section' | 'wood-row';
}

export const WoodPropertiesPanel = ({ editor, activePanel }: WoodPropertiesPanelProps) => {

    if (!editor) return null;

    return (
        <div className="w-[320px] bg-card border-l border-border flex flex-col z-10 shadow-sm relative">
            <div className="p-4 border-b border-border/60 flex items-center gap-2 shrink-0">
                <Settings2 className="w-4 h-4 text-primary" />
                <h2 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Propriedades</h2>
            </div>
            
            <div className="flex-1 flex flex-col overflow-hidden relative">
                    {activePanel === 'wood-table' ? (
                    <WoodItemsTableProperties editor={editor} />
                    ) : activePanel === 'wood-logo' ? (
                        <WoodCompanyLogoProperties editor={editor} />
                    ) : activePanel === 'wood-details' ? (
                        <WoodCompanyDetailsProperties editor={editor} />
                    ) : activePanel === 'wood-customer-info' ? (
                        <WoodCustomerInfoProperties editor={editor} />
                    ) : activePanel === 'wood-doc' ? (
                        <WoodDocumentProperties editor={editor} />
                    ) : activePanel === 'wood-order-info' ? (
                        <WoodOrderInfoProperties editor={editor} />
                    ) : activePanel === 'wood-section' ? (
                        <WoodSectionProperties editor={editor} />
                    ) : activePanel === 'wood-row' ? (
                        <WoodRowProperties editor={editor} />
                    ) : (
                    <div className="h-full flex flex-col items-center justify-center text-center opacity-50 space-y-2 p-4">
                        <MousePointer className="w-8 h-8 text-muted-foreground/40" />
                        <p className="text-sm text-muted-foreground">Selecione um item (Seção, Linha ou Conteúdo) para editar.</p>
                    </div>
                    )}
            </div>
        </div>
    );
};
