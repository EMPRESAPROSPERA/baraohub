import React from 'react';
import { Editor } from '@tiptap/react';
import { ImageIcon, Upload, Move } from 'lucide-react';
import { WoodLayoutProperties } from './WoodLayoutProperties';
import { Button } from "@/core/ui/library/button";

interface Props {
    editor: Editor;
}

export const WoodCompanyLogoProperties = ({ editor }: Props) => {
  if (!editor || !editor.isActive('woodCompanyLogo')) return null;

  const attrs = editor.getAttributes('woodCompanyLogo');
  const updateAttrs = (newAttrs: any) => editor.commands.updateAttributes('woodCompanyLogo', newAttrs);

  return (
    <div className="flex flex-col h-full text-foreground bg-background p-4 space-y-6">
        <div className="flex items-center gap-2 pb-2 border-b border-border/60">
            <ImageIcon className="w-4 h-4 text-primary" />
            <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Logo da Empresa</h3>
        </div>

        <div className="bg-card rounded-lg border border-border p-4 space-y-4 shadow-sm">
            <div className="flex flex-col items-center justify-center space-y-3 border-b border-border pb-4">
                <div className="h-32 w-full bg-muted/20 border border-dashed border-border rounded flex items-center justify-center p-4 overflow-hidden relative">
                    {attrs.src ? <img src={attrs.src} className="h-full object-contain" style={{ opacity: (attrs.opacity ?? 100) / 100 }} /> : <div className="text-muted-foreground font-medium text-[10px] uppercase tracking-tighter">Preview</div>}
                </div>
                <label className="cursor-pointer w-full text-center text-xs font-medium text-primary bg-primary/10 hover:bg-primary/20 px-4 py-2 rounded transition-colors flex items-center justify-center gap-2">
                    <Upload className="w-3.5 h-3.5" /> {attrs.src ? 'Trocar Imagem' : 'Fazer Upload'}
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                            const reader = new FileReader();
                            reader.onload = (ev) => {
                                updateAttrs({ src: ev.target?.result });
                            };
                            reader.readAsDataURL(file);
                        }
                    }} />
                </label>
            </div>
            
            <div className="space-y-4">
                    <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px] text-muted-foreground font-bold tracking-tight"><span>Tamanho</span><span className="text-primary">{attrs.width || 250}px</span></div>
                    <input type="range" min="50" max="600" step="5" className="w-full accent-primary h-1.5 bg-muted rounded-lg appearance-none cursor-pointer" value={attrs.width || 250} onChange={(e) => updateAttrs({ width: parseInt(e.target.value) })} />
                </div>
                    <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px] text-muted-foreground font-bold tracking-tight"><span>Opacidade</span><span className="text-primary">{attrs.opacity ?? 100}%</span></div>
                    <input type="range" min="0" max="100" step="5" className="w-full accent-primary h-1.5 bg-muted rounded-lg appearance-none cursor-pointer" value={attrs.opacity ?? 100} onChange={(e) => updateAttrs({ opacity: parseInt(e.target.value) })} />
                </div>
                    <div className="space-y-2">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">Alinhamento</span>
                        <div className="flex bg-muted/40 p-1 rounded-md border border-border">
                            <Button variant={(!attrs.alignment || attrs.alignment === 'left') ? 'secondary' : 'ghost'} size="sm" className="flex-1 h-7 text-[10px] font-bold" onClick={() => updateAttrs({ alignment: 'left' })}>Esquerda</Button>
                            <Button variant={(attrs.alignment === 'center') ? 'secondary' : 'ghost'} size="sm" className="flex-1 h-7 text-[10px] font-bold" onClick={() => updateAttrs({ alignment: 'center' })}>Centro</Button>
                            <Button variant={(attrs.alignment === 'right') ? 'secondary' : 'ghost'} size="sm" className="flex-1 h-7 text-[10px] font-bold" onClick={() => updateAttrs({ alignment: 'right' })}>Direita</Button>
                    </div>
                </div>
            </div>
        </div>

        <WoodLayoutProperties editor={editor} nodeType="woodCompanyLogo" />
    </div>
  );
};
