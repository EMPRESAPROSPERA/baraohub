
import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { cn } from "@/core/ui/utils";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { TABLES } from "@/core/utils/supabase-tables";
import { Badge } from "@/core/ui/library/badge";
import { Switch } from "@/core/ui/library/switch";
import { RadioGroup, RadioGroupItem } from "@/core/ui/library/radio-group";
import { AlertCircle, Pencil, Plus, X } from "lucide-react";
import { stockRepository } from "@/modules/operacional/estoque/nicho/madereira/repositories/StockRepository";
import { PRODUCT_PROCESSING_TYPES, ProductProcessingType } from "@/modules/operacional/estoque/nicho/madereira/types/product-processing.types";
import { useMadeirasParaDof } from "@/modules/operacional/estoque/nicho/madereira/hooks/useMadeirasParaDof";
import { WallFooter, WallSection } from "@/core/ui/Layout/WallFormLayout";
import { useMadeirasTrabalhamos } from "@/modules/operacional/estoque/nicho/madereira/hooks/useMadeirasTrabalhamos";
import { ModuleColumnConfig as ColumnConfig } from "@/core/ui/Layout/module-ui";
import { getDimensionConfig } from "../utils/dimension-utils";
import { NOMINAL_PVC_SIZES, UnitSystem, getNominalLabel } from "@/core/utils/unit-conversion";
import { ProductVariationsManager } from "./ProductVariationsManager";
import { useDimensionConfiguration } from "../hooks/useDimensionConfiguration";

export interface CatalogFormProps {
  isOpen: boolean;
  onClose: () => void;
  editingProduct?: unknown;
  currentCompanyId: string | null | undefined;
  currentCompanyCode?: string | null;
  onCancel?: () => void;
  title?: string;
  productType?: string;
  visibleTabs?: readonly string[];
  requiredFields?: readonly string[];
  visibleFields?: readonly string[];
  defaultValues?: unknown;
}

export const CatalogForm = ({ isOpen, onClose, editingProduct, currentCompanyId, currentCompanyCode }: CatalogFormProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: companyData } = useCompanyScope();

  // Fetch field configurations
  const { data: fieldSettings } = useQuery({
    queryKey: ['stock-field-settings', currentCompanyId],
    queryFn: async () => {
        if(!currentCompanyId) return null;
        const { data } = await supabase
            .from('mod_stock_field_settings')
            .select('settings')
            .eq('hub_company_id', currentCompanyId)
            .single();
        return data?.settings?.columns as ColumnConfig[] || null;
    },
    enabled: !!currentCompanyId && isOpen
  });

  const getFieldConfig = (id: string) => {
      const config = fieldSettings?.find(c => c.id === id);
      return config || { visible: true, label: '', alias: '', required: false };
  };

  const renderLabel = (id: string, defaultLabel: string) => {
      const config = getFieldConfig(id);
      const labelText = config.alias || defaultLabel;
      return (
          <Label className="flex items-center gap-1 h-5 text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {labelText}
              {config.required && <span className="text-destructive font-bold">*</span>}
          </Label>
      );
  };

  const { data: madeirasParaDof = [] } = useMadeirasParaDof();
  const { data: madeirasTrabalhamos = [] } = useMadeirasTrabalhamos();
  const [formData, setFormData] = useState({
    name: "",
    sku: "",
    categoryId: "",
    description: "",
    sale_price: "",
    cost_price: "",
    material: "",
    madeira_id: "",
    unit_of_measure: "un",
    height: "",
    width: "",
    length: "",
    ncm: "",
    supplier_code: "",
    is_active: true,
    planing_surcharge_percent: "",
    qr_code: "",
    is_wood: false,
    dof_required: false,
    inventory_type: "UNITARY", // Default to Unitary
    // New Fields (Safe Mode)
    weight_kg: "",
    volume_l: "",
    sales_unit_id: "",
    stock_unit_id: "",
    // Phase 4: Length Logic
    length_type: "FIXED" as "FIXED" | "MULTIPLE" | "FREE",
    variation_lengths: [] as number[],
  });

  const madeirasExibicao = formData.dof_required 
    ? madeirasParaDof 
    : madeirasTrabalhamos.filter(m => !m.mostrar_no_dof);

  const [tags, setTags] = useState<string[]>([]);
  const [currentTag, setCurrentTag] = useState("");
  const [categoryPath, setCategoryPath] = useState<string[]>([]);

  const generateAutoSKU = () => {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.random().toString(36).substr(2, 4).toUpperCase();
    const prefix = currentCompanyCode === 'MAD' ? 'MAD' : 
                   currentCompanyCode === 'MOV' ? 'MOV' : 'PROD';
    return `${prefix}-${timestamp}-${random}`;
  };


  const { data: allCategories = [] } = useQuery({
    queryKey: ['categories', currentCompanyId],
    queryFn: async () => {
        if(!currentCompanyId) return [];
        const { data } = await supabase
            .from(TABLES.CATEGORIES)
            .select('*')
            .eq('hub_company_id', currentCompanyId)
            .eq('is_active', true);
        return data || [];
    },
    enabled: !!currentCompanyId
  });

  // Fetch Schemas (Always active)
  const { data: dynamicSchemas = [] } = useQuery({
    queryKey: ['dimension-schemas', currentCompanyId],
    queryFn: async () => {
      if (!currentCompanyId) return [];
      const { data } = await supabase
        .from(TABLES.CATALOG_DIMENSION_SCHEMAS)
        .select('*')
        .eq('hub_company_id', currentCompanyId)
        .eq('is_active', true);
      return data || [];
    },
    enabled: !!currentCompanyId && isOpen
  });

  // Fetch Units with Schema Linkage
  const { data: globalUnits = [] } = useQuery({
    queryKey: ['core-units-with-schema'],
    queryFn: async () => {
        const { data } = await supabase
            .from(TABLES.CORE_UNITS)
            .select(`
                *,
                dimension_schema:dimension_schema_id (
                    id,
                    name,
                    schema_type
                )
            `)
            .order('sort_order');
        return data || [];
    },
    enabled: isOpen
  });

  // Phase 4.5: Use centralized Dimension Configuration Hook
  const { schemaId: dimensionSchema, source: schemaSource } = useDimensionConfiguration({
    categoryId: categoryPath.length > 0 ? categoryPath[categoryPath.length - 1] : undefined,
    materialId: undefined, // Future: pass material ID if we implement material-level overrides
    unitId: formData.unit_of_measure,
    categories: allCategories,
    units: globalUnits,
    materials: [] 
  });

  const { data: existingLengths = [] } = useQuery({
      queryKey: ['product-lengths', editingProduct?.id],
      queryFn: async () => {
          if (!editingProduct?.id) return [];
          const { data } = await supabase
              .from('product_variation_lengths')
              .select('length')
              .eq('product_id', editingProduct.id)
              .order('length');
          return data?.map(d => Number(d.length)) || [];
      },
      enabled: !!editingProduct?.id && isOpen
  });

  // const dimensionSchema = resolveDimensionSchema(); // Replaced by hook
  const currentSchema = dynamicSchemas.find((s: unknown) => s.id === dimensionSchema || s.name?.toLowerCase() === dimensionSchema.toLowerCase());

  const dimConfig = getDimensionConfig(dimensionSchema, dynamicSchemas);
  const [pipeUnit, setPipeUnit] = useState<UnitSystem>('pol');
  const [inputUnit, setInputUnit] = useState<'mm' | 'cm' | 'm'>('mm');

  const getUnitFactor = (unit: 'mm' | 'cm' | 'm') => {
      switch(unit) {
          case 'cm': return 10;
          case 'm': return 1000;
          default: return 1;
      }
  };

  const handleAddTag = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && currentTag.trim()) {
        e.preventDefault();
        if (!tags.includes(currentTag.trim())) {
            setTags([...tags, currentTag.trim()]);
        }
        setCurrentTag("");
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(t => t !== tagToRemove));
  };

  useEffect(() => {
    if (editingProduct && isOpen) {
      setFormData({
        name: editingProduct.name || "",
        sku: editingProduct.sku || "",
        categoryId: editingProduct.category_id || "",
        description: editingProduct.description || "",
        sale_price: editingProduct.sellPrice?.toString() || "",
        cost_price: editingProduct.costPrice?.toString() || "",
        material: editingProduct.material || "",
        madeira_id: editingProduct.species_id || editingProduct.madeira_id || "", 
        unit_of_measure: editingProduct.unit_of_measure || "un",
        height: editingProduct.height?.toString() || "",
        width: editingProduct.width?.toString() || "",
        length: editingProduct.length?.toString() || "",
        ncm: editingProduct.ncm || "",
        supplier_code: editingProduct.supplier_code || "",
        is_active: editingProduct.is_active ?? true,
        planing_surcharge_percent: editingProduct.planing_surcharge_percent?.toString() || "",
        qr_code: editingProduct.qr_code || editingProduct.sku || "",
        is_wood: editingProduct.is_wood ?? false,
        dof_required: editingProduct.dof_required ?? false,

        inventory_type: editingProduct.inventory_type || (editingProduct.is_wood ? "DIMENSIONAL" : "UNITARY"),
        weight_kg: editingProduct.weight_kg?.toString() || "",
        volume_l: editingProduct.volume_l?.toString() || "",
        sales_unit_id: editingProduct.sales_unit_id || "",
        stock_unit_id: editingProduct.stock_unit_id || editingProduct.unit_of_measure || "", // Fallback to old uom
        length_type: (existingLengths && existingLengths.length > 0) ? "MULTIPLE" 
                     : (editingProduct.length && editingProduct.length > 0) ? "FIXED" 
                     : "FREE",
        variation_lengths: existingLengths || []
      });
      setTags(editingProduct.tags || []);
      
      // Reconstruct Category Path (Leaf -> Root)
      if (editingProduct.category_id && allCategories.length > 0) {
        const path: string[] = [];
        let currentId = editingProduct.category_id;
        let safetyCounter = 0;
        
        while (currentId && safetyCounter < 10) {
            path.unshift(currentId);
            const parent = allCategories.find((c: unknown) => c.id === currentId);
            currentId = parent ? parent.parent_id : null;
            safetyCounter++;
        }
        setCategoryPath(path);
      }
    } else if (isOpen) {
      const autoSKU = generateAutoSKU();
      setFormData({
         name: "", sku: autoSKU, categoryId: "", description: "",
         sale_price: "", cost_price: "",
         material: "", madeira_id: "", unit_of_measure: "un",
         height: "", width: "", length: "",
         ncm: "", supplier_code: "",
         is_active: true, planing_surcharge_percent: "",
         qr_code: autoSKU,
         is_wood: false,
         dof_required: false,
         inventory_type: "UNITARY",
         weight_kg: "", volume_l: "", sales_unit_id: "", stock_unit_id: "",
         length_type: "FIXED",
         variation_lengths: []
      });
      setCategoryPath([]);
    }
  }, [editingProduct, isOpen, allCategories, existingLengths]);

  const handleCategoryChange = (val: string, level: number) => {
    let newPath: string[];
    if (val === "none") {
        newPath = categoryPath.slice(0, level);
        setCategoryPath(newPath);
    } else {
        newPath = [...categoryPath.slice(0, level), val];
        setCategoryPath(newPath);

        // UX Enhancement: Auto-suggest Unit based on Category Schema
        const selectedCategory = allCategories.find((c: unknown) => c.id === val);
        if (selectedCategory && selectedCategory.dimension_schema_id) {
             // Find a unit that matches this schema
             const suggestedUnit = globalUnits.find((u: unknown) => u.dimension_schema_id === selectedCategory.dimension_schema_id);
             
             if (suggestedUnit) {
                 setFormData(prev => {
                     // Only auto-switch if the current unit is generic (un) or empty
                     // OR if the user is explicitly digging deeper into categories (strong intent)
                     const currentUnit = prev.unit_of_measure;
                     const isGeneric = !currentUnit || currentUnit === 'un';
                     
                     if (isGeneric || level === 0) { // Auto-switch on Macro Category change or if generic
                         let newType = prev.inventory_type;
                         if (['m3', 'm'].includes(suggestedUnit.code)) newType = 'DIMENSIONAL';
                         if (['un', 'kg', 'l', 'pc', 'jg'].includes(suggestedUnit.code)) newType = 'UNITARY';

                         return {
                             ...prev,
                             unit_of_measure: suggestedUnit.code,
                             stock_unit_id: suggestedUnit.code,
                             sales_unit_id: prev.sales_unit_id === 'un' ? suggestedUnit.code : prev.sales_unit_id,
                             inventory_type: newType
                         };
                     }
                     return prev;
                 });
             }
        }
    }
  };

  const upsertMutation = useMutation({
    mutationFn: async (data: unknown) => {
      if (!currentCompanyId) throw new Error("Empresa não definida");
      
      const prepareData = {
          ...data,
          planing_surcharge_percent: data.planing_surcharge_percent ? parseFloat(data.planing_surcharge_percent) : 0,
          qr_code: data.sku,
          tags,
          category_id: categoryPath.length > 0 ? categoryPath[categoryPath.length - 1] : null,
          species_id: (data.madeira_id === "none" || !data.madeira_id || !data.is_wood) ? null : data.madeira_id,
          madeira_id: undefined, // Remove legacy field to avoid confusion/errors
          inventory_type: data.inventory_type,
          // Governance Rule: If Dimensional, force length to null (logic applies to width/thickness vs length)
          // Phase 4: Respect Length Type
          length: (data.length_type === 'FIXED' && data.length) ? parseFloat(data.length) : null,
          // New Fields
          weight_kg: data.weight_kg ? parseFloat(data.weight_kg) : null,
          volume_l: data.volume_l ? parseFloat(data.volume_l) : null,
          sales_unit_id: data.sales_unit_id || null,
          stock_unit_id: data.stock_unit_id || data.unit_of_measure || null, // Ensure at least one unit is saved
      };

      const result = await stockRepository.upsertProduct(currentCompanyId, prepareData, editingProduct?.id);
      
      // Phase 4: Save Variation Lengths (Safe Mode - Frontend Only)
      if (result && (data.length_type === 'MULTIPLE' || data.variation_lengths.length > 0)) {
           const productId = result.id || editingProduct?.id;
           if (productId) {
               // Clear old
               await supabase.from('product_variation_lengths').delete().eq('product_id', productId);
               
               // Insert new if MULTIPLE
               if (data.length_type === 'MULTIPLE' && data.variation_lengths.length > 0) {
                   const rows = data.variation_lengths.map((l: number) => ({
                       product_id: productId,
                       length: l
                   }));
                   await supabase.from('product_variation_lengths').insert(rows);
               }
           }
      }

      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['catalog-items'] });
      toast({ title: "Sucesso", description: "Produto salvo com sucesso." });
      onClose();
    },
    onError: (err: unknown) => {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    upsertMutation.mutate(formData);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent 
        className="max-w-[95vw] w-full h-[95vh] flex flex-col p-0 gap-0 bg-background overflow-hidden"
        onInteractOutside={(e) => e.preventDefault()}
      >
        <Tabs defaultValue="geral" className="flex flex-col h-full">
        <DialogHeader className="px-6 py-4 border-b flex-shrink-0 bg-background z-10 shadow-sm">
          <DialogTitle className="text-xl font-bold flex items-center gap-2">
            {editingProduct ? (
                <>
                    <div className="bg-primary/10 p-1.5 rounded-md">
                        <Pencil className="h-5 w-5 text-primary" /> 
                    </div>
                    <span className="flex flex-col gap-0.5">
                        <span>Editar Produto</span>
                        <span className="text-sm text-muted-foreground font-normal leading-none">{editingProduct.name}</span>
                    </span>
                </>
            ) : (
                <>
                    <div className="bg-primary/10 p-1.5 rounded-md">
                        <Plus className="h-5 w-5 text-primary" />
                    </div>
                    <span>Novo Produto</span>
                </>
            )}
          </DialogTitle>
           <DialogDescription className="text-xs text-muted-foreground hidden sm:block">
                Preencha os dados do item. Campos com * são obrigatórios.
           </DialogDescription>
           <div className="mt-4">
                <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="geral">Geral</TabsTrigger>
                    {formData.is_wood ? (
                        <TabsTrigger value="variacoes">Essências & Precificação</TabsTrigger>
                    ) : (
                        <TabsTrigger value="dimensoes">Dimensões & Logística</TabsTrigger>
                    )}
                    <TabsTrigger value="fiscal">Fiscal & Compras</TabsTrigger>
                </TabsList>
           </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 bg-muted/5 relative">
            <div className="flex-1 overflow-hidden relative flex flex-col">
            
                <TabsContent value="geral" className="flex-1 overflow-y-auto px-6 py-6 scrollbar-thin scrollbar-thumb-muted-foreground/20 scrollbar-track-transparent space-y-4 data-[state=inactive]:hidden">

                        <WallSection title="Classificação" className="mb-2">
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                                 <div className="space-y-2">
                                     <Label>Tipo de Item / Material</Label>
                                     <Select 
                                         value={formData.is_wood ? "WOOD" : "GENERAL"}
                                         onValueChange={(val) => {
                                             const isWood = val === "WOOD";
                                             setFormData(prev => ({ 
                                                 ...prev, 
                                                 is_wood: isWood, 
                                                 dof_required: isWood ? prev.dof_required : false, // Reset DOF if not wood
                                                 material: isWood ? 'Madeira' : prev.material,
                                                 inventory_type: isWood ? 'DIMENSIONAL' : 'UNITARY'
                                             }));
                                         }}
                                     >
                                         <SelectTrigger className="h-10 bg-background">
                                             <SelectValue placeholder="Selecione o tipo..." />
                                         </SelectTrigger>
                                         <SelectContent>
                                             <SelectItem value="GENERAL">
                                                 <div className="flex flex-col py-1">
                                                     <span className="font-semibold">📦 Material Geral / Construção</span>
                                                     <span className="text-xs text-muted-foreground">Pregos, Cimento, Ferramentas, Tintas (Unitário)</span>
                                                 </div>
                                             </SelectItem>
                                             <SelectItem value="WOOD">
                                                 <div className="flex flex-col py-1">
                                                     <span className="font-semibold">🌲 Madeira / Dimensional</span>
                                                     <span className="text-xs text-muted-foreground">Tábuas, Vigas, Pranchas (Requer DOF/M³)</span>
                                                 </div>
                                             </SelectItem>
                                         </SelectContent>
                                     </Select>
                                 </div>
                                 
                                 {/* DOF Toggle - Removed Duplicate */}
                                 

                             </div>
                        </WallSection>



                        {/* Section: Categorização & Organização (MOVED TO TOP) */}
                        <WallSection title="Categorização & Organização" className="mb-2">
                             <div className="space-y-6">
                                <div className="grid grid-cols-1 gap-4">
                                     {/* ... Dynamic Category Logic ... */}
                                     {getFieldConfig('category').visible !== false && (
                                        <div className="space-y-3">
                                            {/* Render Dynamic Category Levels */}
                                            {categoryPath.map((selectedId, levelIndex) => {
                                                const parentId = levelIndex === 0 ? null : categoryPath[levelIndex - 1];
                                                const options = allCategories.filter((c: unknown) => c.parent_id === parentId);
                                                
                                                if (options.length === 0) return null;

                                                const label = levelIndex === 0 ? "Macro Categoria" 
                                                            : levelIndex === 1 ? "Sub Categoria" 
                                                            : `Sub Categoria (Nível ${levelIndex + 1})`;

                                                return (
                                                    <div key={levelIndex} className="space-y-1.5">
                                                        <Label className="flex items-center gap-1 h-5 text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                                            {label}
                                                        </Label>
                                                        <Select 
                                                            value={selectedId || "none"} 
                                                            onValueChange={v => handleCategoryChange(v, levelIndex)}
                                                            required={levelIndex === 0 && getFieldConfig('category').required}
                                                        >
                                                            <SelectTrigger className="h-10 bg-background"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                                                            <SelectContent>
                                                                <SelectItem value="none">
                                                                    <span className="text-muted-foreground italic">-- Nenhuma --</span>
                                                                </SelectItem>
                                                                {options.map((c: unknown) => (
                                                                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                    </div>
                                                );
                                            })}

                                            {/* Render Next Level Option if available */}
                                            {(() => {
                                                const lastSelectedId = categoryPath[categoryPath.length - 1];
                                                if (!lastSelectedId || lastSelectedId === "none") return null;

                                                const nextLevelOptions = allCategories.filter((c: unknown) => c.parent_id === lastSelectedId);
                                                if (nextLevelOptions.length === 0) return null;

                                                const levelIndex = categoryPath.length;
                                                 const label = levelIndex === 0 ? "Macro Categoria" 
                                                            : levelIndex === 1 ? "Sub Categoria" 
                                                            : `Sub Categoria (Nível ${levelIndex + 1})`;

                                                return (
                                                    <div key="next-level" className="space-y-1.5 animation-fade-in">
                                                        <Label className="flex items-center gap-1 h-5 text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                                            {label}
                                                        </Label>
                                                        <Select 
                                                            value="none"
                                                            onValueChange={v => handleCategoryChange(v, levelIndex)}
                                                        >
                                                            <SelectTrigger className="h-10 bg-background"><SelectValue placeholder="-- Selecione para detalhar --" /></SelectTrigger>
                                                            <SelectContent>
                                                                <SelectItem value="none">
                                                                    <span className="text-muted-foreground italic">-- Nenhuma --</span>
                                                                </SelectItem>
                                                                {nextLevelOptions.map((c: unknown) => (
                                                                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                    </div>
                                                );
                                            })()}
                                        </div>
                                     )}
                                </div>

                                <div>
                                     <Label>Tags de Busca</Label>
                                     <div className="flex flex-wrap gap-2 p-2 border rounded-md bg-background min-h-[42px] mt-1.5 focus-within:ring-1 focus-within:ring-primary/30 transition-shadow">
                                        {tags.map(tag => (
                                            <Badge key={tag} variant="secondary" className="gap-1 px-2 py-1 text-xs">
                                                {tag}
                                                <X className="h-3 w-3 cursor-pointer hover:text-destructive transition-colors" onClick={() => removeTag(tag)} />
                                            </Badge>
                                        ))}
                                        <Input 
                                            className="flex-1 bg-transparent border-none shadow-none outline-none min-w-[120px] text-sm h-auto p-0 focus-visible:ring-0 placeholder:text-muted-foreground/70"
                                            placeholder={tags.length === 0 ? "Digite e tecle Enter..." : ""}
                                            value={currentTag}
                                            onChange={e => setCurrentTag(e.target.value)}
                                            onKeyDown={handleAddTag}
                                        />
                                     </div>
                                </div>
                             </div>
                        </WallSection>

                        {/* Section: Identificação & Detalhes */}
                        <WallSection title="Identificação & Detalhes">
                            <div className="space-y-6">
                                {/* Linha 1: Nome e SKU */}
                                <div className="grid grid-cols-12 gap-4">
                                    <div className="col-span-8 space-y-1.5">
                                        {renderLabel('name', 'Nome do Item')}
                                        <Input 
                                            className="h-10 bg-background"
                                            value={formData.name} 
                                            onChange={e => setFormData({...formData, name: e.target.value})} 
                                            required={getFieldConfig('name').required || true} 
                                        />
                                    </div>
                                    {getFieldConfig('sku').visible !== false && (
                                        <div className="col-span-4 space-y-1.5">
                                            {renderLabel('sku', 'SKU')}
                                            <Input 
                                                className="h-10 bg-background font-mono"
                                                value={formData.sku} 
                                                onChange={e => setFormData({...formData, sku: e.target.value, qr_code: e.target.value})} 
                                                required={getFieldConfig('sku').required}
                                            />
                                        </div>
                                    )}
                                </div>

                                {/* Linha 2 Dynamic: Detalhes do Material */}
                                <div className="grid grid-cols-12 gap-4">
                                    {/* ... Logic remains same ... */}
                                    {/* Wood Species - Moved to Variations Tab */}
                                
                                    {!formData.is_wood && (
                                            <div className="col-span-6 space-y-1.5 transition-all duration-300">
                                                {renderLabel('material', 'Material / Composição')}
                                                <Input 
                                                    className="h-10 bg-background"
                                                    value={formData.material} 
                                                    onChange={e => setFormData({...formData, material: e.target.value})} 
                                                    placeholder="Ex: MDF, Compensado, Metal, Plástico..."
                                                />
                                            </div>
                                    )}

                                    {/* Stock Unit (Primary) */}
                                    <div className="col-span-3 space-y-1.5">
                                        {renderLabel('unit_of_measure', 'Unidade Estoque')}
                                        <Select 
                                            value={formData.stock_unit_id || formData.unit_of_measure || "un"} 
                                            onValueChange={v => {
                                                let newType = formData.inventory_type;
                                                // Auto-infer inventory type from unit
                                                if (['m3', 'm'].includes(v)) newType = 'DIMENSIONAL';
                                                if (['un', 'kg', 'l', 'pc', 'jg'].includes(v)) newType = 'UNITARY';
                                                
                                                setFormData(prev => ({
                                                    ...prev, 
                                                    unit_of_measure: v, // Legacy Sync
                                                    stock_unit_id: v,   // New Field
                                                    sales_unit_id: prev.sales_unit_id || v, // Auto-fill sales unit if empty
                                                    inventory_type: newType
                                                }));
                                            }}
                                            required={true}
                                        >
                                            <SelectTrigger className="h-10 bg-background"><SelectValue placeholder="UN" /></SelectTrigger>
                                            <SelectContent>
                                                {globalUnits.length > 0 ? (
                                                     globalUnits.map((u: unknown) => (
                                                        <SelectItem key={u.id} value={u.code}>
                                                            {u.label} ({u.code})
                                                        </SelectItem>
                                                     ))
                                                ) : (
                                                    <>
                                                        <SelectItem value="un">Unidade (un)</SelectItem>
                                                        <SelectItem value="m3">Metro Cúbico (m³)</SelectItem>
                                                        <SelectItem value="m2">Metro Quadrado (m²)</SelectItem>
                                                        <SelectItem value="m">Metro Linear (m)</SelectItem>
                                                        <SelectItem value="kg">Quilograma (kg)</SelectItem>
                                                        <SelectItem value="l">Litro (l)</SelectItem>
                                                    </>
                                                )}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    {/* Sales Unit (Secondary) */}
                                    <div className="col-span-3 space-y-1.5">
                                         <Label className="flex items-center gap-1 h-5 text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                            Und. Venda
                                        </Label>
                                        <Select 
                                            value={formData.sales_unit_id || formData.stock_unit_id || "un"} 
                                            onValueChange={v => {
                                                setFormData(prev => ({
                                                    ...prev, 
                                                    sales_unit_id: v
                                                }));
                                            }}
                                        >
                                            <SelectTrigger className="h-10 bg-background border-dashed"><SelectValue placeholder="Igual estoque" /></SelectTrigger>
                                            <SelectContent>
                                                {globalUnits.map((u: unknown) => (
                                                    <SelectItem key={u.id} value={u.code}>
                                                        {u.label} ({u.code})
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                            </div>
                        </WallSection>

                        {/* Section: Precificação */}
                        <WallSection title="Precificação" className="mt-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
                                {/* Pricing Strategy */}
                                {formData.is_wood ? (
                                    <div className="col-span-12 p-3 rounded-md bg-muted/20 border border-dashed flex items-center justify-center text-sm text-muted-foreground gap-2">
                                        <AlertCircle className="h-4 w-4" />
                                        <span>Precificação de madeiras é definida por essência na aba <strong>Dimensões</strong>.</span>
                                    </div>
                                ) : (
                                    <>
                                        {getFieldConfig('costPrice').visible !== false && (
                                           <div className="space-y-2">
                                                {renderLabel('costPrice', 'Preço de Custo')}
                                                <div className="relative">
                                                    <span className="absolute left-3 top-2.5 text-muted-foreground text-sm">R$</span>
                                                    <Input 
                                                        type="number" 
                                                        step="0.01"
                                                        value={formData.cost_price} 
                                                        onChange={e => setFormData({...formData, cost_price: e.target.value})} 
                                                        className="h-10 pl-9 bg-background"
                                                        placeholder="0,00"
                                                        required={getFieldConfig('costPrice').required}
                                                    />
                                                </div>
                                           </div>
                                       )}
        
                                       {getFieldConfig('sellPrice').visible !== false && (
                                           <div className="space-y-2">
                                                {renderLabel('sellPrice', 'Preço de Venda')}
                                                <div className="relative">
                                                    <span className="absolute left-3 top-2.5 text-primary font-bold text-sm">R$</span>
                                                    <Input 
                                                        type="number" 
                                                        step="0.01"
                                                        value={formData.sale_price} 
                                                        onChange={e => setFormData({...formData, sale_price: e.target.value})} 
                                                        className="h-10 pl-9 font-bold text-lg bg-background border-primary/30 focus-visible:border-primary shadow-sm"
                                                        placeholder="0,00"
                                                        required={getFieldConfig('sellPrice').required}
                                                    />
                                                 </div>
                                           </div>
                                       )}

                                       {getFieldConfig('planing_surcharge_percent').visible !== false && (
                                           <div className="space-y-2">
                                                {renderLabel('planing_surcharge_percent', 'Acréscimo Emparelhado')}
                                                <div className="relative">
                                                    <Input 
                                                        type="number" 
                                                        step="0.01"
                                                        min="0"
                                                        value={formData.planing_surcharge_percent} 
                                                        onChange={e => setFormData({...formData, planing_surcharge_percent: e.target.value})} 
                                                        placeholder="0"
                                                        className="h-10 pr-8 bg-background/50"
                                                        required={getFieldConfig('planing_surcharge_percent').required}
                                                    />
                                                    <span className="absolute right-3 top-2.5 text-sm font-bold text-muted-foreground">%</span>
                                                </div>
                                           </div>
                                       )}
                                    </>
                                )}
                           </div>
                        </WallSection>

                        {/* Section: Categoria e Unidade */}
                        {/* Section: Propriedades Físicas (Novo Safe Mode) */}
                        <WallSection title="Propriedades Físicas & Logística" className="mt-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label>Peso Bruto (kg)</Label>
                                    <div className="relative">
                                        <Input 
                                            type="number" 
                                            value={formData.weight_kg} 
                                            onChange={e => setFormData({...formData, weight_kg: e.target.value})} 
                                            placeholder="0.000"
                                            className="h-10 pr-8"
                                            step="0.001"
                                        />
                                        <span className="absolute right-3 top-2.5 text-xs font-bold text-muted-foreground">kg</span>
                                    </div>
                                    <p className="text-[10px] text-muted-foreground">Utilizado para cálculo de frete e peso total do pedido.</p>
                                </div>
                                <div className="space-y-2">
                                    <Label>Volume Líquido (L)</Label>
                                     <div className="relative">
                                        <Input 
                                            type="number" 
                                            value={formData.volume_l} 
                                            onChange={e => setFormData({...formData, volume_l: e.target.value})} 
                                            placeholder="0.000"
                                            className="h-10 pr-8"
                                            step="0.001"
                                        />
                                        <span className="absolute right-3 top-2.5 text-xs font-bold text-muted-foreground">L</span>
                                    </div>
                                    <p className="text-[10px] text-muted-foreground">Utilizado principalmente para tintas, vernizes e líquidos.</p>
                                </div>
                            </div>
                        </WallSection>



                         {/* Section: Descrição Detalhada */}
                        <WallSection title="Informações Adicionais">
                                <div className="space-y-2 mt-1">
                                    <Label>Descrição Detalhada / Observações</Label>
                                    <Textarea 
                                        className="min-h-[100px] bg-background resize-y"
                                        placeholder="Descreva detalhes técnicos, características físicas ou informações relevantes..."
                                        value={formData.description} 
                                        onChange={e => setFormData({...formData, description: e.target.value})} 
                                    />
                                </div>
                        </WallSection>

                </TabsContent>

                {/* Tab: Essências & Precificação (Madeira) */}
                <TabsContent value="variacoes" className="flex-1 flex flex-col min-h-0 data-[state=inactive]:hidden p-6 gap-4">
                     {/* DOF Toggle - Moved from Geral Tab */}
                     <div className="flex flex-row items-center justify-between rounded-lg border p-4 shadow-sm bg-background/60 hover:bg-background transition-colors animation-fade-in flex-shrink-0">
                         <div className="space-y-0.5">
                             <Label htmlFor="dof_required" className="text-base font-semibold cursor-pointer">Exige DOF/GF</Label>
                             <div className="text-xs text-muted-foreground">Controle rigoroso de Documento de Origem Florestal (IBAMA).</div>
                         </div>
                         <Switch 
                             id="dof_required"
                             checked={formData.dof_required}
                             onCheckedChange={(checked) => setFormData(prev => ({ ...prev, dof_required: checked }))}
                         />
                     </div>

                     {editingProduct?.id ? (
                        <div className="flex-1 min-h-0 h-full">
                            <ProductVariationsManager productId={editingProduct.id} />
                        </div>
                     ) : (
                        <div className="p-6 text-center border-2 border-dashed rounded-lg bg-muted/10 m-6">
                            <p className="text-muted-foreground">Salve o produto básico primeiro para adicionar variações e preços por essência.</p>
                        </div>
                     )}
                </TabsContent>
                
                {!formData.is_wood && (
                    <TabsContent value="dimensoes" className="flex-1 overflow-y-auto px-6 py-6 scrollbar-thin scrollbar-thumb-muted-foreground/20 scrollbar-track-transparent space-y-4 data-[state=inactive]:hidden">
                     {/* Section: Tipo de Estoque (Governança) */}
                     <WallSection title="Tipo de Estoque" className="mb-2">
                             <div className="mt-1">
                                 <RadioGroup 
                                     value={formData.inventory_type}
                                     onValueChange={(val) => setFormData({...formData, inventory_type: val})}
                                     className="flex flex-col sm:flex-row gap-4"
                                 >
                                     <div className="flex items-center space-x-2 border rounded-md p-3 px-4 cursor-pointer hover:bg-muted/50 transition-colors flex-1">
                                         <RadioGroupItem value="UNITARY" id="type-unitary" />
                                         <Label htmlFor="type-unitary" className="cursor-pointer font-normal flex-1">
                                             <div className="font-semibold text-sm">Unitário</div>
                                             <div className="text-xs text-muted-foreground">Vendido por unidade (peça, kit, lote). Ex: Pregos, Ferramentas.</div>
                                         </Label>
                                     </div>
                                     <div className="flex items-center space-x-2 border rounded-md p-3 px-4 cursor-pointer hover:bg-muted/50 transition-colors flex-1">
                                         <RadioGroupItem value="DIMENSIONAL" id="type-dimensional" />
                                         <Label htmlFor="type-dimensional" className="cursor-pointer font-normal flex-1">
                                             <div className="font-semibold text-sm">Dimensional</div>
                                             <div className="text-xs text-muted-foreground">Controlado por Tabela de Saldos (m³, m). Ex: Madeira Serrada.</div>
                                         </Label>
                                     </div>
                                 </RadioGroup>
                             </div>
                     </WallSection>



                     {/* Section: Dimensões Físicas (Ocultar apenas se for DIMENSIONAL, pois usa Variações) */}
                     {(!formData.is_wood || formData.inventory_type === 'UNITARY') && (
                        <WallSection title="Dimensões Físicas" className="mb-2">
                             
                             {/* Phase 4: Length Type Selector */}
                             {dimensionSchema !== 'pipes' && !currentSchema?.name?.toLowerCase().includes('tubo') && (
                                 <div className="mb-4 bg-muted/30 p-2 rounded-lg border border-dashed flex justify-center">
                                      <RadioGroup 
                                          value={formData.length_type}
                                          onValueChange={(val: unknown) => setFormData({...formData, length_type: val})}
                                          className="flex flex-row gap-4"
                                      >
                                          <div className="flex items-center space-x-2">
                                              <RadioGroupItem value="FIXED" id="lt-fixed" />
                                              <Label htmlFor="lt-fixed" className="cursor-pointer">Comprimento Fixo/Único</Label>
                                          </div>
                                          <div className="flex items-center space-x-2">
                                              <RadioGroupItem value="MULTIPLE" id="lt-multiple" />
                                              <Label htmlFor="lt-multiple" className="cursor-pointer">Múltiplos Comprimentos</Label>
                                          </div>
                                          <div className="flex items-center space-x-2">
                                              <RadioGroupItem value="FREE" id="lt-free" />
                                              <Label htmlFor="lt-free" className="cursor-pointer">Livre / Sob Medida</Label>
                                          </div>
                                      </RadioGroup>
                                 </div>
                             )}

                             {/* Length Manager (Multiple) */}
                             {formData.length_type === 'MULTIPLE' && (
                                 <div className="mb-6 p-4 border rounded-md bg-background">
                                     <Label className="mb-2 block">Comprimentos Disponíveis (m)</Label>
                                     <div className="flex gap-2 mb-2">
                                         <Input 
                                             type="number" step="0.01"
                                             placeholder="Ex: 3.00"
                                             className="w-32"
                                             id="new-length-input"
                                             onKeyDown={(e) => {
                                                 if (e.key === 'Enter') {
                                                     e.preventDefault();
                                                     const val = parseFloat(e.currentTarget.value);
                                                     if (val && !formData.variation_lengths.includes(val)) {
                                                         setFormData(prev => ({...prev, variation_lengths: [...prev.variation_lengths, val].sort((a,b) => a-b)}));
                                                         e.currentTarget.value = "";
                                                     }
                                                 }
                                             }}
                                         />
                                         <Button variant="outline" size="sm" type="button" onClick={() => {
                                              const input = document.getElementById('new-length-input') as HTMLInputElement;
                                              const val = parseFloat(input.value);
                                              if (val && !formData.variation_lengths.includes(val)) {
                                                  setFormData(prev => ({...prev, variation_lengths: [...prev.variation_lengths, val].sort((a,b) => a-b)}));
                                                  input.value = "";
                                              }
                                         }}>
                                             <Plus className="h-4 w-4 mr-1" /> Adicionar
                                         </Button>
                                     </div>
                                     <div className="flex flex-wrap gap-2">
                                         {formData.variation_lengths.map(l => (
                                             <Badge key={l} variant="secondary" className="text-sm px-2 py-1">
                                                 {l.toFixed(2)}m
                                                 <X className="h-3 w-3 ml-1 cursor-pointer hover:text-destructive" onClick={() => {
                                                     setFormData(prev => ({...prev, variation_lengths: prev.variation_lengths.filter(x => x !== l)}));
                                                 }} />
                                             </Badge>
                                         ))}
                                         {formData.variation_lengths.length === 0 && (
                                             <span className="text-xs text-muted-foreground italic">Nenhum comprimento adicionado.</span>
                                         )}
                                     </div>
                                 </div>
                             )}

                             <div className="flex items-center justify-end mb-4">
                                 <div className="flex items-center bg-muted rounded-lg p-1">
                                     <button
                                         type="button"
                                         onClick={() => setInputUnit('mm')}
                                         className={cn(
                                             "px-3 py-1 text-xs font-medium rounded-md transition-all",
                                             inputUnit === 'mm' ? "bg-background shadow-sm text-primary" : "text-muted-foreground hover:text-foreground"
                                         )}
                                     >
                                         Milímetros (mm)
                                     </button>
                                     <button
                                         type="button"
                                         onClick={() => setInputUnit('cm')}
                                         className={cn(
                                             "px-3 py-1 text-xs font-medium rounded-md transition-all",
                                             inputUnit === 'cm' ? "bg-background shadow-sm text-primary" : "text-muted-foreground hover:text-foreground"
                                         )}
                                     >
                                         Centímetros (cm)
                                     </button>
                                     <button
                                         type="button"
                                         onClick={() => setInputUnit('m')}
                                         className={cn(
                                             "px-3 py-1 text-xs font-medium rounded-md transition-all",
                                             inputUnit === 'm' ? "bg-background shadow-sm text-primary" : "text-muted-foreground hover:text-foreground"
                                         )}
                                     >
                                         Metros (m)
                                     </button>
                                 </div>
                             </div>

                            <div className="grid grid-cols-3 gap-6 mt-1">
                                {dimConfig.order.map((dimKey: string) => {
                                    // Governance Rules: Hide Length if Dimensional AND no specific schema is enforced
                                    // If a Unit with a specific schema is selected, we trust the Schema's order to include/exclude length
                                    // Phase 4 Update: Also respect Length Type
                                    const hasSpecificSchema = !!globalUnits.find((u: unknown) => u.code === formData.unit_of_measure)?.dimension_schema_id;
                                    
                                    // Hide Length if FREE or MULTIPLE (handled separately)
                                    if (dimKey === 'length' && (formData.length_type === 'FREE' || formData.length_type === 'MULTIPLE')) return null;

                                    if (!hasSpecificSchema && formData.inventory_type === 'DIMENSIONAL' && dimKey === 'length' && formData.length_type !== 'FIXED') return null;


                                    // Special handling for Pipe Diameter (width)
                                    const isPipeSchema = dimensionSchema === 'pipes' || 
                                                       currentSchema?.name?.toLowerCase().includes('tubo') || 
                                                       currentSchema?.name?.toLowerCase().includes('cano');

                                    if (dimKey === 'width' && isPipeSchema) {
                                         return (
                                            <div key={dimKey} className="space-y-2">
                                                <div className="flex items-center justify-between">
                                                    {renderLabel(dimKey, (dimConfig.labels as unknown)[dimKey])}
                                                    <div className="flex bg-muted rounded-md p-0.5 h-6 items-center">
                                                        <button 
                                                            type="button"
                                                            onClick={() => setPipeUnit('mm')}
                                                            className={cn("px-2 text-[10px] rounded h-5 font-medium transition-all", pipeUnit === 'mm' ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground")}
                                                        >
                                                            MM
                                                        </button>
                                                        <button 
                                                            type="button"
                                                            onClick={() => setPipeUnit('pol')}
                                                            className={cn("px-2 text-[10px] rounded h-5 font-medium transition-all", pipeUnit === 'pol' ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground")}
                                                        >
                                                            POL (")
                                                        </button>
                                                    </div>
                                                </div>
                                                
                                                {pipeUnit === 'pol' ? (
                                                    <Select 
                                                       value={getNominalLabel(parseFloat(formData.width || '0'))?.split(' ')[0] || ''} 
                                                       onValueChange={(val) => {
                                                           // Find the size and set pure MM value
                                                           const size = NOMINAL_PVC_SIZES.find(s => s.label === val);
                                                           if (size) {
                                                               setFormData(prev => ({ ...prev, width: size.valueMM.toString() }));
                                                           }
                                                       }}
                                                    >
                                                        <SelectTrigger className="h-10 bg-background font-mono">
                                                            <SelectValue placeholder="Selecione a bitola..." />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {NOMINAL_PVC_SIZES.map(s => (
                                                                <SelectItem key={s.label} value={s.label}>
                                                                    <span className="font-bold">{s.label}</span> 
                                                                    <span className="text-muted-foreground ml-2 text-xs">(DN {s.valueMM})</span>
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                ) : (
                                                    <Input type="number" step="0.01"
                                                        value={formData.width} 
                                                        onChange={e => setFormData({...formData, width: e.target.value})} 
                                                        placeholder="Diâmetro em mm"
                                                        required={getFieldConfig(dimKey).required}
                                                        className="h-10 bg-background"
                                                    />
                                                )}
                                                <p className="text-[10px] text-muted-foreground">
                                                    {pipeUnit === 'pol' 
                                                        ? 'Convertido automaticamente para mm nominal.' 
                                                        : 'Valor exato em milímetros (bitola).'}
                                                </p>
                                            </div>
                                         );
                                    }

                                    return (
                                    <div key={dimKey} className="space-y-2">
                                        <div className="flex justify-between">
                                            {renderLabel(dimKey, (dimConfig.labels as unknown)[dimKey])}
                                            <span className="text-[10px] text-muted-foreground font-mono self-end mb-1">
                                                {inputUnit}
                                            </span>
                                        </div>
                                        <Input type="number" step="0.01"
                                            value={(() => {
                                                const rawVal = (formData as unknown)[dimKey];
                                                if (!rawVal) return "";
                                                const val = parseFloat(rawVal);
                                                if (isNaN(val)) return rawVal;
                                                return Number((val / getUnitFactor(inputUnit)).toFixed(4)); // Display converted
                                            })()}
                                            onChange={e => {
                                                const displayVal = e.target.value;
                                                if (!displayVal) {
                                                     setFormData({...formData, [dimKey]: ""});
                                                     return;
                                                }
                                                const val = parseFloat(displayVal);
                                                // Store as MM
                                                const storeVal = (val * getUnitFactor(inputUnit)).toFixed(2);
                                                setFormData({...formData, [dimKey]: storeVal});
                                            }}
                                            placeholder={(dimConfig.placeholders as unknown)[dimKey]}
                                            required={getFieldConfig(dimKey).required}
                                            className="h-10 bg-background"
                                        />
                                    </div>
                                    );
                                })}
                             </div>
                     </WallSection>
                     )}

                     {/* Section: Logística e Peso */}
                     {/* Section Logística removida pois colunas de peso foram dropadas do banco */}
                </TabsContent>
                )}
                
                <TabsContent value="fiscal" className="flex-1 overflow-y-auto px-6 py-6 scrollbar-thin scrollbar-thumb-muted-foreground/20 scrollbar-track-transparent space-y-4 data-[state=inactive]:hidden">
                     {/* Section: Dados Fiscais */}
                     <WallSection title="Dados Fiscais" className="mb-2">
                             <div className="mt-1">
                                {getFieldConfig('ncm').visible !== false && (
                                    <div className="space-y-2">
                                        {renderLabel('ncm', 'NCM (Nomenclatura Comum do Mercosul)')}
                                        <Input 
                                            value={formData.ncm} 
                                            onChange={e => setFormData({...formData, ncm: e.target.value})} 
                                            placeholder="0000.00.00"
                                            required={getFieldConfig('ncm').required}
                                            className="h-10 bg-background"
                                        />
                                    </div>
                                )}
                             </div>
                     </WallSection>

                     {/* Section: Suprimentos e Compras */}
                     <WallSection title="Suprimentos & Compras">
                             <div className="mt-1">
                                {getFieldConfig('supplier_code').visible !== false && (
                                    <div className="space-y-2">
                                        {renderLabel('supplier_code', 'Código do Fornecedor / Fabricante')}
                                        <Input 
                                            value={formData.supplier_code} 
                                            onChange={e => setFormData({...formData, supplier_code: e.target.value})} 
                                            required={getFieldConfig('supplier_code').required}
                                            className="h-10 bg-background"
                                        />
                                    </div>
                                )}
                             </div>
                     </WallSection>
                </TabsContent>
            </div>

          <WallFooter
            onCancel={onClose}
            isEditing={!!editingProduct}
            isLoading={upsertMutation.isPending}
            submitLabel={editingProduct ? 'Salvar Alterações' : 'Criar Produto'}
            isValid={true}
          />
        </form>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

