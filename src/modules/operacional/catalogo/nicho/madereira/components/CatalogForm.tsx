
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { cn } from "@/core/ui/utils";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { TABLES } from "@/core/utils/supabase-tables";
import { Badge } from "@/core/ui/library/badge";
import { Switch } from "@/core/ui/library/switch";
import { X, Plus, Pencil } from "lucide-react";
import { stockRepository } from "@/modules/operacional/estoque/nicho/madereira/repositories/StockRepository";
import { ProductProcessingType, PRODUCT_PROCESSING_TYPES } from "@/modules/operacional/estoque/nicho/madereira/types/product-processing.types";
import { useMadeirasParaDof } from "@/modules/operacional/estoque/nicho/madereira/hooks/useMadeirasParaDof";
import { WallSection, WallFooter } from "@/core/ui/Layout/WallFormLayout";
import { useMadeirasTrabalhamos } from "@/modules/operacional/estoque/nicho/madereira/hooks/useMadeirasTrabalhamos";
import { ModuleColumnConfig as ColumnConfig } from "@/core/ui/Layout/module-ui";
import { getDimensionConfig } from "../utils/dimension-utils";
import { NOMINAL_PVC_SIZES, UnitSystem, getNominalLabel } from "@/core/utils/unit-conversion";

interface CatalogFormProps {
  isOpen: boolean;
  onClose: () => void;
  editingProduct?: any;
  currentCompanyId: string | null | undefined;
  currentCompanyCode?: string | null;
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
    processing_type: "" as ProductProcessingType | "",
    unit_of_measure: "un",
    height: "",
    width: "",
    length: "",
    net_weight: "",
    gross_weight: "",
    ncm: "",
    supplier_code: "",
    is_active: true,
    planing_surcharge_percent: "",
    qr_code: "",
    is_wood: false,
    dof_required: false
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

  const { data: dynamicSchemas = [] } = useQuery({
    queryKey: ['dimension-schemas', currentCompanyId],
    queryFn: async () => {
      if (!currentCompanyId) return [];
      const { data } = await supabase
        .from('catalog_dimension_schemas')
        .select('*')
        .eq('hub_company_id', currentCompanyId)
        .eq('is_active', true);
      return data || [];
    },
    enabled: !!currentCompanyId && isOpen
  });

  // Determine current dimension schema (with inheritance)
  const resolveDimensionSchema = () => {
      // Iterate from leaf category to root
      for (let i = categoryPath.length - 1; i >= 0; i--) {
          const catId = categoryPath[i];
          const cat = allCategories.find((c: any) => c.id === catId);
          if (cat && cat.dimension_schema && cat.dimension_schema !== 'general') {
              return cat.dimension_schema;
          }
      }
      return 'general';
  };

  const dimensionSchema = resolveDimensionSchema();
  const currentSchema = dynamicSchemas.find((s: any) => s.id === dimensionSchema || s.name?.toLowerCase() === dimensionSchema.toLowerCase());

  const dimConfig = getDimensionConfig(dimensionSchema, dynamicSchemas);
  const [pipeUnit, setPipeUnit] = useState<UnitSystem>('pol');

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
        madeira_id: editingProduct.madeira_id || "",
        processing_type: editingProduct.processing_type || editingProduct.finish || "",
        unit_of_measure: editingProduct.unit_of_measure || "un",
        height: editingProduct.height?.toString() || "",
        width: editingProduct.width?.toString() || "",
        length: editingProduct.length?.toString() || "",
        net_weight: editingProduct.net_weight?.toString() || "",
        gross_weight: editingProduct.gross_weight?.toString() || "",
        ncm: editingProduct.ncm || "",
        supplier_code: editingProduct.supplier_code || "",
        is_active: editingProduct.is_active ?? true,
        planing_surcharge_percent: editingProduct.planing_surcharge_percent?.toString() || "",
        qr_code: editingProduct.qr_code || editingProduct.sku || "",
        is_wood: editingProduct.is_wood ?? false,
        dof_required: editingProduct.dof_required ?? false
      });
      setTags(editingProduct.tags || []);
      
      // Reconstruct Category Path (Leaf -> Root)
      if (editingProduct.category_id && allCategories.length > 0) {
        const path: string[] = [];
        let currentId = editingProduct.category_id;
        let safetyCounter = 0;
        
        while (currentId && safetyCounter < 10) {
            path.unshift(currentId);
            const parent = allCategories.find((c: any) => c.id === currentId);
            currentId = parent ? parent.parent_id : null;
            safetyCounter++;
        }
        setCategoryPath(path);
      } else {
        setCategoryPath([]);
        // Try to maintain category if just switching tabs/etc? No, this is useEffect on Open.
      }
    } else if (isOpen) {
      const autoSKU = generateAutoSKU();
      setFormData({
         name: "", sku: autoSKU, categoryId: "", description: "",
         sale_price: "", cost_price: "",
         material: "", madeira_id: "", processing_type: "", unit_of_measure: "un",
         height: "", width: "", length: "",
         net_weight: "", gross_weight: "", ncm: "", supplier_code: "",
         is_active: true, planing_surcharge_percent: "",
         qr_code: autoSKU,
         is_wood: false,
         dof_required: false
      });
      setCategoryPath([]);
    }
  }, [editingProduct, isOpen, allCategories]);

  const handleCategoryChange = (val: string, level: number) => {
    if (val === "none") {
        setCategoryPath(prev => prev.slice(0, level));
    } else {
        setCategoryPath(prev => [...prev.slice(0, level), val]);
    }
  };

  const upsertMutation = useMutation({
    mutationFn: async (data: any) => {
      if (!currentCompanyId) throw new Error("Empresa não definida");
      
      const prepareData = {
          ...data,
          planing_surcharge_percent: data.planing_surcharge_percent ? parseFloat(data.planing_surcharge_percent) : 0,
          qr_code: data.sku,
          tags,
          category_id: categoryPath.length > 0 ? categoryPath[categoryPath.length - 1] : null,
          madeira_id: (data.madeira_id === "none" || !data.madeira_id || !data.is_wood) ? null : data.madeira_id,
          processing_type: (!data.is_wood || !data.dof_required || data.processing_type === " " || data.processing_type === "none") ? null : data.processing_type,
          unit_of_measure: (data.unit_of_measure === "none" || !data.unit_of_measure) ? null : data.unit_of_measure
      };

      return await stockRepository.upsertProduct(currentCompanyId, prepareData, editingProduct?.id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['catalog-items'] });
      toast({ title: "Sucesso", description: "Produto salvo com sucesso." });
      onClose();
    },
    onError: (err: any) => {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    upsertMutation.mutate(formData);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[750px] max-h-[90vh] flex flex-col gap-0 p-0 overflow-hidden">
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
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 bg-muted/5">
            <div className="flex-1 overflow-y-auto px-6 py-6 scrollbar-thin scrollbar-thumb-muted-foreground/20 scrollbar-track-transparent">
            <Tabs defaultValue="geral" className="space-y-6">
                <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="geral">Geral</TabsTrigger>
                    <TabsTrigger value="dimensoes">Dimensões & Logística</TabsTrigger>
                    <TabsTrigger value="fiscal">Fiscal & Compras</TabsTrigger>
                </TabsList>

                <TabsContent value="geral" className="space-y-4">
                        {/* Section: Classificação do Produto */}
                        {/* Section: Classificação do Produto */}
                        {/* Section: Classificação do Produto */}
                        <WallSection title="Classificação" className="mb-2">
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                                 <div className="flex flex-row items-center justify-between rounded-lg border p-4 shadow-sm bg-background/60 hover:bg-background transition-colors">
                                     <div className="space-y-0.5">
                                         <Label htmlFor="is_wood" className="text-base font-semibold cursor-pointer">Produto de Madeira</Label>
                                         <div className="text-xs text-muted-foreground">Habilita campos específicos como Espécie e Processamento.</div>
                                     </div>
                                     <Switch 
                                         id="is_wood"
                                         checked={formData.is_wood}
                                         onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_wood: checked, dof_required: false }))}
                                     />
                                 </div>
                                 
                                 {formData.is_wood && (
                                     <div className="flex flex-row items-center justify-between rounded-lg border p-4 shadow-sm bg-background/60 hover:bg-background transition-colors animation-fade-in">
                                         <div className="space-y-0.5">
                                             <Label htmlFor="dof_required" className="text-base font-semibold cursor-pointer">Exige DOF/GF</Label>
                                             <div className="text-xs text-muted-foreground">Controle rigoroso de Documento de Origem Florestal.</div>
                                         </div>
                                         <Switch 
                                             id="dof_required"
                                             checked={formData.dof_required}
                                             disabled={!formData.is_wood}
                                             onCheckedChange={(checked) => setFormData(prev => ({ ...prev, dof_required: checked }))}
                                         />
                                     </div>
                                 )}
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
                                    {/* Wood Species (4 cols if wood) */}
                                    {formData.is_wood && (
                                        <div className="col-span-4 space-y-1.5 animation-fade-in">
                                            {renderLabel('wood_species', 'Espécie da Madeira')}
                                            <Select 
                                                 value={formData.madeira_id || "none"} 
                                                 onValueChange={v => {
                                                    const selected = madeirasExibicao.find(m => String(m.id) === String(v));
                                                    setFormData({
                                                        ...formData, 
                                                        madeira_id: v,
                                                        material: selected ? selected.nome_popular : formData.material
                                                    });
                                                }}
                                            >
                                                <SelectTrigger className="h-10 bg-background"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="none">
                                                        <span className="text-muted-foreground italic">-- Nenhuma --</span>
                                                    </SelectItem>
                                                    {madeirasExibicao.filter(m => m.id).map((m) => (
                                                        <SelectItem key={m.id} value={m.id}>
                                                            <div className="flex flex-col py-1">
                                                                <span className="font-semibold uppercase text-sm">{m.nome_popular}</span>
                                                                <span className="text-[10px] text-muted-foreground italic">{m.nome_cientifico}</span>
                                                            </div>
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    )}
                                
                                            <div className={`${formData.is_wood ? 'col-span-5' : 'col-span-9'} space-y-1.5 transition-all duration-300`}>
                                                {renderLabel('material', 'Material / Composição')}
                                                <Input 
                                                    className="h-10 bg-background disabled:bg-muted disabled:text-muted-foreground"
                                                    value={formData.material} 
                                                    onChange={e => setFormData({...formData, material: e.target.value})} 
                                                    placeholder="Ex: MDF, Compensado, Metal, Plástico..."
                                                    disabled={formData.is_wood && !!formData.madeira_id && formData.madeira_id !== 'none'}
                                                />
                                            </div>

                                    {/* Unit (3 cols always) */}
                                    {getFieldConfig('unit_of_measure').visible !== false && (
                                        <div className="col-span-3 space-y-1.5">
                                            {renderLabel('unit_of_measure', 'Unidade')}
                                            <Select 
                                                value={formData.unit_of_measure} 
                                                onValueChange={v => setFormData({...formData, unit_of_measure: v})}
                                                required={getFieldConfig('unit_of_measure').required}
                                            >
                                                <SelectTrigger className="h-10 bg-background"><SelectValue placeholder="UN" /></SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="none">
                                                        <span className="text-muted-foreground italic">-- Nenhuma --</span>
                                                    </SelectItem>
                                                    <SelectItem value="un">Unidade (un)</SelectItem>
                                                    <SelectItem value="m3">Metro Cúbico (m³)</SelectItem>
                                                    <SelectItem value="m2">Metro Quadrado (m²)</SelectItem>
                                                    <SelectItem value="m">Metro Linear (m)</SelectItem>
                                                    <SelectItem value="kg">Quilograma (kg)</SelectItem>
                                                    <SelectItem value="l">Litro (l)</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    )}
                                </div>

                                {/* Linha 3: Processamento (Se Madeira/DOF) */}
                                {getFieldConfig('processing_type').visible !== false && formData.is_wood && formData.dof_required && (
                                    <div className="grid grid-cols-1 gap-4 p-4 border border-dashed rounded-lg bg-muted/5 animation-fade-in">
                                        <div className="space-y-2">
                                            {renderLabel('processing_type', 'Tipo de Processamento (DOF)')}
                                            <Select 
                                                value={formData.processing_type} 
                                                onValueChange={v => setFormData({...formData, processing_type: v as ProductProcessingType})}
                                                required={getFieldConfig('processing_type').required}
                                            >
                                                <SelectTrigger className="h-10 bg-background"><SelectValue placeholder="Selecione o processamento..." /></SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value=" ">
                                                        <span className="text-muted-foreground italic">-- Nenhum / Vazio --</span>
                                                    </SelectItem>
                                                    {PRODUCT_PROCESSING_TYPES.map((t) => (
                                                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </WallSection>

                        {/* Section: Precificação */}
                        <WallSection title="Precificação" className="mt-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
                               {/* ... Pricing fields ... */}
                               {getFieldConfig('costPrice').visible !== false && (
                                   <div className="space-y-2">
                                       {renderLabel('costPrice', 'Preço de Custo')}
                                       <div className="relative">
                                           <span className="absolute left-3 top-2.5 text-muted-foreground font-semibold text-sm">R$</span>
                                           <Input 
                                               type="number" 
                                               step="0.01"
                                               value={formData.cost_price} 
                                               onChange={e => setFormData({...formData, cost_price: e.target.value})} 
                                               className="h-10 pl-9 bg-background focus-visible:ring-primary/20"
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

                               {getFieldConfig('planing_surcharge_percent').visible !== false && formData.is_wood && (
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
                           </div>
                        </WallSection>

                        {/* Section: Categoria e Unidade */}
                        {/* Section: Categorização & Organização */}
                        <WallSection title="Categorização & Organização" className="mb-2">
                             <div className="space-y-6">
                                <div className="grid grid-cols-1 gap-4">
                                     {/* ... Dynamic Category Logic ... */}
                                     {getFieldConfig('category').visible !== false && (
                                        <div className="space-y-3">
                                            {/* Render Dynamic Category Levels */}
                                            {categoryPath.map((selectedId, levelIndex) => {
                                                const parentId = levelIndex === 0 ? null : categoryPath[levelIndex - 1];
                                                const options = allCategories.filter((c: any) => c.parent_id === parentId);
                                                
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
                                                                {options.map((c: any) => (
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

                                                const nextLevelOptions = allCategories.filter((c: any) => c.parent_id === lastSelectedId);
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
                                                                {nextLevelOptions.map((c: any) => (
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
                
                <TabsContent value="dimensoes" className="space-y-4">
                     {/* Section: Dimensões Físicas */}
                     <WallSection title="Dimensões Físicas" className="mb-2">
                             <div className="grid grid-cols-3 gap-6 mt-1">
                                {dimConfig.order.map((dimKey: string) => {
                                    // Special handling for Pipe Diameter (width)
                                    const isPipeSchema = dimensionSchema === 'pipes' || 
                                                       currentSchema?.name?.toLowerCase().includes('tubo') || 
                                                       currentSchema?.name?.toLowerCase().includes('cano');

                                    if (dimKey === 'width' && isPipeSchema) {
                                         return (
                                            <div key={dimKey} className="space-y-2">
                                                <div className="flex items-center justify-between">
                                                    {renderLabel(dimKey, (dimConfig.labels as any)[dimKey])}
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
                                        {renderLabel(dimKey, (dimConfig.labels as any)[dimKey])}
                                        <Input type="number" step="0.01"
                                            value={(formData as any)[dimKey]} 
                                            onChange={e => setFormData({...formData, [dimKey]: e.target.value})} 
                                            placeholder={(dimConfig.placeholders as any)[dimKey]}
                                            required={getFieldConfig(dimKey).required}
                                            className="h-10 bg-background"
                                        />
                                    </div>
                                    );
                                })}
                             </div>
                     </WallSection>

                     {/* Section: Logística e Peso */}
                     <WallSection title="Logística & Pesos">
                             <div className="grid grid-cols-2 gap-6 mt-1">
                                <div className="space-y-2">
                                    <Label>Peso Líquido (kg)</Label>
                                    <Input type="number" step="0.001"
                                        value={formData.net_weight} 
                                        onChange={e => setFormData({...formData, net_weight: e.target.value})} 
                                        className="h-10 bg-background"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Peso Bruto (kg)</Label>
                                    <Input type="number" step="0.001"
                                        value={formData.gross_weight} 
                                        onChange={e => setFormData({...formData, gross_weight: e.target.value})} 
                                        className="h-10 bg-background"
                                    />
                                </div>
                             </div>
                     </WallSection>
                </TabsContent>
                
                <TabsContent value="fiscal" className="space-y-4">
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
            </Tabs>
            </div>

          <WallFooter
            onCancel={onClose}
            isEditing={!!editingProduct}
            isLoading={upsertMutation.isPending}
            submitLabel={editingProduct ? 'Salvar Alterações' : 'Criar Produto'}
            isValid={true}
          />
        </form>
      </DialogContent>
    </Dialog>
  );
};

