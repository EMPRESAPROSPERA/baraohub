import React from 'react';
import { Editor } from '@tiptap/react';
import { 
    Type, Bold, Italic, Underline,
    AlignLeft, AlignCenter, AlignRight, Square
} from 'lucide-react';
import { WoodLayoutProperties } from './WoodLayoutProperties';
import { Button } from "@/core/ui/library/button";
import { Separator } from "@/core/ui/library/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/ui/library/select";

interface Props {
    editor: Editor;
}

const TextStyleControl = ({ label, value, onChange }: any) => {
    const style = value || {};
    const update = (key: string, val: any) => onChange({ ...style, [key]: val });
    const toggle = (key: string, onVal: string, offVal: string) => update(key, style[key] === onVal ? offVal : onVal);

    return (
        <div className="space-y-2 pt-1">
            {label && <label className="text-[10px] uppercase font-bold text-muted-foreground block mb-1 tracking-tight">{label}</label>}
            <div className="flex gap-2">
                 <Select value={style.fontFamily === 'sans' ? 'sans' : 'serif'} onValueChange={(val) => update('fontFamily', val)}>
                    <SelectTrigger className="h-7 text-xs flex-1 bg-background border-border shadow-sm px-2 font-medium">
                        <SelectValue placeholder="Fonte" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="serif">Serif (Clássico)</SelectItem>
                        <SelectItem value="sans">Sans (Moderno)</SelectItem>
                    </SelectContent>
                </Select>
                 <div className="flex items-center gap-1 border border-border rounded-md bg-background px-2 w-20 shadow-sm relative">
                    <span className="text-[9px] font-bold text-muted-foreground absolute left-2">T</span>
                    <input className="w-full text-xs outline-none bg-transparent text-right pl-3 text-foreground" type="number" min="8" max="72" value={parseInt(style.fontSize) || 14} onChange={(e) => update('fontSize', `${e.target.value}px`)} />
                    <span className="text-[9px] font-bold text-muted-foreground">px</span>
                </div>
            </div>
             <div className="flex justify-between items-center bg-muted/30 border border-border rounded-md p-1 shadow-sm">
                <div className="flex gap-0.5">
                    <Button variant={style.fontWeight === 'bold' ? 'secondary' : 'ghost'} size="icon" className="h-6 w-6" onClick={() => toggle('fontWeight', 'bold', 'normal')}><Bold className="w-3.5 h-3.5" /></Button>
                    <Button variant={style.fontStyle === 'italic' ? 'secondary' : 'ghost'} size="icon" className="h-6 w-6" onClick={() => toggle('fontStyle', 'italic', 'normal')}><Italic className="w-3.5 h-3.5" /></Button>
                    <Button variant={style.textDecoration === 'underline' ? 'secondary' : 'ghost'} size="icon" className="h-6 w-6" onClick={() => toggle('textDecoration', 'underline', 'none')}><Underline className="w-3.5 h-3.5" /></Button>
                </div>
                <div className="flex gap-0.5">
                    <Button variant={style.textAlign === 'left' ? 'secondary' : 'ghost'} size="icon" className="h-6 w-6" onClick={() => update('textAlign', 'left')}><AlignLeft className="w-3.5 h-3.5" /></Button>
                    <Button variant={style.textAlign === 'center' ? 'secondary' : 'ghost'} size="icon" className="h-6 w-6" onClick={() => update('textAlign', 'center')}><AlignCenter className="w-3.5 h-3.5" /></Button>
                    <Button variant={style.textAlign === 'right' ? 'secondary' : 'ghost'} size="icon" className="h-6 w-6" onClick={() => update('textAlign', 'right')}><AlignRight className="w-3.5 h-3.5" /></Button>
                </div>
                 <div className="relative w-5 h-5 overflow-hidden rounded-full border border-border">
                     <input type="color" className="absolute -top-2 -left-2 w-10 h-10 cursor-pointer" value={style.color || '#000000'} onChange={(e) => update('color', e.target.value)} />
                 </div>
            </div>
        </div>
    );
};

export const WoodCompanyDetailsProperties = ({ editor }: Props) => {
  if (!editor || !editor.isActive('woodCompanyDetails')) return null;

  const attrs = editor.getAttributes('woodCompanyDetails');
  const updateTitleStyle = (style: any) => editor.commands.updateAttributes('woodCompanyDetails', { titleStyle: style });
  const updateSubtitleStyle = (style: any) => editor.commands.updateAttributes('woodCompanyDetails', { subtitleStyle: style });

  return (
    <div className="flex flex-col h-full text-foreground bg-background p-4 space-y-6">
       <div className="flex items-center gap-2 pb-2 border-b border-border/60">
            <Type className="w-4 h-4 text-primary" />
            <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Detalhes da Empresa</h3>
        </div>

       <div className="space-y-4 animate-in fade-in slide-in-from-left-2 duration-300">
            <div className="space-y-3">
                <div className="space-y-2">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1 tracking-tight"><Square className="w-3 h-3 text-primary"/> Título da Empresa</span>
                    <input className="w-full bg-muted/40 border border-border rounded px-2 py-1.5 text-sm font-bold focus:bg-background outline-none" value={attrs.title || ''} onChange={(e) => editor.commands.updateAttributes('woodCompanyDetails', { title: e.target.value })} />
                    <TextStyleControl label="Estilo do Título" value={attrs.titleStyle} onChange={updateTitleStyle} />
                </div>
                 <Separator className="my-2 opacity-50" />
                <div className="space-y-2">
                     <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1 tracking-tight">Subtítulo / Infos</span>
                    <textarea className="w-full bg-muted/40 border border-border rounded px-2 py-1.5 text-xs focus:bg-background outline-none min-h-[60px] resize-none" value={attrs.subtitle || ''} onChange={(e) => editor.commands.updateAttributes('woodCompanyDetails', { subtitle: e.target.value })} />
                    <TextStyleControl label="Estilo do Subtítulo" value={attrs.subtitleStyle} onChange={updateSubtitleStyle} />
                </div>
            </div>
       </div>

       <WoodLayoutProperties editor={editor} nodeType="woodCompanyDetails" />
    </div>
  );
};
