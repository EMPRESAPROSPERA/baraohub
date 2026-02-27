
import { useEffect, useState } from "react";
import { Button } from "@/core/ui/library/button";
import { Switch } from "@/core/ui/library/switch";
import { Label } from "@/core/ui/library/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/core/ui/library/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { ToggleGroup, ToggleGroupItem } from "@/core/ui/library/toggle-group";
import { Separator } from "@/core/ui/library/separator";
import { Input } from "@/core/ui/library/input";
import { ScrollArea } from "@/core/ui/library/scroll-area";

import { Badge } from "@/core/ui/library/badge";
import { 
    AlertCircle, 
    AlignCenter, 
    AlignJustify, 
    AlignLeft, 
    AlignRight, 
    Bold, 
    Boxes,
    CaseUpper,
    Database,
    DollarSign,
    GripVertical,
    Italic,
    LayoutTemplate,
    Loader2,
    RotateCcw,
    Ruler, Save, Settings2, Table, Tags, Type, Underline, Webhook
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { DragDropContext, Draggable, DropResult, Droppable } from "@hello-pangea/dnd";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/core/ui/library/tooltip";
import { supabase } from "@/integrations/supabase/client";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { toast } from "sonner";
import { FULL_CATALOG_COLUMNS as DEFAULT_COLUMNS } from "../constants/column-defaults";
import { ModuleColumnConfig as ColumnConfig } from "@/core/ui/Layout/module-ui";
import { cn } from "@/core/ui/utils";

interface ColumnStyle {
    bold?: boolean;
    italic?: boolean;
    underline?: boolean;
    uppercase?: boolean;
    fontSize?: 'xs' | 'sm' | 'base' | 'lg' | 'xl';
    align?: "left" | "center" | "right" | "justify";
}

interface ExtendedColumnConfig extends ColumnConfig {
    enabled?: boolean;     // Master switch: if false, hidden everywhere
    n8n_export?: boolean;  // Integration switch: if true, sent to n8n
    exportLabel?: string;  // Custom label/alias for integration export
    headerStyle?: ColumnStyle;
    cellStyle?: ColumnStyle;
}

const FIELD_GROUPS = [
    { id: 'identification', label: 'Identificação', icon: Tags, items: ['id', 'sku', 'name', 'description', 'tags', 'supplier_code'] },
    { id: 'classification', label: 'Classificação', icon: Boxes, items: ['category', 'material', 'processing_type'] },
    { id: 'logistics', label: 'Dimensões e Logística', icon: Ruler, items: ['dims', 'height', 'width', 'length', 'ncm', 'unit_of_measure', 'active'] },
    { id: 'financial', label: 'Financeiro e Estoque', icon: DollarSign, items: ['costPrice', 'sellPrice', 'current_quantity', 'planing_surcharge_percent'] }
];

interface CatalogSettingsTabProps {
  onSettingsChange?: () => void;
  activeTab?: string;
}

export function CatalogSettingsTab({ onSettingsChange, activeTab }: CatalogSettingsTabProps) {
  const { data: companyData, isRealSuperAdmin } = useCompanyScope();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [columns, setColumns] = useState<ExtendedColumnConfig[]>(DEFAULT_COLUMNS);
  const [hasChanges, setHasChanges] = useState(false);

  if (!isRealSuperAdmin) {
    return (
      <div className="flex flex-col items-center justify-center h-[400px] text-muted-foreground gap-4">
        <AlertCircle className="h-12 w-12 text-destructive/50" />
        <p className="text-lg font-medium">Acesso Restrito</p>
        <p className="text-sm">Apenas Super Administradores podem visualizar e editar estas configurações.</p>
      </div>
    );
  }

  useEffect(() => {
    async function loadSettings() {
      if (!companyData.companyId) return;

      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('mod_stock_field_settings')
          .select('settings')
          .eq('hub_company_id', companyData.companyId)
          .maybeSingle();

        const savedCols = data?.settings?.catalog_columns || data?.settings?.columns;

        if (savedCols) {
           const cols = savedCols as ExtendedColumnConfig[];
           const mergedColumns = DEFAULT_COLUMNS.map(defCol => {
               const saved = cols.find(s => s.id === defCol.id);
               if (saved) {
                   return { 
                       ...defCol, 
                       visible: saved.visible, 
                       width: saved.width || defCol.width,
                       alias: saved.alias || defCol.alias,
                       required: saved.required ?? defCol.required,
                       enabled: saved.enabled ?? true,         // Default to enabled if missing
                       n8n_export: saved.n8n_export ?? false,  // Default to disabled if missing
                       exportLabel: saved.exportLabel || defCol.alias || defCol.id, // Default to alias or id
                       headerStyle: saved.headerStyle,
                       cellStyle: saved.cellStyle
                    };
               }
               return { ...defCol, enabled: true, n8n_export: false, exportLabel: defCol.alias || defCol.id };
           });
           setColumns(mergedColumns);
        } else {
            // Initialize defaults with new fields
            setColumns(DEFAULT_COLUMNS.map(c => ({ ...c, enabled: true, n8n_export: false, exportLabel: c.alias || c.id })));
        }
      } catch (err) {
        console.error("Unexpected error loading settings:", err);
      } finally {
        setLoading(false);
      }
    }

    loadSettings();
  }, [companyData.companyId]);

  const handleToggle = (id: string, key: 'visible' | 'required' | 'enabled' | 'n8n_export', checked: boolean) => {
    setColumns(prev => prev.map(col => 
      col.id === id ? { ...col, [key]: checked } : col
    ));
    setHasChanges(true);
  };

  const handleAliasChange = (id: string, alias: string) => {
    setColumns(prev => prev.map(col => 
      col.id === id ? { ...col, alias } : col
    ));
    setHasChanges(true);
  };

  const handleStyleChange = (id: string, scope: 'header' | 'cell', property: keyof ColumnStyle, value: unknown) => {
      setColumns(prev => prev.map(col => {
          if (col.id !== id) return col;
          
          const styleKey = scope === 'header' ? 'headerStyle' : 'cellStyle';
          const currentStyle = col[styleKey] || {};
          
          // Toggle boolean if value is undefined/implicit flip? No, explicit value provided by UI.
          // For boolean toggles, we might pass !current.property.
          
          return {
              ...col,
              [styleKey]: {
                  ...currentStyle,
                  [property]: value
              }
          };
      }));
      setHasChanges(true);
  };

  const handleReset = () => {
      setColumns(DEFAULT_COLUMNS.map(c => ({ ...c, enabled: true, n8n_export: false, exportLabel: c.alias || c.id })));
      setHasChanges(true);
      toast.info("Configurações restauradas para o padrão. Lembre-se de salvar.");
  };

  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    
    // We only reorder the displayed subset, but we need to reflect that in the main array
    // Strategy: Extract the moved item, find its new position relative to *other displayed items*, then rebuild full array
    
    // Simpler strategy: Just reorder the 'columns' state directly, as long as we show enabled ones in order
    // But DragDropContext uses index. If we filter, index changes.
    // So we must operate on a filtered list? No, effectively we want to change the order in the main list.
    
    const items = Array.from(columns);
    const visibleItems = items.filter(c => c.enabled !== false); // Items shown in the list
    
    // Identify the item being moved
    const movedItemId = visibleItems[result.source.index].id;
    const targetItemId = visibleItems[result.destination.index].id;
    
    // Find absolute indices in the main array
    const sourceIndex = items.findIndex(i => i.id === movedItemId);
    // removing item
    const [reorderedItem] = items.splice(sourceIndex, 1);
    
    // Find collection index again because array changed
    const destinationIndex = items.findIndex(i => i.id === targetItemId);
    
    // Ideally insert *before* or *after*? 
    // If dragging down, insert after. If dragging up, insert before?
    // Let's rely on splicing at the destination index found. 
    // If destination index is now shifted, we might need adjustment.
    
    // Better approach:
    // 1. Get ordered list of IDs from the UI drag result
    // 2. Map original array to sort by this new order
    // But we only see *enabled* items. Disabled items should stay where they are or move to bottom?
    // Let's keep it simple: Reorder the array by moving the item to the new index relative to the whole array? 
    // No, relative to enabled items.
    
    const newIndex = destinationIndex;
    if (result.destination.index > result.source.index) {
        // Dragged down. The destinationIndex found above is the index of the item *displacing*.
        // Since we removed the source item, indices shifting might be tricky.
        // Let's just insert it at the destinationIndex relative to the whole array?
        
        // If I drop at position 5 (in filtered list), I want it to be roughly where item 5 (in filtered list) is.
        // Let's use the 'destinationIndex' which is the index in 'items' of the item causing the drop target.
        if (destinationIndex === -1) {
             items.push(reorderedItem); // Should not happen
        } else {
             // If dragging down, we want to place it *after* the target? Or replace? 
             // DnD usually inserts *at* index.
             items.splice(destinationIndex, 0, reorderedItem);
        }
    } else {
         // Dragged up
         items.splice(destinationIndex, 0, reorderedItem);
    }
    
    setColumns(items);
    setHasChanges(true);
  };
  
  // Correction to Drag Logic to be robust:
  // We are rendering `columns.filter(enabled)`, so indices correspond to that filtered array.
  const handleDragEndRobust = (result: DropResult) => {
      if (!result.destination) return;
      
      const enabledColumns = columns.filter(c => c.enabled !== false);
      const disabledColumns = columns.filter(c => c.enabled === false);
      
      const newEnabled = Array.from(enabledColumns);
      const [moved] = newEnabled.splice(result.source.index, 1);
      newEnabled.splice(result.destination.index, 0, moved);
      
      // Merge back. maintain order of disabled? Append them?
      // Does not matter much where disabled columns resort to, as long as enabled order is preserved.
      setColumns([...newEnabled, ...disabledColumns]);
      setHasChanges(true);
  };

  const handleSave = async () => {
    if (!companyData.companyId) return;

    try {
      setSaving(true);
      
      const { data: current } = await supabase
        .from('mod_stock_field_settings')
        .select('settings')
        .eq('hub_company_id', companyData.companyId)
        .maybeSingle();

      const columnData = columns.map(c => ({ 
          id: c.id, 
          visible: c.visible, 
          width: c.width,
          alias: c.alias,
          required: c.required,
          enabled: c.enabled,
          n8n_export: c.n8n_export,
          exportLabel: c.exportLabel,
          headerStyle: c.headerStyle,
          cellStyle: c.cellStyle
      }));

      const newSettings = {
        ...(current?.settings || {}),
        catalog_columns: columnData
      };

      const { error } = await supabase
        .from('mod_stock_field_settings')
        .upsert({ 
            hub_company_id: companyData.companyId,
            settings: newSettings,
            updated_at: new Date().toISOString()
        }, { onConflict: 'hub_company_id' });

      if (error) throw error;

      toast.success("Configurações salvas com sucesso!");
      setHasChanges(false);
      
      if (onSettingsChange) {
          onSettingsChange();
      }
      
      window.dispatchEvent(new CustomEvent('catalog-settings-updated'));
      
    } catch (err) {
      console.error("Error saving settings:", err);
      toast.error("Erro ao salvar configurações.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
      return (
        <div className="flex flex-col items-center justify-center h-full gap-3 text-muted-foreground animate-pulse">
            <Loader2 className="h-8 w-8 animate-spin" />
            <span className="text-sm font-medium">Carregando configurações...</span>
        </div>
      );
  }

  const FIELD_CATEGORIES: Record<string, string> = {
      'sku': 'IDENTIFICATION', 'name': 'IDENTIFICATION', 'description': 'IDENTIFICATION',
      'category': 'IDENTIFICATION', 'supplier_code': 'IDENTIFICATION', 'ncm': 'IDENTIFICATION',
      'unit_of_measure': 'IDENTIFICATION', 'current_quantity': 'IDENTIFICATION', 'id': 'IDENTIFICATION',
      'dims': 'DIMENSIONS', 'length': 'DIMENSIONS', 'width': 'DIMENSIONS',
      'height': 'DIMENSIONS', 'material': 'DIMENSIONS', 'processing_type': 'DIMENSIONS', 
      'costPrice': 'PRICING', 'sellPrice': 'PRICING', 'planing_surcharge_percent': 'PRICING',
      'tags': 'EXTRAS', 'actions': 'EXTRAS'
  };

  const renderStyleControls = (id: string, scope: 'header' | 'cell', currentStyle: ColumnStyle = {}) => (
    <div className="space-y-3">
        <div className="space-y-1.5">
            <Label className="text-[10px] font-bold uppercase text-muted-foreground">Alinhamento</Label>
            <ToggleGroup type="single" value={currentStyle.align || 'left'} onValueChange={(v) => handleStyleChange(id, scope, 'align', v || 'left')} className="justify-start border rounded-md p-1 bg-background">
                <ToggleGroupItem value="left" size="sm" className="h-6 w-6 p-0 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"><AlignLeft className="h-3 w-3" /></ToggleGroupItem>
                <ToggleGroupItem value="center" size="sm" className="h-6 w-6 p-0 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"><AlignCenter className="h-3 w-3" /></ToggleGroupItem>
                <ToggleGroupItem value="right" size="sm" className="h-6 w-6 p-0 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"><AlignRight className="h-3 w-3" /></ToggleGroupItem>
                <ToggleGroupItem value="justify" size="sm" className="h-6 w-6 p-0 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"><AlignJustify className="h-3 w-3" /></ToggleGroupItem>
            </ToggleGroup>
        </div>

        <div className="space-y-1.5">
            <Label className="text-[10px] font-bold uppercase text-muted-foreground">Estilo</Label>
            <ToggleGroup type="multiple" value={[
                currentStyle.bold ? 'bold' : '',
                currentStyle.italic ? 'italic' : '',
                currentStyle.underline ? 'underline' : '',
                currentStyle.uppercase ? 'uppercase' : ''
            ].filter(Boolean)} onValueChange={(vals) => {
                 handleStyleChange(id, scope, 'bold', vals.includes('bold'));
                 handleStyleChange(id, scope, 'italic', vals.includes('italic'));
                 handleStyleChange(id, scope, 'underline', vals.includes('underline'));
                 handleStyleChange(id, scope, 'uppercase', vals.includes('uppercase'));
            }} className="justify-start border rounded-md p-1 bg-background">
                <ToggleGroupItem value="bold" size="sm" className="h-6 w-6 p-0 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"><Bold className="h-3 w-3" /></ToggleGroupItem>
                <ToggleGroupItem value="italic" size="sm" className="h-6 w-6 p-0 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"><Italic className="h-3 w-3" /></ToggleGroupItem>
                <ToggleGroupItem value="underline" size="sm" className="h-6 w-6 p-0 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"><Underline className="h-3 w-3" /></ToggleGroupItem>
                <ToggleGroupItem value="uppercase" size="sm" className="h-6 w-6 p-0 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"><CaseUpper className="h-3 w-3" /></ToggleGroupItem>
            </ToggleGroup>
        </div>

        <div className="space-y-1.5">
             <Label className="text-[10px] font-bold uppercase text-muted-foreground">Tamanho da Fonte</Label>
             <Select value={currentStyle.fontSize || 'sm'} onValueChange={(v) => handleStyleChange(id, scope, 'fontSize', v)}>
                <SelectTrigger className="h-7 text-xs">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="xs">Mínimo (XS)</SelectItem>
                    <SelectItem value="sm">Pequeno (SM)</SelectItem>
                    <SelectItem value="base">Normal (Base)</SelectItem>
                    <SelectItem value="lg">Grande (LG)</SelectItem>
                    <SelectItem value="xl">Extra Grande (XL)</SelectItem>
                </SelectContent>
             </Select>
        </div>
    </div>
  );

  const getFieldIcon = (id: string, defaultIcon: unknown) => {
    switch (id) {
      case 'sku': return <Type className="h-4 w-4" />;
      case 'name': return <LayoutTemplate className="h-4 w-4" />;
      case 'category': return <Tags className="h-4 w-4" />;
      case 'current_quantity': return <Boxes className="h-4 w-4" />;
      case 'unit_of_measure': return <Ruler className="h-4 w-4" />;
      case 'height': return <Ruler className="h-4 w-4" />;
      case 'width': return <Ruler className="h-4 w-4" />;
      case 'length': return <Ruler className="h-4 w-4" />;
      case 'sellPrice': return <DollarSign className="h-4 w-4" />;
      case 'costPrice': return <DollarSign className="h-4 w-4" />;
      default: return defaultIcon;
    }
  };

  const renderMasterCard = (col: ExtendedColumnConfig) => (
       <div 
        key={col.id}
        className={cn(
            "flex items-center justify-between p-4 rounded-xl border transition-all duration-300",
            col.enabled !== false 
                ? "bg-card border-border/40 hover:border-primary/20 hover:shadow-sm" 
                : "bg-muted/10 border-border/20 opacity-60"
        )}
       >
          <div className="flex items-center gap-3">
             <div className={cn(
                 "p-2 rounded-lg",
                 col.enabled !== false ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
             )}>
                 {getFieldIcon(col.id, <Boxes className="h-4 w-4" />)}
             </div>
             <div>
                 <p className="text-sm font-bold text-foreground">
                    {col.label}
                 </p>
                 <p className="text-[10px] text-muted-foreground font-mono uppercase tracking-wider">#{col.id}</p>
             </div>
          </div>
          <div className="flex items-center gap-3">
            <Switch 
                checked={col.enabled !== false}
                onCheckedChange={(c) => handleToggle(col.id, 'enabled', c)}
                className="data-[state=checked]:bg-primary"
            />
          </div>
       </div>
  );



  return (
    <div className="flex flex-col flex-1 min-h-0 bg-transparent">
        <div className="flex items-center justify-between px-8 py-5 shrink-0 border-b border-border/40 bg-background/40 backdrop-blur-xl">
            <div>
                <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold mp-text-gradient tracking-tight">Personalização do Catálogo</h2>
                    {hasChanges && (
                        <span className="px-2 py-0.5 bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 text-[10px] font-bold uppercase rounded-md flex items-center gap-1 animate-pulse">
                            <AlertCircle className="h-3 w-3" /> Alterações Não Salvas
                        </span>
                    )}
                </div>
                <p className="text-sm text-muted-foreground mt-0.5">
                    Gerencie a hierarquia de campos, visualização e integrações.
                </p>
            </div>
            <div className="flex items-center gap-3">
                <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={handleReset}
                    className="text-muted-foreground hover:text-foreground text-xs font-bold uppercase tracking-wide h-9 px-4"
                >
                    <RotateCcw className="mr-2 h-4 w-4" />
                    Restaurar Padrão
                </Button>
                <Separator orientation="vertical" className="h-6 mx-1" />
                <Button 
                    onClick={handleSave} 
                    disabled={saving || !hasChanges} 
                    className={cn(
                        "font-bold shadow-md transition-all duration-300 h-9 px-6 text-xs uppercase tracking-wide",
                        hasChanges ? "bg-primary text-primary-foreground hover:bg-primary/90 shadow-primary/20 scale-105" : "bg-muted text-muted-foreground cursor-not-allowed"
                    )}
                >
                    {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                    {saving ? "Salvando..." : "Salvar Configurações"}
                </Button>
            </div>
        </div>

        <div className="flex-1 overflow-hidden flex flex-col">
            <Tabs value={activeTab || "master"} defaultValue="master" className="flex-1 flex flex-col">
                {!activeTab && (
                    <div className="px-8 pt-6 pb-2 border-b border-border/40 bg-background/20">
                        <TabsList className="bg-muted/20 p-1">
                            <TabsTrigger value="master" className="gap-2 px-4 py-2 text-xs font-bold uppercase tracking-wider">
                                <Database className="h-3.5 w-3.5" /> Campos do Sistema
                            </TabsTrigger>
                            <TabsTrigger value="table" className="gap-2 px-4 py-2 text-xs font-bold uppercase tracking-wider">
                                <Table className="h-3.5 w-3.5" /> Exibição Tabela
                            </TabsTrigger>
                            <TabsTrigger value="integration" className="gap-2 px-4 py-2 text-xs font-bold uppercase tracking-wider">
                                <Webhook className="h-3.5 w-3.5" /> Integração n8n
                            </TabsTrigger>
                        </TabsList>
                    </div>
                )}



                <div className="flex-1 overflow-hidden bg-background/30 flex flex-col min-h-0 relative">
                    <TabsContent value="master" className="absolute inset-0 m-0 data-[state=active]:flex flex-col min-h-0 overflow-hidden">
                        <ScrollArea className="flex-1 h-full w-full">
                            <div className="p-8 pb-32">
                                <div className="bg-primary/5 p-4 rounded-xl border border-primary/10 mb-6">
                                    <h3 className="text-sm font-bold text-primary flex items-center gap-2">
                                        <Database className="h-4 w-4" /> Campos do Sistema (Master)
                                    </h3>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        Os campos desativados aqui serão <strong>completamente removidos</strong> da visualização da tabela e das integrações. 
                                        Use isso para limpar o sistema de campos irrelevantes para sua empresa.
                                    </p>
                                </div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                     {columns.map(col => renderMasterCard(col))}
                                </div>
                            </div>
                        </ScrollArea>
                    </TabsContent>



                    <TabsContent value="table" className="absolute inset-0 m-0 data-[state=active]:flex flex-col min-h-0 overflow-hidden">
                        <ScrollArea className="flex-1 h-full w-full">
                             <div className="p-8 pb-32">
                                 <div className="bg-blue-500/5 p-4 rounded-xl border border-blue-500/10 mb-6 flex items-center justify-between">
                                    <div>
                                        <h3 className="text-sm font-bold text-blue-500 flex items-center gap-2">
                                            <Table className="h-4 w-4" /> Personalização da Tabela
                                        </h3>
                                        <p className="text-xs text-muted-foreground mt-1">
                                            Arraste para reordenar. Oculte colunas que você quer disponíveis no sistema mas invisíveis por padrão na tabela.
                                        </p>
                                    </div>
                                    <div className="text-xs font-mono text-muted-foreground bg-background px-2 py-1 rounded border">
                                        {columns.filter(c => c.enabled !== false).length} Campos Habilitados
                                    </div>
                                </div>

                                <DragDropContext onDragEnd={handleDragEndRobust}>
                                    <Droppable droppableId="columns">
                                        {(provided) => (
                                            <div 
                                                {...provided.droppableProps} 
                                                ref={provided.innerRef}
                                                className="grid grid-cols-1 gap-2"
                                            >
                                                {columns.filter(col => col.enabled !== false).map((col, index) => (
                                                    <Draggable key={col.id} draggableId={col.id} index={index}>
                                                        {(provided, snapshot) => (
                                                            <div
                                                                ref={provided.innerRef}
                                                                {...provided.draggableProps}
                                                                className={cn(
                                                                    "group flex items-center gap-3 p-2.5 rounded-xl border transition-all duration-300 relative overflow-hidden",
                                                                    snapshot.isDragging 
                                                                        ? "bg-background shadow-2xl border-primary/50 ring-2 ring-primary/20 z-50 scale-105 rotate-1" 
                                                                        : "bg-card/50 hover:bg-card border-border/40 hover:border-primary/20 hover:shadow-md",
                                                                    !col.visible && "opacity-60 grayscale-[0.3] bg-muted/20 border-border/20"
                                                                )}
                                                            >
                                                                <div 
                                                                    {...provided.dragHandleProps} 
                                                                    className={cn(
                                                                        "p-2 rounded-lg transition-colors cursor-grab active:cursor-grabbing",
                                                                        snapshot.isDragging ? "bg-primary/10 text-primary" : "bg-muted/40 text-muted-foreground/40 group-hover:text-primary/70 group-hover:bg-primary/5"
                                                                    )}
                                                                >
                                                                    <GripVertical className="h-4 w-4" />
                                                                </div>

                                                                <div className="flex items-center justify-center w-6 h-6 rounded-full bg-muted/30 text-[10px] font-mono text-muted-foreground font-bold border border-border/50">
                                                                    {index + 1}
                                                                </div>

                                                                <div className={cn(
                                                                    "p-2 rounded-lg transition-all duration-300",
                                                                    col.visible 
                                                                        ? "bg-primary/10 text-primary shadow-sm" 
                                                                        : "bg-muted text-muted-foreground"
                                                                )}>
                                                                    {getFieldIcon(col.id, <Boxes className="h-4 w-4" />)}
                                                                </div>

                                                                <div className="flex-1 min-w-0 flex flex-col justify-center">
                                                                    <div className="flex items-baseline gap-2">
                                                                        <p className={cn(
                                                                            "text-sm font-bold truncate transition-colors",
                                                                            col.visible ? "text-foreground" : "text-muted-foreground"
                                                                        )}>
                                                                            {col.alias || (typeof col.label === 'string' ? col.label : col.id)}
                                                                        </p>
                                                                        <span className="text-[9px] text-muted-foreground/50 font-mono hidden sm:inline-block">#{col.id}</span>
                                                                    </div>
                                                                </div>

                                                                <div className="flex items-center gap-3 ml-2">
                                                                    {col.required && (
                                                                        <div className="hidden sm:flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-500">
                                                                            <span className="w-1 h-1 rounded-full bg-amber-500 animate-pulse" />
                                                                            <span className="text-[9px] font-bold uppercase tracking-wider">Obrigatório</span>
                                                                        </div>
                                                                    )}

                                                                    <Popover>
                                                                        <PopoverTrigger asChild>
                                                                            <Button variant="ghost" size="icon" className="h-7 w-7 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all rounded-lg mr-1">
                                                                                <Settings2 className="h-4 w-4" />
                                                                            </Button>
                                                                        </PopoverTrigger>
                                                                        <PopoverContent className="w-80 p-0 shadow-xl border-border/50 bg-background/95 backdrop-blur-xl" align="end" sideOffset={5}>
                                                                            <div className="p-3 border-b border-border/40 bg-muted/20 flex items-center gap-2">
                                                                                <div className="p-1.5 bg-primary/10 rounded-md text-primary">
                                                                                    <Settings2 className="h-3.5 w-3.5" />
                                                                                </div>
                                                                                <div>
                                                                                    <h4 className="font-bold text-xs">Configurar Coluna</h4>
                                                                                    <p className="text-[10px] text-muted-foreground font-mono">{typeof col.label === 'string' ? col.label : col.id}</p>
                                                                                </div>
                                                                            </div>
                                                                            <div className="p-4 space-y-4">
                                                                                <div className="space-y-1.5">
                                                                                    <Label className="text-[10px] font-bold uppercase text-muted-foreground">Nome de Exibição (Alias)</Label>
                                                                                    <Input 
                                                                                        value={col.alias || ''} 
                                                                                        onChange={(e) => handleAliasChange(col.id, e.target.value)} 
                                                                                        placeholder={typeof col.label === 'string' ? col.label : col.id}
                                                                                        className="h-8 text-xs bg-muted/20"
                                                                                    />
                                                                                </div>

                                                                                <Separator className="bg-border/40" />

                                                                                <Tabs defaultValue="header" className="w-full">
                                                                                    <div className="flex items-center justify-between mb-3">
                                                                                         <span className="text-[10px] font-bold uppercase text-muted-foreground">Estilização</span>
                                                                                         <TabsList className="h-6 p-0.5 bg-muted/40 gap-0.5 rounded-md">
                                                                                            <TabsTrigger value="header" className="h-5 text-[10px] px-2 rounded-sm data-[state=active]:bg-background data-[state=active]:shadow-sm">Cabeçalho</TabsTrigger>
                                                                                            <TabsTrigger value="cell" className="h-5 text-[10px] px-2 rounded-sm data-[state=active]:bg-background data-[state=active]:shadow-sm">Linhas</TabsTrigger>
                                                                                        </TabsList>
                                                                                    </div>
                                                                                    
                                                                                    <TabsContent value="header" className="space-y-4 mt-0">
                                                                                        {renderStyleControls(col.id, 'header', col.headerStyle)}
                                                                                    </TabsContent>

                                                                                    <TabsContent value="cell" className="space-y-4 mt-0">
                                                                                        {renderStyleControls(col.id, 'cell', col.cellStyle)}
                                                                                    </TabsContent>
                                                                                </Tabs>
                                                                            </div>
                                                                        </PopoverContent>
                                                                    </Popover>

                                                                    <Tooltip>
                                                                        <TooltipTrigger asChild>
                                                                            <div className="flex items-center gap-2 px-2 py-1 bg-background/50 rounded-lg border border-border/30 group-hover:border-border/60 transition-colors">
                                                                                <Switch 
                                                                                    checked={col.visible}
                                                                                    onCheckedChange={(c) => handleToggle(col.id, 'visible', c)}
                                                                                    className="scale-[0.7] data-[state=checked]:bg-primary"
                                                                                />
                                                                                <span className={cn(
                                                                                    "text-[9px] font-bold uppercase tracking-wider min-w-[40px] text-center",
                                                                                    col.visible ? "text-primary" : "text-muted-foreground/60"
                                                                                )}>
                                                                                    {col.visible ? "Visível" : "Oculto"}
                                                                                </span>
                                                                            </div>
                                                                        </TooltipTrigger>
                                                                        <TooltipContent side="left">
                                                                            <p className="font-bold">Visibilidade da Coluna</p>
                                                                            <p className="text-xs text-muted-foreground">Ative para exibir na tabela</p>
                                                                        </TooltipContent>
                                                                    </Tooltip>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </Draggable>
                                                ))}
                                                {provided.placeholder}
                                            </div>
                                        )}
                                    </Droppable>
                                </DragDropContext>
                             </div>
                        </ScrollArea>
                    </TabsContent>

                    <TabsContent value="integration" className="absolute inset-0 m-0 data-[state=active]:flex flex-col min-h-0 overflow-hidden">
                        <ScrollArea className="flex-1 h-full w-full">
                             <div className="p-8 pb-32">
                                 <div className="bg-purple-500/5 p-4 rounded-xl border border-purple-500/10 mb-6">
                                    <h3 className="text-sm font-bold text-purple-500 flex items-center gap-2">
                                        <Webhook className="h-4 w-4" /> Integração n8n e Webhooks
                                    </h3>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        Configure quais campos serão enviados nos payloads de integração. 
                                        Você pode renomear a chave (label) que será enviada no JSON para facilitar o mapeamento.
                                    </p>
                                    <div className="text-xs font-mono text-muted-foreground bg-background px-2 py-1 rounded border mt-2 w-fit">
                                        {columns.filter(c => c.n8n_export).length} Campos Exportados
                                    </div>
                                </div>

                                <div className="space-y-8">
                                    {FIELD_GROUPS.map(group => {
                                        const groupColumns = columns.filter(c => c.enabled !== false && group.items.includes(c.id));
                                        if (groupColumns.length === 0) return null;

                                        return (
                                            <div key={group.id} className="space-y-3">
                                                <div className="flex items-center gap-2 pb-2 border-b border-border/50">
                                                    <group.icon className="h-4 w-4 text-muted-foreground" />
                                                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{group.label}</h4>
                                                </div>
                                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                                    {groupColumns.map(col => (
                                                        <div key={col.id} className={cn(
                                                            "p-4 rounded-xl border transition-all duration-300",
                                                            col.n8n_export 
                                                                ? "bg-purple-500/5 border-purple-500/20 shadow-sm" 
                                                                : "bg-card border-border/40 hover:border-purple-500/10"
                                                        )}>
                                                            <div className="flex items-center justify-between mb-3">
                                                                <div className="flex items-center gap-2">
                                                                    <div className={cn("p-1.5 rounded-md", col.n8n_export ? "bg-purple-500/10 text-purple-600" : "bg-muted text-muted-foreground")}>
                                                                        <Webhook className="h-3.5 w-3.5" />
                                                                    </div>
                                                                    <span className="text-sm font-medium">{col.label}</span>
                                                                </div>
                                                                <Switch 
                                                                    checked={col.n8n_export}
                                                                    onCheckedChange={(checked) => {
                                                                        setColumns(prev => prev.map(c => c.id === col.id ? { ...c, n8n_export: checked } : c));
                                                                        setHasChanges(true);
                                                                    }}
                                                                    className="data-[state=checked]:bg-purple-500"
                                                                />
                                                            </div>
                                                            
                                                            {col.n8n_export && (
                                                                <div className="space-y-1.5 animate-in fade-in slide-in-from-top-1 duration-200">
                                                                    <Label className="text-[10px] uppercase text-muted-foreground font-bold tracking-wider">Chave JSON (Export Label)</Label>
                                                                    <div className="relative">
                                                                        <Input 
                                                                            value={col.exportLabel || ''} 
                                                                            onChange={(e) => {
                                                                                setColumns(prev => prev.map(c => c.id === col.id ? { ...c, exportLabel: e.target.value } : c));
                                                                                setHasChanges(true);
                                                                            }}
                                                                            className="h-8 text-xs font-mono bg-background/50 border-purple-500/20 focus-visible:ring-purple-500/30"
                                                                            placeholder={col.alias || col.id}
                                                                        />
                                                                        <div className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground/50 pointer-events-none">
                                                                            Should match n8n
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                             </div>
                        </ScrollArea>
                    </TabsContent>
                </div>
            </Tabs>
        </div>
    </div>
  );
}
