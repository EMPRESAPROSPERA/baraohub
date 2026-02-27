import React, { useState } from 'react';
import { 
    Box, Calendar, Columns, Contact, FileText, GripVertical, 
    Hash, Image as ImageIcon, LayoutTemplate, Scissors, Table, Truck, Type, User 
} from 'lucide-react';
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Editor } from '@tiptap/react';
import { WoodEditorUtils } from '../../utils/WoodEditorUtils';
import { Tabs as DiviTabs, TabsContent as DiviTabsContent, TabsList as DiviTabsList, TabsTrigger as DiviTabsTrigger } from '@/core/ui/library/tabs';

// DND Kit
import {
  DndContext, 
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface SidebarItemConfig {
    id: string;
    icon: React.ElementType;
    label: string;
    type: string;
}

interface WoodEditorSidebarProps {
    editor: Editor | null;
}

export const WoodEditorSidebar = ({ editor }: WoodEditorSidebarProps) => {
    
    // Sidebar Items State
    const [sidebarGroups, setSidebarGroups] = useState<{
        structure: SidebarItemConfig[];
        components: SidebarItemConfig[];
    }>(() => {
        return {
            structure: [
                { id: 'wood-section', icon: Box, label: 'Seção Nova', type: 'wood-section' },
                { id: 'wood-multi-column-row', icon: Columns, label: 'Linha (Colunas)', type: 'wood-multi-column-row' }
            ],
            components: [
                { id: 'wood-company-logo', icon: ImageIcon, label: 'Logo da Empresa', type: 'wood-company-logo' },
                { id: 'wood-company-details', icon: LayoutTemplate, label: 'Detalhes da Empresa', type: 'wood-company-details' },
                { id: 'wood-customer-info', icon: Contact, label: 'Dados do Cliente', type: 'wood-customer-info' },
                { id: 'wood-table', icon: Table, label: 'Tabela de Itens', type: 'wood-table' },
                { id: 'wood-page-break', icon: Scissors, label: 'Quebra de Página', type: 'wood-page-break' },
                { id: 'wood-order-number', icon: Hash, label: 'Número do Pedido', type: 'wood-order-number' },
                { id: 'wood-order-date', icon: Calendar, label: 'Data de Emissão', type: 'wood-order-date' },
                { id: 'wood-delivery-forecast', icon: Truck, label: 'Previsão de Entrega', type: 'wood-delivery-forecast' },
                { id: 'wood-salesperson', icon: User, label: 'Vendedor(a)', type: 'wood-salesperson' },
                { id: 'text-block', icon: Type, label: 'Bloco de Texto', type: 'text-block' },
            ]
        };
    });

    const sidebarSensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: { distance: 5 },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const handleSidebarDragEnd = (event: DragEndEvent, groupKey: 'structure' | 'components') => {
        const { active, over } = event;
        if (active && over && active.id !== over.id) {
            const items = sidebarGroups[groupKey];
            const oldIndex = items.findIndex((item) => item.id === active.id);
            const newIndex = items.findIndex((item) => item.id === over.id);
            
            setSidebarGroups({
                ...sidebarGroups,
                [groupKey]: arrayMove(items, oldIndex, newIndex)
            });
        }
    };

    const handleDragStart = (e: React.DragEvent, type: string) => {
        e.dataTransfer.setData('componentType', type);
        e.dataTransfer.effectAllowed = 'copy';
    };

    const handleClick = (type: string) => {
        if (!editor) return;

        if (type === 'wood-section') {
            WoodEditorUtils.insertSection(editor);
        } else if (type === 'wood-multi-column-row') {
            WoodEditorUtils.insertRow(editor);
        } else {
            WoodEditorUtils.insertModule(editor, type);
        }
    };

    const SortableSidebarItem = ({ item }: { item: SidebarItemConfig }) => {
        const { icon: Icon, label, type, id } = item;
        const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
        const style = { transform: CSS.Translate.toString(transform), transition, opacity: isDragging ? 0.5 : 1 };
    
        return (
            <div 
                ref={setNodeRef} style={style}
                className="flex items-center gap-3 p-3 rounded-md hover:bg-muted/50 cursor-grab active:cursor-grabbing border border-transparent hover:border-border transition-all select-none group relative"
                draggable={true} 
                onDragStart={(e) => handleDragStart(e, type)}
                onClick={() => handleClick(type)}
            >
                <div className="bg-background p-2 rounded shadow-sm border border-border group-hover:border-primary/50 group-hover:shadow-primary/10 transition-colors pointer-events-none">
                    <Icon className="w-5 h-5 text-muted-foreground group-hover:text-primary" />
                </div>
                <div className="flex flex-col flex-1 pointer-events-none">
                    <span className="text-sm font-semibold text-foreground">{label}</span>
                    <span className="text-[10px] text-muted-foreground hidden group-hover:block">Arraste para adicionar</span>
                </div>
                <div {...attributes} {...listeners} className="w-8 h-8 flex items-center justify-center cursor-move text-muted-foreground/30 hover:text-muted-foreground/60 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
                    <GripVertical className="w-4 h-4" />
                </div>
            </div>
        );
    };

    return (
        <div className="w-[340px] bg-card border-r border-border flex flex-col z-10 shadow-sm relative">
            <div className="p-4 border-b border-border/60">
                <h2 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Componentes</h2>
            </div>
            <ScrollArea className="flex-1 p-4">
                <div className="space-y-6">
                    <div className="space-y-2">
                        <label className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-widest pl-1">Estrutura (Divi)</label>
                        <DndContext sensors={sidebarSensors} collisionDetection={closestCenter} onDragEnd={(e) => handleSidebarDragEnd(e, 'structure')}>
                            <SortableContext items={sidebarGroups.structure.map(i => i.id)} strategy={verticalListSortingStrategy}>
                                <div className="space-y-2">
                                    {sidebarGroups.structure.map(item => <SortableSidebarItem key={item.id} item={item} />)}
                                </div>
                            </SortableContext>
                        </DndContext>
                    </div>
                    <div className="space-y-2">
                        <label className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-widest pl-1">Conteúdo</label>
                        <DndContext sensors={sidebarSensors} collisionDetection={closestCenter} onDragEnd={(e) => handleSidebarDragEnd(e, 'components')}>
                            <SortableContext items={sidebarGroups.components.map(i => i.id)} strategy={verticalListSortingStrategy}>
                                <div className="space-y-2">
                                    {sidebarGroups.components.map(item => <SortableSidebarItem key={item.id} item={item} />)}
                                </div>
                            </SortableContext>
                        </DndContext>
                    </div>
                </div>
            </ScrollArea>
            <div className="p-4 border-t border-border/60 bg-muted/30 text-[10px] text-muted-foreground font-medium text-center uppercase tracking-tight">
                Arraste Seção, depois Linha, depois Conteúdo.
            </div>
        </div>
    );
};
