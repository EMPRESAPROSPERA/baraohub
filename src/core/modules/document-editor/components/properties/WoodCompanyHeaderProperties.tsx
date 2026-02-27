import React, { useEffect, useState } from 'react';
import { Editor } from '@tiptap/react';
import { Button } from "@/core/ui/library/button";
import { Separator } from "@/core/ui/library/separator";
import { 
    AlignCenter, AlignLeft, AlignRight, Bold, GripVertical,
    ImageIcon, Italic, Move, Palette,
    Settings, Square, Type, Underline, Upload
} from 'lucide-react';
import { WoodLayoutProperties } from './WoodLayoutProperties';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/ui/library/select";
import {
  DndContext, 
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface Props {
    editor: Editor;
}

const TextStyleControl = ({ label, value, onChange }: unknown) => {
    const style = value || {};
    const update = (key: string, val: unknown) => onChange({ ...style, [key]: val });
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

const SortableTabButton = ({ id, icon: Icon, isActive, onClick, title }: unknown) => {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
    const style = { transform: CSS.Translate.toString(transform), transition, zIndex: isDragging ? 50 : 1 };
    return (
        <div ref={setNodeRef} style={style} className="relative group">
            <Button variant={isActive ? 'secondary' : 'ghost'} size="icon" className={`w-9 h-9 ${isActive ? 'bg-background shadow-sm text-primary ring-1 ring-border' : 'text-muted-foreground'}`} onClick={onClick} title={title}>
                <Icon className="w-5 h-5" />
            </Button>
            <div {...attributes} {...listeners} className="absolute -right-1 -top-1 opacity-0 group-hover:opacity-100 cursor-grab active:cursor-grabbing bg-primary text-primary-foreground rounded-full p-0.5 shadow-sm transition-opacity">
                <GripVertical className="w-2.5 h-2.5" />
            </div>
        </div>
    );
};

export const WoodCompanyHeaderProperties = ({ editor }: Props) => {
  if (!editor || !editor.isActive('woodCompanyHeader')) return null;

  const attrs = editor.getAttributes('woodCompanyHeader');
  const config = attrs.config || {};
  const [activeTab, setActiveTab] = useState<string>('style');
  const [tabs, setTabs] = useState([
      { id: 'style', icon: Type, title: 'Estilo e Texto' },
      { id: 'media', icon: ImageIcon, title: 'Mídia e Logo' },
      { id: 'layout', icon: Move, title: 'Layout' }
  ]);

  const updateConfig = (newConfig: unknown) => editor.commands.updateAttributes('woodCompanyHeader', { config: newConfig });
  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  const handleDragEnd = (event: unknown) => {
    const { active, over } = event;
    if (active && over && active.id !== over.id) {
        const oldIndex = tabs.findIndex((t) => t.id === active.id);
        const newIndex = tabs.findIndex((t) => t.id === over.id);
        setTabs(arrayMove(tabs, oldIndex, newIndex));
    }
  };

  return (
    <div className="flex h-full text-foreground bg-background">
       <div className="w-[50px] bg-muted/40 border-r border-border flex flex-col items-center py-2 gap-4 pt-4 shrink-0">
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={tabs.map(t => t.id)} strategy={verticalListSortingStrategy}>
                    <div className="flex flex-col gap-3">
                        {tabs.map(tab => (
                            <SortableTabButton key={tab.id} id={tab.id} icon={tab.icon} isActive={activeTab === tab.id} onClick={() => setActiveTab(tab.id)} title={tab.title} />
                        ))}
                    </div>
                </SortableContext>
            </DndContext>
       </div>

       <div className="flex-1 p-4 pb-20 overflow-auto">
           {activeTab === 'style' && (
               <div className="space-y-4 animate-in fade-in slide-in-from-left-2 duration-300">
                    <div className="flex items-center gap-2 pb-2 border-b border-border/60">
                        <Palette className="w-4 h-4 text-primary" />
                        <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Identidade Visual</h3>
                    </div>
                    <div className="space-y-3">
                        <div className="space-y-2">
                            <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1 tracking-tight"><Square className="w-3 h-3 text-primary"/> Título da Empresa</span>
                            <input className="w-full bg-muted/40 border border-border rounded px-2 py-1.5 text-sm font-bold focus:bg-background outline-none" value={config.title || ''} onChange={(e) => updateConfig({ ...config, title: e.target.value })} />
                            <TextStyleControl label="Estilo do Título" value={config.titleStyle} onChange={(style: unknown) => updateConfig({ ...config, titleStyle: style })} />
                        </div>
                         <Separator className="my-2 opacity-50" />
                        <div className="space-y-2">
                             <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1 tracking-tight">Subtítulo / Infos</span>
                            <textarea className="w-full bg-muted/40 border border-border rounded px-2 py-1.5 text-xs focus:bg-background outline-none min-h-[60px] resize-none" value={config.subtitle || ''} onChange={(e) => updateConfig({ ...config, subtitle: e.target.value })} />
                            <TextStyleControl label="Estilo do Subtítulo" value={config.subtitleStyle} onChange={(style: unknown) => updateConfig({ ...config, subtitleStyle: style })} />
                        </div>
                    </div>
               </div>
           )}

           {activeTab === 'media' && (
                <div className="space-y-4 animate-in fade-in slide-in-from-left-2 duration-300">
                    <div className="flex items-center gap-2 pb-2 border-b border-border/60">
                        <ImageIcon className="w-4 h-4 text-primary" />
                        <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Configuração de Logo</h3>
                    </div>
                     <div className="bg-card rounded-lg border border-border p-4 space-y-4 shadow-sm">
                        <div className="flex flex-col items-center justify-center space-y-3 border-b border-border pb-4">
                            <div className="h-32 w-full bg-muted/20 border border-dashed border-border rounded flex items-center justify-center p-4 overflow-hidden relative">
                                {config.logo?.src ? <img src={config.logo.src} className="h-full object-contain" style={{ opacity: (config.logo?.opacity || 100) / 100 }} /> : <div className="text-muted-foreground font-medium text-[10px] uppercase tracking-tighter">Preview</div>}
                            </div>
                            <label className="cursor-pointer w-full text-center text-xs font-medium text-primary bg-primary/10 hover:bg-primary/20 px-4 py-2 rounded transition-colors flex items-center justify-center gap-2">
                                <Upload className="w-3.5 h-3.5" /> {config.logo?.src ? 'Trocar Imagem' : 'Fazer Upload'}
                                <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                        const reader = new FileReader();
                                        reader.onload = (ev) => {
                                            const currentLogo = config.logo || { width: 250, opacity: 100, alignment: 'left' };
                                            updateConfig({ ...config, logo: { ...currentLogo, src: ev.target?.result } });
                                        };
                                        reader.readAsDataURL(file);
                                    }
                                }} />
                            </label>
                        </div>
                        {config.logo?.src && (
                            <div className="space-y-4">
                                 <div className="space-y-1.5">
                                    <div className="flex justify-between text-[11px] text-muted-foreground font-bold tracking-tight"><span>Tamanho</span><span className="text-primary">{config.logo.width || 250}px</span></div>
                                    <input type="range" min="50" max="600" step="5" className="w-full accent-primary h-1.5 bg-muted rounded-lg appearance-none cursor-pointer" value={config.logo?.width || 250} onChange={(e) => updateConfig({ ...config, logo: { ...config.logo, width: parseInt(e.target.value) } })} />
                                </div>
                                 <div className="space-y-1.5">
                                    <div className="flex justify-between text-[11px] text-muted-foreground font-bold tracking-tight"><span>Opacidade</span><span className="text-primary">{config.logo?.opacity ?? 100}%</span></div>
                                    <input type="range" min="0" max="100" step="5" className="w-full accent-primary h-1.5 bg-muted rounded-lg appearance-none cursor-pointer" value={config.logo?.opacity ?? 100} onChange={(e) => updateConfig({ ...config, logo: { ...config.logo, opacity: parseInt(e.target.value) } })} />
                                </div>
                                 <div className="space-y-2">
                                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">Alinhamento</span>
                                      <div className="flex bg-muted/40 p-1 rounded-md border border-border">
                                         <Button variant={(!config.logo?.alignment || config.logo?.alignment === 'left') ? 'secondary' : 'ghost'} size="sm" className="flex-1 h-7 text-[10px] font-bold" onClick={() => updateConfig({ ...config, logo: { ...config.logo, alignment: 'left' } })}>Esquerda</Button>
                                         <Button variant={(config.logo?.alignment === 'center') ? 'secondary' : 'ghost'} size="sm" className="flex-1 h-7 text-[10px] font-bold" onClick={() => updateConfig({ ...config, logo: { ...config.logo, alignment: 'center' } })}>Centro</Button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
               </div>
           )}

           {activeTab === 'layout' && (
                <div className="animate-in fade-in slide-in-from-left-2 duration-300">
                    <WoodLayoutProperties editor={editor} nodeType="woodCompanyHeader" />
                </div>
           )}
       </div>
    </div>
  );
};
