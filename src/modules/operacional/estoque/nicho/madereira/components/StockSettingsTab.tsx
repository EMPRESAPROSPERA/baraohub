
import { useState, useEffect } from "react";
import { Button } from "@/core/ui/library/button";
import { Switch } from "@/core/ui/library/switch";
import { Label } from "@/core/ui/library/label";
import { Input } from "@/core/ui/library/input";
import { Card, CardContent } from "@/core/ui/library/card";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Separator } from "@/core/ui/library/separator";
import { 
    Loader2, 
    Save, 
    LayoutTemplate, 
    Ruler, 
    DollarSign, 
    Tags, 
    RotateCcw,
    Eye,
    EyeOff,
    Type,
    AlertCircle,
    Boxes,
    ChevronDown
} from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/core/ui/library/accordion";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/core/ui/library/tooltip";
import { supabase } from "@/integrations/supabase/client";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { toast } from "sonner";
import { FULL_CATALOG_COLUMNS as DEFAULT_COLUMNS } from "@/modules/operacional/catalogo/nicho/madereira/constants/column-defaults";
import { ModuleColumnConfig as ColumnConfig } from "@/core/ui/Layout/module-ui";
import { cn } from "@/core/ui/utils";

interface StockSettingsTabProps {
  onSettingsChange?: () => void;
}

export function StockSettingsTab({ onSettingsChange }: StockSettingsTabProps) {
  const { data: companyData, isRealSuperAdmin } = useCompanyScope();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [columns, setColumns] = useState<ColumnConfig[]>(DEFAULT_COLUMNS);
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
          .single();

        if (data?.settings?.columns) {
           const savedCols = data.settings.columns as ColumnConfig[];
           const mergedColumns = DEFAULT_COLUMNS.map(defCol => {
               const saved = savedCols.find(s => s.id === defCol.id);
               if (saved) {
                   return { 
                       ...defCol, 
                       visible: saved.visible, 
                       width: saved.width || defCol.width,
                       alias: saved.alias || defCol.alias,
                       required: saved.required ?? defCol.required
                    };
               }
               return defCol;
           });
           setColumns(mergedColumns);
        }
      } catch (err) {
        console.error("Unexpected error loading settings:", err);
      } finally {
        setLoading(false);
      }
    }

    loadSettings();
  }, [companyData.companyId]);

  const handleToggle = (id: string, key: 'visible' | 'required', checked: boolean) => {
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

  const handleReset = () => {
      setColumns(DEFAULT_COLUMNS);
      setHasChanges(true);
      toast.info("Configurações restauradas para o padrão. Lembre-se de salvar.");
  };

  const handleSave = async () => {
    if (!companyData.companyId) return;

    try {
      setSaving(true);
      
      const payload = {
        columns: columns.map(c => ({ 
            id: c.id, 
            visible: c.visible, 
            width: c.width,
            alias: c.alias,
            required: c.required
        }))
      };

      const { error } = await supabase
        .from('mod_stock_field_settings')
        .upsert({ 
            hub_company_id: companyData.companyId,
            settings: payload 
        }, { onConflict: 'hub_company_id' });

      if (error) throw error;

      toast.success("Configurações salvas com sucesso!");
      setHasChanges(false);
      
      if (onSettingsChange) {
          onSettingsChange();
      }
      
      window.dispatchEvent(new CustomEvent('stock-settings-updated'));
      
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

  // Field Categorization Map (Matching WebhookSettingsCard structure)
  const FIELD_CATEGORIES: Record<string, string> = {
      'sku': 'IDENTIFICATION',
      'name': 'IDENTIFICATION',
      'description': 'IDENTIFICATION',
      'category': 'IDENTIFICATION',
      'supplier_code': 'IDENTIFICATION',
      'ncm': 'IDENTIFICATION',
      'unit_of_measure': 'IDENTIFICATION',
      'current_quantity': 'IDENTIFICATION',
      'id': 'IDENTIFICATION', // Usually hidden but belongs here

      'dims': 'DIMENSIONS',
      'length': 'DIMENSIONS',
      'width': 'DIMENSIONS',
      'height': 'DIMENSIONS',
      'material': 'DIMENSIONS', // Matches 'Essence' in Webhook
      'processing_type': 'DIMENSIONS', 
      
      'costPrice': 'PRICING',
      'sellPrice': 'PRICING',
      'planing_surcharge_percent': 'PRICING',

      'tags': 'EXTRAS',
      'actions': 'EXTRAS'
  };

  // Group fields based on the map
  const mainFields = columns.filter(c => FIELD_CATEGORIES[c.id] === 'IDENTIFICATION' || !FIELD_CATEGORIES[c.id] && c.id !== 'actions'); // Default to Ident if unknown
  const dimensionFields = columns.filter(c => FIELD_CATEGORIES[c.id] === 'DIMENSIONS');
  const pricingFields = columns.filter(c => FIELD_CATEGORIES[c.id] === 'PRICING');
  // Extras handles explicitly 'EXTRAS' or 'actions' (though actions is typically excluded)
  const extraFields = columns.filter(c => FIELD_CATEGORIES[c.id] === 'EXTRAS');

  const getFieldIcon = (id: string, defaultIcon: any) => {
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


  const renderFieldCard = (col: ColumnConfig, colorTheme: 'blue' | 'purple' | 'emerald' | 'amber') => {
        const themeColor = {
            blue: 'text-blue-500 bg-blue-500/10 border-blue-200/20',
            purple: 'text-purple-500 bg-purple-500/10 border-purple-200/20',
            emerald: 'text-emerald-500 bg-emerald-500/10 border-emerald-200/20',
            amber: 'text-amber-500 bg-amber-500/10 border-amber-200/20',
        }[colorTheme];

        return (
            <div 
                key={col.id} 
                className={cn(
                    "flex flex-col rounded-xl border border-border/40 bg-background/40 hover:bg-background/60 hover:border-primary/30 transition-all duration-300 group/item relative overflow-hidden",
                    col.visible ? "opacity-100 shadow-sm" : "opacity-60 grayscale-[0.5]"
                )}
            >
                {/* Item Glow Background */}
                <div className="absolute -right-4 -top-4 w-12 h-12 bg-primary/5 rounded-full blur-2xl group-hover/item:bg-primary/10 transition-all" />

                <div className="p-4 flex flex-col flex-1">
                    <div className="flex items-start justify-between mb-4 relative z-10">
                        <div className="flex items-center gap-3">
                            <div className={cn(
                                "p-2 rounded-lg transition-all duration-300",
                                col.visible ? themeColor : "bg-muted text-muted-foreground"
                            )}>
                                {getFieldIcon(col.id, <Boxes className="h-4 w-4" />)}
                            </div>
                            <div className="flex flex-col min-w-0">
                                <Label 
                                    htmlFor={`toggle-${col.id}`} 
                                    className="cursor-pointer text-xs font-bold text-foreground group-hover/item:text-primary transition-colors block truncate"
                                    title={typeof col.label === 'string' ? col.label : col.id}
                                >
                                    {col.alias || (typeof col.label === 'string' ? col.label : col.id)}
                                    {col.required && <span className="text-destructive font-black text-xs ml-1" title="Obrigatório">*</span>}
                                </Label>
                                <span className="text-[9px] text-muted-foreground/60 font-mono tracking-tighter truncate">
                                    #{col.id.toUpperCase()}
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Switch 
                                        id={`visible-${col.id}`} 
                                        checked={col.visible}
                                        onCheckedChange={(c) => handleToggle(col.id, 'visible', c)}
                                        className="data-[state=checked]:bg-primary scale-[0.7]"
                                    />
                                </TooltipTrigger>
                                <TooltipContent side="top">Visibilidade</TooltipContent>
                            </Tooltip>
                        </div>
                    </div>

                    <div className="space-y-3 relative z-10 mt-auto">
                        <div className="relative">
                            <Type className="absolute left-2.5 top-2 h-3 w-3 text-muted-foreground/40" />
                            <Input 
                                placeholder="Apelido visual..." 
                                value={col.alias || ''}
                                onChange={(e) => handleAliasChange(col.id, e.target.value)}
                                className="h-7 pl-8 text-[11px] bg-background/40 border-border/20 focus:border-primary/40 focus:bg-background/60 transition-all rounded-md"
                            />
                        </div>
                    </div>
                </div>

                {/* Bottom Bar matching WebhookSettingsCard */}
                <div className="flex justify-between items-center px-4 py-2 bg-muted/20 border-t border-border/20 mt-auto">
                    <div className="flex items-center gap-2">
                         <Switch 
                            id={`required-${col.id}`} 
                            checked={!!col.required}
                            onCheckedChange={(c) => handleToggle(col.id, 'required', c)}
                            className="data-[state=checked]:bg-amber-500 scale-[0.6]"
                        />
                        <Label htmlFor={`required-${col.id}`} className="text-[9px] font-bold text-muted-foreground uppercase cursor-pointer tracking-wider">
                            Obrigatório
                        </Label>
                    </div>
                    
                    <div className={cn(
                         "text-[9px] font-bold uppercase tracking-wider",
                         col.visible ? "text-primary/70" : "text-muted-foreground/50"
                    )}>
                        {col.visible ? 'Ativado' : 'Inativo'}
                    </div>
                </div>
            </div>
      );
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] bg-transparent">
        {/* Header removed from here as it likely persists in layout, or if needed keep it but remove sticky/fixed aspects if they conflict */}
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
                    Defina nomes personalizados, campos obrigatórios e visibilidade para o catálogo.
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

        <ScrollArea className="flex-1">
            <div className="p-8">
                <Accordion type="multiple" defaultValue={['ident', 'dims', 'pricing']} className="space-y-4">
                    
                    {/* Identificação */}
                    <AccordionItem value="ident" className="border-border/40 px-0 border rounded-xl overflow-hidden shadow-sm">
                        <AccordionTrigger className="px-6 py-4 bg-blue-500/5 hover:bg-blue-500/10 shrink-0">
                            <div className="flex items-center gap-2">
                                <div className="p-1 rounded bg-blue-500/10 text-blue-500"><LayoutTemplate className="h-3.5 w-3.5" /></div>
                                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors">Identificação do Item</h4>
                            </div>
                        </AccordionTrigger>
                        <AccordionContent className="px-6 py-6 bg-blue-500/5 border-t border-border/40">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {mainFields.map(field => renderFieldCard(field, 'blue'))}
                            </div>
                        </AccordionContent>
                    </AccordionItem>
        
                    {/* Dimensões */}
                    <AccordionItem value="dims" className="border-border/40 px-0 border rounded-xl overflow-hidden shadow-sm">
                        <AccordionTrigger className="px-6 py-4 bg-purple-500/5 hover:bg-purple-500/10 shrink-0">
                            <div className="flex items-center gap-2">
                                <div className="p-1 rounded bg-purple-500/10 text-purple-500"><Ruler className="h-3.5 w-3.5" /></div>
                                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors">Dimensões & Física</h4>
                            </div>
                        </AccordionTrigger>
                        <AccordionContent className="px-6 py-6 bg-purple-500/5 border-t border-border/40">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {dimensionFields.map(field => renderFieldCard(field, 'purple'))}
                            </div>
                        </AccordionContent>
                    </AccordionItem>
        
                    {/* Financeiro */}
                    <AccordionItem value="pricing" className="border-border/40 px-0 border rounded-xl overflow-hidden shadow-sm">
                        <AccordionTrigger className="px-6 py-4 bg-emerald-500/5 hover:bg-emerald-500/10 shrink-0">
                            <div className="flex items-center gap-2">
                                <div className="p-1 rounded bg-emerald-500/10 text-emerald-500"><DollarSign className="h-3.5 w-3.5" /></div>
                                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors">Financeiro & Precificação</h4>
                            </div>
                        </AccordionTrigger>
                        <AccordionContent className="px-6 py-6 bg-emerald-500/5 border-t border-border/40">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {pricingFields.map(field => renderFieldCard(field, 'emerald'))}
                            </div>
                        </AccordionContent>
                    </AccordionItem>
        
                    {/* Extras */}
                    <AccordionItem value="extras" className="border-border/40 px-0 border rounded-xl overflow-hidden shadow-sm">
                        <AccordionTrigger className="px-6 py-4 bg-amber-500/5 hover:bg-amber-500/10 shrink-0">
                            <div className="flex items-center gap-2">
                                <div className="p-1 rounded bg-amber-500/10 text-amber-500"><Tags className="h-3.5 w-3.5" /></div>
                                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors">Mapeamento & Extras</h4>
                            </div>
                        </AccordionTrigger>
                        <AccordionContent className="px-6 py-6 bg-amber-500/5 border-t border-border/40">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {extraFields.map(field => renderFieldCard(field, 'amber'))}
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>
                {/* Bottom Padding */}
                <div className="h-24" />
            </div>
        </ScrollArea>
    </div>
  );
}
