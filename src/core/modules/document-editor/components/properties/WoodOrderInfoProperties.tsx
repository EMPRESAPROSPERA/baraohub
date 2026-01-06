import React from 'react';
import { Editor } from '@tiptap/react';
import { FileText } from 'lucide-react';
import { WoodLayoutProperties } from './WoodLayoutProperties';

interface Props {
    editor: Editor;
}

export const WoodOrderInfoProperties = ({ editor }: Props) => {
  if (!editor || !editor.isActive('woodOrderInfo')) return null;

  const attrs = editor.getAttributes('woodOrderInfo');

  return (
    <div className="flex flex-col h-full text-foreground bg-background p-4 space-y-6">
       <div className="flex items-center gap-2 pb-2 border-b border-border/60">
            <FileText className="w-4 h-4 text-primary" />
            <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Informações do Pedido</h3>
        </div>

       <div className="space-y-4 animate-in fade-in slide-in-from-left-2 duration-300">
            <div className="space-y-2">
                <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1 tracking-tight">Número do Pedido</span>
                <input 
                    className="w-full bg-muted/40 border border-border rounded px-2 py-1.5 text-sm font-bold focus:bg-background outline-none" 
                    value={attrs.orderNumber || ''} 
                    onChange={(e) => editor.commands.updateAttributes('woodOrderInfo', { orderNumber: e.target.value })} 
                />
            </div>
            <div className="space-y-2">
                <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1 tracking-tight">Data de Emissão</span>
                 <input 
                    className="w-full bg-muted/40 border border-border rounded px-2 py-1.5 text-sm font-bold focus:bg-background outline-none" 
                    value={attrs.orderDate || ''} 
                    onChange={(e) => editor.commands.updateAttributes('woodOrderInfo', { orderDate: e.target.value })} 
                />
            </div>
       </div>

       <WoodLayoutProperties editor={editor} nodeType="woodOrderInfo" />
    </div>
  );
};
