import React, { useState } from 'react';
import { Editor } from '@tiptap/react';
import { Button } from "@/core/ui/library/button";
import { Separator } from "@/core/ui/library/separator";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { 
    Plus, Trash2, GripVertical, ChevronRight, ChevronDown, 
    Database, ArrowLeft, ArrowRight, Settings, LayoutTemplate,
    Move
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
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface Props {
    editor: Editor;
}

const generateId = () => Math.random().toString(36).substr(2, 9);

const AVAILABLE_VARIABLES = [
  { value: 'customerName', label: 'Nome do Cliente' },
  { value: 'customerPhone', label: 'Telefone' },
  { value: 'customerAddress', label: 'Endereço' },
  { value: 'customerZip', label: 'CEP' },
  { value: 'customerNeighborhood', label: 'Bairro' },
  { value: 'customerCity', label: 'Cidade' },
  { value: 'customerReference', label: 'Referência' },
  { value: 'sellerName', label: 'Nome do Vendedor' },
  { value: 'custom', label: 'Campo Personalizado' },
];

const SortableRow = ({ row, rIndex, totalRows, onDelete, onAddField, onMoveField, onDeleteField, onUpdateField, onUpdateRow }: any) => {
    const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: row.id });
    const [isExpanded, setIsExpanded] = useState(false);
    const style = { transform: CSS.Transform.toString(transform), transition };

     return (
        <div ref={setNodeRef} style={style} className="bg-card rounded-md border border-border shadow-sm group overflow-hidden mb-2">
            <div className="flex items-center justify-between p-2 hover:bg-muted/50 transition-colors">
                <div className="flex items-center gap-2 flex-1">
                    <button className="p-1 hover:bg-muted rounded text-muted-foreground" onClick={() => setIsExpanded(!isExpanded)}>{isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}</button>
                    <button {...attributes} {...listeners} className="cursor-grab text-muted-foreground"><GripVertical className="w-4 h-4" /></button>
                    <input className="bg-transparent text-xs font-semibold focus:text-primary outline-none w-full" value={row.label || `Linha ${rIndex + 1}`} onChange={(e) => onUpdateRow({ label: e.target.value })} placeholder={`Linha ${rIndex + 1}`} />
                </div>
                <div className="flex gap-1">
                    <Button size="icon" variant="ghost" className="h-6 w-6 text-muted-foreground hover:text-destructive" onClick={onDelete}><Trash2 className="w-3.5 h-3.5" /></Button>
                    <Button size="icon" variant="ghost" className="h-6 w-6 text-muted-foreground hover:text-primary" onClick={() => { setIsExpanded(true); onAddField(); }}><Plus className="w-3.5 h-3.5" /></Button>
                </div>
            </div>
            {isExpanded && (
                <div className="p-2 space-y-2 bg-muted/20 border-t border-border">
                    {row.fields.map((field: any, fIndex: number) => (
                        <div key={field.id} className="bg-card p-3 rounded-md border border-border shadow-sm text-xs space-y-3">
                             <div className="flex items-center justify-between">
                                <div className="flex border border-border rounded overflow-hidden">
                                    <button className="h-5 w-5 flex items-center justify-center hover:bg-muted disabled:opacity-30" disabled={fIndex === 0} onClick={() => onMoveField(fIndex, 'left')}><ArrowLeft className="w-3 h-3" /></button>
                                    <button className="h-5 w-5 flex items-center justify-center hover:bg-muted disabled:opacity-30" disabled={fIndex === row.fields.length - 1} onClick={() => onMoveField(fIndex, 'right')}><ArrowRight className="w-3 h-3" /></button>
                                </div>
                                <span className="font-bold truncate text-foreground flex-1 px-2">{field.label}</span>
                                <Button size="icon" variant="ghost" className="h-5 w-5 text-muted-foreground hover:text-destructive" onClick={() => onDeleteField(fIndex)}><Trash2 className="w-3 h-3" /></Button>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <div className="col-span-2 space-y-1">
                                    <span className="text-[9px] uppercase font-bold text-muted-foreground">Origem do Dado</span>
                                    <Select value={AVAILABLE_VARIABLES.find(v => v.value === field.id) ? field.id : 'custom'} 
                                        onValueChange={(val) => {
                                            if (val !== 'custom') {
                                                const match = AVAILABLE_VARIABLES.find(v => v.value === val);
                                                onUpdateField(fIndex, { id: val, label: match?.label?.toUpperCase() || field.label });
                                            } else {
                                                 if (AVAILABLE_VARIABLES.find(v => v.value === field.id)) onUpdateField(fIndex, { id: `custom_${generateId()}` });
                                            }
                                        }}>
                                        <SelectTrigger className="h-7 text-[11px] border-border"><SelectValue /></SelectTrigger>
                                        <SelectContent>{AVAILABLE_VARIABLES.map(v => <SelectItem key={v.value} value={v.value} className="text-xs">{v.label}</SelectItem>)}</SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-1">
                                    <span className="text-[9px] uppercase font-bold text-muted-foreground">Rótulo</span>
                                    <input className="w-full bg-background border border-border rounded px-2 h-7 text-xs outline-none" value={field.label} onChange={(e) => onUpdateField(fIndex, { label: e.target.value })} />
                                </div>
                                <div className="space-y-1">
                                    <span className="text-[9px] uppercase font-bold text-muted-foreground">Largura</span>
                                    <select className="w-full bg-background border border-border rounded px-1 h-7 text-xs outline-none" value={field.width} onChange={(e) => onUpdateField(fIndex, { width: e.target.value })}>
                                        {['25%', '33%', '50%', '66%', '75%', '100%'].map(w => <option key={w} value={w}>{w}</option>)}
                                    </select>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

const SortableTabButton = ({ id, icon: Icon, isActive, onClick, title }: any) => {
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

export const WoodCustomerInfoProperties = ({ editor }: Props) => {
  if (!editor || !editor.isActive('woodCustomerInfo')) return null;

  const attrs = editor.getAttributes('woodCustomerInfo');
  const config = attrs.config || { rows: [] };
  const rows = config.rows || [];

  const updateConfig = (newConfig: any) => editor.commands.updateAttributes('woodCustomerInfo', { config: newConfig });
  
  const [activeTab, setActiveTab] = useState<string>('config');
  const [tabs, setTabs] = useState([
      { id: 'config', icon: LayoutTemplate, title: 'Campos' },
      { id: 'layout', icon: Move, title: 'Layout' }
  ]);

  const navSensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const rowsSensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  const handleNavDragEnd = (event: any) => {
    const { active, over } = event;
    if (active && over && active.id !== over.id) {
        const oldIndex = tabs.findIndex((t) => t.id === active.id);
        const newIndex = tabs.findIndex((t) => t.id === over.id);
        setTabs(arrayMove(tabs, oldIndex, newIndex));
    }
  };

  const handleRowDragEnd = (event: any) => {
    const { active, over } = event;
    if (active && over && active.id !== over.id) {
        const oldIndex = rows.findIndex((r: any) => r.id === active.id);
        const newIndex = rows.findIndex((r: any) => r.id === over.id);
        updateConfig({ ...config, rows: arrayMove([...rows], oldIndex, newIndex) });
    }
  };

  return (
    <div className="flex h-full text-foreground bg-background">
       {/* Left Sidebar Tabs */}
       <div className="w-[50px] bg-muted/40 border-r border-border flex flex-col items-center py-2 gap-4 pt-4 shrink-0">
            <DndContext sensors={navSensors} collisionDetection={closestCenter} onDragEnd={handleNavDragEnd}>
                <SortableContext items={tabs.map(t => t.id)} strategy={verticalListSortingStrategy}>
                    <div className="flex flex-col gap-3">
                        {tabs.map(tab => (
                            <SortableTabButton key={tab.id} id={tab.id} icon={tab.icon} isActive={activeTab === tab.id} onClick={() => setActiveTab(tab.id)} title={tab.title} />
                        ))}
                    </div>
                </SortableContext>
            </DndContext>
       </div>

       {/* Main Content Area */}
       <div className="flex-1 overflow-hidden flex flex-col">
            <ScrollArea className="flex-1 p-4">
               {activeTab === 'config' && (
                 <div className="space-y-6 animate-in fade-in slide-in-from-left-2 duration-300">
                    <div className="flex items-center gap-2 pb-2 border-b border-border/60">
                        <LayoutTemplate className="w-4 h-4 text-primary" />
                        <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Campos de Informação</h3>
                    </div>

                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold text-muted-foreground uppercase">Estrutura de Linhas</span>
                            <Button size="sm" variant="outline" className="h-6 text-[10px] font-bold bg-primary/5 text-primary border-primary/20" onClick={() => updateConfig({ ...config, rows: [...rows, { id: generateId(), label: `Linha ${rows.length + 1}`, fields: [] }] })}>
                                <Plus className="w-3 h-3 mr-1" /> Add Linha
                            </Button>
                        </div>

                        <DndContext sensors={rowsSensors} collisionDetection={closestCenter} onDragEnd={handleRowDragEnd}>
                            <SortableContext items={rows.map((r: any) => r.id)} strategy={verticalListSortingStrategy}>
                                <div className="space-y-1">
                                    {rows.map((row: any, rIndex: number) => (
                                        <SortableRow key={row.id} row={row} rIndex={rIndex} totalRows={rows.length} 
                                            onDelete={() => updateConfig({ ...config, rows: rows.filter((_:any, i:number) => i !== rIndex) })}
                                            onAddField={() => updateConfig({ ...config, rows: rows.map((r:any, i:number) => i === rIndex ? { ...r, fields: [...r.fields, { id: `custom_${generateId()}`, label: 'NOVO', width: '50%' }] } : r) })}
                                            onDeleteField={(fIndex: number) => updateConfig({ ...config, rows: rows.map((r:any, i:number) => i === rIndex ? { ...r, fields: r.fields.filter((_:any, fi:number) => fi !== fIndex) } : r) })}
                                            onMoveField={(fIndex: number, dir: 'left' | 'right') => {
                                                let newRows = [...rows.map((r:any) => ({...r, fields: [...r.fields]}))];
                                                const fields = newRows[rIndex].fields;
                                                if (dir === 'left' && fIndex > 0) [fields[fIndex], fields[fIndex-1]] = [fields[fIndex-1], fields[fIndex]];
                                                if (dir === 'right' && fIndex < fields.length-1) [fields[fIndex], fields[fIndex+1]] = [fields[fIndex+1], fields[fIndex]];
                                                updateConfig({ ...config, rows: newRows });
                                            }}
                                            onUpdateField={(fIndex: number, updates: any) => updateConfig({ ...config, rows: rows.map((r:any, i:number) => i === rIndex ? { ...r, fields: r.fields.map((f:any, fi:number) => fi === fIndex ? { ...f, ...updates } : f) } : r) })}
                                            onUpdateRow={(updates: any) => updateConfig({ ...config, rows: rows.map((r:any, i:number) => i === rIndex ? { ...r, ...updates } : r) })}
                                        />
                                    ))}
                                </div>
                            </SortableContext>
                        </DndContext>
                    </div>

                    <Separator className="opacity-50" />

                    <div className="space-y-3">
                         <div className="flex items-center gap-2">
                            <Settings className="w-4 h-4 text-primary" />
                            <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Informações Adicionais</h3>
                        </div>
                        
                        <div className="space-y-1">
                            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">Vendedor(a) Padrão</span>
                            <input className="w-full bg-muted/40 border border-border rounded px-2 h-8 text-xs outline-none focus:bg-background" value={attrs.sellerName || ''} onChange={(e) => editor.commands.updateAttributes('woodCustomerInfo', { sellerName: e.target.value })} />
                        </div>
                    </div>
                 </div>
               )}

               {activeTab === 'layout' && (
                    <div className="animate-in fade-in slide-in-from-left-2 duration-300">
                        <WoodLayoutProperties editor={editor} nodeType="woodCustomerInfo" />
                    </div>
               )}
            </ScrollArea>
       </div>
    </div>
  );
};
