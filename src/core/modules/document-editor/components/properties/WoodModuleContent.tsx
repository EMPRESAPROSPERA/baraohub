import React from 'react';
import { Editor } from '@tiptap/react';

interface WoodModuleContentProps {
    activePanel: string;
    attrs: any;
    updateAttributes: (key: string, value: any) => void;
    editor: Editor | null;
    isDoc?: boolean;
    handleDocUpdate?: (key: string, value: any) => void;
}

export const WoodModuleContent: React.FC<WoodModuleContentProps> = ({ 
    activePanel, 
    attrs, 
    updateAttributes,
    editor,
    isDoc,
    handleDocUpdate 
}) => {
    // Placeholder for Content Tab
    // This will be populated with module-specific content controls
    return (
        <div className="space-y-4">
            <div className="text-sm text-zinc-500 p-4 bg-zinc-50 rounded border border-zinc-200">
                Conteúdo específico do módulo será exibido aqui.
            </div>
        </div>
    );
};
