import React, { useState } from 'react';
import { Editor } from '@tiptap/react';
import { Button } from "@/core/ui/library/button";
import { Separator } from "@/core/ui/library/separator";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { 
    Table, Settings2, GripVertical, Move
} from 'lucide-react';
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
import { WoodLayoutProperties } from './WoodLayoutProperties';

interface Props {
    editor: Editor;
}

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

export const WoodItemsTableProperties = ({ editor }: Props) => {
  if (!editor || !editor.isActive('woodItemsTable')) return null;

  const [activeTab, setActiveTab] = useState<string>('general');
  const [tabs, setTabs] = useState([
      { id: 'general', icon: Table, title: 'Geral' },
      { id: 'layout', icon: Move, title: 'Layout' }
  ]);

  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  const handleDragEnd = (event: any) => {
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

       <div className="flex-1 overflow-hidden flex flex-col">
           <ScrollArea className="flex-1 p-4">
               {activeTab === 'general' && (
                   <div className="space-y-6 animate-in fade-in slide-in-from-left-2 duration-300">
                        <div className="flex items-center gap-2 pb-2 border-b border-border/60">
                             <Settings2 className="w-4 h-4 text-primary" />
                             <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Configuração da Tabela</h3>
                        </div>

                       {/* Theme Color */}
                       <div className="space-y-2">
                           <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">Cor do Tema</label>
                           <div className="flex gap-2">
                               {['#2F5C34', '#1E40AF', '#B91C1C', '#D97706', '#4B5563'].map(color => (
                                   <div key={color} onClick={() => editor.chain().focus().updateAttributes('woodItemsTable', { themeColor: color }).run()} className={`w-6 h-6 rounded-full cursor-pointer ring-2 ring-offset-1 transition-all ${editor.getAttributes('woodItemsTable').themeColor === color ? 'ring-ring scale-110' : 'opacity-80'}`} style={{ backgroundColor: color }} />
                               ))}
                           </div>
                       </div>
                       
                       <Separator className="bg-border/60" />
                       
                       {/* Columns Toggle */}
                       <div className="space-y-3">
                           <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">Gerenciar Colunas</label>
                           <div className="space-y-2">
                               {[{ id: 'code', label: 'Código' }, { id: 'm3', label: 'M3' }].map(col => {
                                   const currentCols = editor.getAttributes('woodItemsTable').columns || [];
                                   const isVisible = (currentCols as any[]).find((c: any) => c.id === col.id);
                                   return (
                                       <div key={col.id} className="flex items-center justify-between p-2 bg-muted/50 rounded border border-border/60">
                                           <span className="text-sm font-medium">{col.label}</span>
                                           <Button variant={isVisible ? "default" : "outline"} size="sm" className="h-6" onClick={() => {
                                               const newCols = isVisible ? (currentCols as any[]).filter((c: any) => c.id !== col.id) : [...(currentCols as any[]), col.id === 'code' ? { id: 'code', label: 'CÓDIGO', width: '60px' } : { id: 'm3', label: 'M3', width: '60px' }];
                                               editor.chain().focus().updateAttributes('woodItemsTable', { columns: newCols }).run();
                                           }}>{isVisible ? 'Visível' : 'Oculto'}</Button>
                                       </div>
                                   )
                               })}
                           </div>
                           <p className="text-[10px] text-muted-foreground italic">Colunas centrais (Descrição, Qtd, Preço) são fixas.</p>
                       </div>
                   </div>
               )}

               {activeTab === 'layout' && (
                    <div className="animate-in fade-in slide-in-from-left-2 duration-300">
                        <WoodLayoutProperties editor={editor} nodeType="woodItemsTable" />
                    </div>
               )}
           </ScrollArea>
       </div>
    </div>
  );
};
