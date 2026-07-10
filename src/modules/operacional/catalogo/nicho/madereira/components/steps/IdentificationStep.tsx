
import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Badge } from "@/core/ui/library/badge";
import { Textarea } from "@/core/ui/library/textarea";
import { Button } from "@/core/ui/library/button";
import { Switch } from "@/core/ui/library/switch";
import { Box, FileText, Plus, Ruler, X } from "lucide-react";
import { PanelHeader } from "@/core/ui/Layout/module-ui";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/core/ui/library/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/core/ui/library/popover";
import { cn } from "@/core/ui/utils";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { MaterialIcon } from "../utils/MaterialIcons";
import { StepProps } from "@/core/registry/ModuleRegistry";
import { MeasurementItem, MeasurementManager } from "./MeasurementManager";
import { CategorySelector } from "./CategorySelector";
import { detectProductType, useCategoryType } from "../../hooks/useCategoryType";
import { CATEGORY_TYPE_REGISTRY, type ProductType } from "../../config/category-registry";

// Story 1.2 — IdentificationStep consolidado com StepProps canônica
// Absorveu funcionalidades do Step1_Identification.tsx (NEW): MeasurementManager, queries de unidades

export const IdentificationStep = ({ 
    data, 
    onChange, 
}: StepProps) => {
    
    const [openMaterialCombobox, setOpenMaterialCombobox] = useState(false);
    const [openTagsCombobox, setOpenTagsCombobox] = useState(false);
    const [isCustomizing, setIsCustomizing] = useState(false);
    const [isPricingTouched, setIsPricingTouched] = useState(false);
    const [isLogisticsTouched, setIsLogisticsTouched] = useState(false);
    const [hasDerivedConflict, setHasDerivedConflict] = useState(false);
    
    // Configurações do Tipo de Produto (Story 2.8)
    const { productType, isDetected } = useCategoryType(data.categoryIds || []);

    const isWoodBaseMaterial = (material: Record<string, unknown> | undefined) => {
        if (!material) return false;
        const normalizedName = String(material.name ?? '').trim().toLowerCase();
        const normalizedType = String(material.material_type ?? '').trim().toLowerCase();
        return normalizedName === 'madeira' || normalizedType === 'wood' || normalizedType === 'madeira';
    };

    const handleCategoryChange = (newCategoryIds: string[]) => {
        onChange('categoryIds', newCategoryIds);

        if (newCategoryIds.length === 0) {
            onChange('is_wood', false);
        } else {
            // Apply defaults from registry synchronously
            const firstCatId = newCategoryIds[0];
            const selectedCat = allCategories.find((c: unknown) => c.id === firstCatId);
            
            if (selectedCat && selectedCat.name) {
                // TODO (Future Feature): No futuro, "product_type" será lido diretamente do DB.
                const selectedCatAny = selectedCat as unknown;
                const type = selectedCatAny.product_type 
                    ? (selectedCatAny.product_type as ProductType) 
                    : detectProductType(selectedCat.name);
                const newConfig = CATEGORY_TYPE_REGISTRY[type];
                
                if (newConfig && newConfig.defaultValues) {
                    Object.entries(newConfig.defaultValues).forEach(([fieldName, defaultValue]) => {
                        // Always override core classification flags, otherwise preserve user data
                        if (fieldName === 'is_wood') {
                            onChange(fieldName, defaultValue);
                        } else if (!data[fieldName as keyof typeof data] && data[fieldName as keyof typeof data] !== false) {
                            onChange(fieldName, defaultValue);
                        }
                    });
                }

                if (type !== 'WOOD') {
                    onChange('is_wood', false);
                    onChange('dof_required', false);
                    onChange('species_id', null);
                    onChange('madeira_id', null);
                }
            }
        }

        const newUnit = determineDefaultUnit(newCategoryIds, data.base_material_id);
        if (newUnit) onChange('uom_code', newUnit);
    };
    
    // Get Company Context
    const { data: companyData, isCompanyScopeReady } = useCompanyScope();
    const currentCompanyId = companyData?.companyId;

    // --- Data Fetching ---

    // 1. Categories
    const { data: allCategories = [], isLoading: isLoadingCategories } = useQuery({
        queryKey: ['catalog-categories-v2', currentCompanyId],
        staleTime: 0,
        queryFn: async () => {
             if (!currentCompanyId) return [];
             
             // FIX: Explicitly selecting columns to ensure data integrity
             const { data: catData, error } = await supabase
                .from(TABLES.CATEGORIES)
                .select('id, name, parent_id, hub_company_id, default_uom_code, dimension_schema')
                .eq('hub_company_id', currentCompanyId)
                .order('name');
             
             if (error) {
                 console.error('[IdentificationStep] Error fetching categories:', error);
                 return [];
              }
              
              return catData || [];
        },
        enabled: !!currentCompanyId && isCompanyScopeReady
    });

    // 2. Materials
    const { data: availableMaterials = [] } = useQuery({
        queryKey: ['catalog-materials', currentCompanyId],
        queryFn: async () => {
             if (!currentCompanyId) return [];
             const { data: matData } = await supabase
                .from(TABLES.STOCK_MATERIALS)
                .select('*')
                .eq('hub_company_id', currentCompanyId)
                .order('name');
             return matData || [];
        },
        enabled: !!currentCompanyId
    });

    // 2.a Base Materials (For Type Selection)
    const { data: baseMaterials = [] } = useQuery({
        queryKey: ['catalog-base-materials', currentCompanyId],
        queryFn: async () => {
             if (!currentCompanyId) return [];
             const { data: baseData } = await supabase
                .from(TABLES.STOCK_MATERIALS)
                .select('*')
                .eq('hub_company_id', currentCompanyId)
                .eq('is_base_material', true)
                .order('name');
             return baseData || [];
        },
        enabled: !!currentCompanyId
    });

    // 2.b Species (Essências) — para o seletor de Essência na seção Classificação
    const { data: speciesList = [] } = useQuery({
        queryKey: ['catalog-species-classification', currentCompanyId, data.base_material_id],
        queryFn: async () => {
            if (!currentCompanyId) return [];
            let query = supabase
                .from(TABLES.SPECIES_CATALOG)
                .select('id, popular_name')
                .eq('hub_company_id', currentCompanyId)
                .order('popular_name');
            if (data.base_material_id) {
                query = query.eq('base_material_id', data.base_material_id);
            }
            const { data: rows, error } = await query;
            if (error) return [];
            return (rows || []) as { id: string; popular_name: string }[];
        },
        enabled: !!currentCompanyId && (!!data.is_wood || !!data.dof_required)
    });
    const { data: availableTags = [] } = useQuery({
        queryKey: ['catalog-tags', currentCompanyId],
        queryFn: async () => {
             if (!currentCompanyId) return [];
             const { data: tagData } = await supabase
                .from(TABLES.STOCK_TAGS)
                .select('*')
                .eq('hub_company_id', currentCompanyId)
                .order('name');
             return tagData || [];
        },
        enabled: !!currentCompanyId
    });

    // 4. Category Constraints (Allowed Materials)
    const { data: categoryConstraints = [] } = useQuery({
        queryKey: ['category-constraints', currentCompanyId],
        queryFn: async () => {
             if (!currentCompanyId) return [];
             const { data: constraintData } = await supabase
                .from(TABLES.CATEGORY_ALLOWED_MATERIALS)
                .select('*');
             return constraintData || [];
        },
        enabled: !!currentCompanyId
    });

    // 5. (Absorbed from NEW) Core Units
    const { data: allUnits = [] } = useQuery({
        queryKey: ['core-units', currentCompanyId],
        queryFn: async () => {
             const { data: unitData, error } = await supabase
                .from(TABLES.CORE_UNITS)
                .select('code, label, type')
                .order('code');
             if (error) return [];
             return unitData;
        },
        enabled: !!currentCompanyId
    });

    // 6. (Absorbed from NEW) Schema Rules & Category Restrictions for MeasurementManager
    const selectedCategoryId = React.useMemo(() => {
        const catIds = data.categoryIds || [];
        return catIds.length > 0 ? catIds[catIds.length - 1] : null;
    }, [data.categoryIds]);

    const { data: categoryContext } = useQuery({
        queryKey: ['category-allowed-units-full', selectedCategoryId, currentCompanyId],
        queryFn: async () => {
             if (!selectedCategoryId) return null;
             
             // 1. Get Category Info for Schema ID
             const { data: catData } = await supabase
                .from(TABLES.CATEGORIES)
                .select('dimension_schema, default_uom_code')
                .eq('id', selectedCategoryId)
                .single();
             
             if (!catData) return null;

             const schemaId = catData.dimension_schema;

             // 2. Get Schema Info (if any)
             let schema = null;
             let schemaAllowed: string[] = [];
             
             if (schemaId && schemaId !== 'general' && /^[0-9a-f-]{36}$/i.test(schemaId)) {
                const { data: sData } = await supabase
                    .from(TABLES.CATALOG_DIMENSION_SCHEMAS)
                    .select('*')
                    .eq('id', schemaId)
                    .single();
                
                if (sData) {
                    schema = sData;
                    const { data: sa } = await supabase
                        .from(TABLES.CATALOG_DIMENSION_SCHEMA_ALLOWED_UNITS)
                        .select('uom_code')
                        .eq('schema_id', schemaId)
                        .eq('is_active', true);
                    if (sa) schemaAllowed = sa.map(r => r.uom_code);
                }
             }

             // 3. Get Category Allowed Units
             const { data: ca } = await supabase
                .from(TABLES.CATEGORY_ALLOWED_UNITS)
                .select('uom_code')
                .eq('category_id', selectedCategoryId)
                .eq('hub_company_id', currentCompanyId);
             
             const categoryAllowed = ca ? ca.map(r => r.uom_code) : [];

             return { schema, schemaAllowed, categoryAllowed, defaultUnit: catData.default_uom_code };
        },
        enabled: !!selectedCategoryId && !!currentCompanyId
    });

    const allowedUnitsContext = React.useMemo(() => ({
        schemaAllowed: categoryContext?.schemaAllowed || [],
        categoryAllowed: categoryContext?.categoryAllowed || []
    }), [categoryContext]);

    // --- Auto-Derivation (Story 1.7 & 1.11 & 6.1) ---
    React.useEffect(() => {
        if (!categoryContext) {
            setHasDerivedConflict(false);
            return;
        }

        let derived: MeasurementItem[] = [];
        let defaultUom = '';

        if (categoryContext.schema) {
            const schema = categoryContext.schema;
            
            // Derive is_wood based on category's schema (Story 1.11)
            if (schema.is_wood_schema !== undefined) {
                onChange('is_wood', schema.is_wood_schema);
            }
            
            // Derive fresh measurements
            const stock: MeasurementItem = {
                role: 'STOCK', metric: 'DEFAULT',
                schemaId: schema.id,
                uomCode: schema.default_stock_uom_code || '',
            };
            const pricing: MeasurementItem = { ...stock, role: 'PRICING' };
            const logistics: MeasurementItem[] = (schema.default_logistics_profile || []).map(
                (p: unknown) => ({ role: 'LOGISTICS', metric: p.metric, schemaId: p.schemaId || 'general', uomCode: p.uomCode || '' })
            );
            derived = [stock, pricing, ...logistics];
            defaultUom = schema.default_stock_uom_code || '';
        } else if (categoryContext.defaultUnit) {
            // AC1 Fallback (Story 6.1): Use category default unit if no schema exists
            const stock: MeasurementItem = {
                role: 'STOCK', metric: 'DEFAULT',
                schemaId: 'general',
                uomCode: categoryContext.defaultUnit,
            };
            const pricing: MeasurementItem = { ...stock, role: 'PRICING' };
            derived = [stock, pricing];
            defaultUom = categoryContext.defaultUnit;
        }

        if (derived.length === 0) {
            setHasDerivedConflict(false);
            return;
        }

        // Check for conflicts
        if (isPricingTouched || isLogisticsTouched) {
            setHasDerivedConflict(true);
            return;
        }

        // Apply derivation
        setHasDerivedConflict(false);
        onChange('measurements', derived);
        if (defaultUom) {
            onChange('uom_code', defaultUom);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [categoryContext?.schema?.id, categoryContext?.defaultUnit, isPricingTouched, isLogisticsTouched]);

    // Helper to determine Default Unit
    const determineDefaultUnit = (categoryIds: string[], materialId: string | null) => {
        // 1. Check Categories (Priority)
        for (const catId of categoryIds) {
            const cat = allCategories.find((c: Record<string, unknown>) => c.id === catId);
            if (cat && cat.default_uom_code) return cat.default_uom_code;
        }

        // 2. Check Material (Fallback)
        if (materialId) {
            const mat = baseMaterials.find((m: Record<string, unknown>) => m.id === materialId);
            if (mat && mat.default_unit) return mat.default_unit;
        }

        return null; // No default found
    };

    // Helper: Get Allowed Materials based on Selected Categories (Intersection Constraint)
    const allowedBaseMaterials = React.useMemo(() => {
        const selectedCatIds = data.categoryIds || [];
        if (selectedCatIds.length === 0) return baseMaterials;

        let allowedIds: Set<string> | null = null;
        
        for (const catId of selectedCatIds) {
            const constraints = categoryConstraints.filter((c: Record<string, unknown>) => c.category_id === catId);
            if (constraints.length > 0) {
                const materialIds = new Set(constraints.map((c: Record<string, unknown>) => c.material_id as string));
                if (allowedIds === null) {
                    allowedIds = materialIds;
                } else {
                    // Intersection: Product must be valid for ALL selected categories
                    allowedIds = new Set([...allowedIds].filter(x => materialIds.has(x)));
                }
            }
        }
        
        if (allowedIds === null) return baseMaterials; // No categories had restrictions
        return baseMaterials.filter((m: Record<string, unknown>) => allowedIds!.has(m.id as string));
    }, [data.categoryIds, baseMaterials, categoryConstraints]);

    // Helper: Check if Category is allowed for selected Material (with Cascading Ancestry)
    const isCategoryAllowed = (catId: string) => {
        const materialId = data.base_material_id;
        if (!materialId) return true;
        
        // 1. Get all categories explicitly linked to this material
        const explicitlyAllowedIds = new Set(
            categoryConstraints
                .filter((c: Record<string, unknown>) => c.material_id === materialId)
                .map((c: Record<string, unknown>) => c.category_id as string)
        );

        // 2. If NO constraints exist for this material, everything is allowed?
        // Actually, if we use it as a "Niche filter", if a material has constraints, 
        // we only show those and their children.
        // If it has NO constraints, we show everything.
        if (explicitlyAllowedIds.size === 0) return true;

        // 3. Check if catId or any of its ancestors are in explicitlyAllowedIds
        let current: unknown = allCategories.find((c: unknown) => c.id === catId);
        while (current) {
            if (explicitlyAllowedIds.has(current.id)) return true;
            if (!current.parent_id) break;
            current = allCategories.find((c: unknown) => c.id === current.parent_id);
        }
        
        return false;
    };

    // --- Progressive Disclosure ---
    const hasCategory = (data.categoryIds || []).length > 0;

    return (
        <div className="p-6 md:p-8 h-full overflow-y-auto space-y-4 animate-in slide-in-from-left duration-500">
            {/* ═══ 1. IDENTIFICAÇÃO ═══ */}
            <div className="space-y-3">
                <PanelHeader title="1. Identificação" icon={FileText} className="mb-4" />
                <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    {/* Nome do Produto */}
                    <div className="space-y-1.5 col-span-1 md:col-span-4 lg:col-span-4">
                        <Label>Nome do Produto <span className="text-destructive">*</span></Label>
                        <div className="flex gap-2">
                            <Input 
                                value={data.name || ''} 
                                onChange={(e) => onChange('name', e.target.value)} 
                                placeholder="Ex: Tábua de Pinus, Cadeira..."
                                autoFocus
                                className="h-9"
                            />
                        </div>
                    </div>

                    {/* SKU */}
                    <div className="space-y-1.5 col-span-1 md:col-span-2 lg:col-span-1">
                        <Label>SKU (Automático)</Label>
                        <Input 
                            value={data.sku_readable || ''} 
                            readOnly
                            placeholder="..."
                            className="bg-muted/50 h-9 font-mono text-xs text-muted-foreground"
                            title="Parte legível do SKU"
                        />
                    </div>

                    {/* Hash */}
                    <div className="space-y-1.5 col-span-1 md:col-span-2 lg:col-span-1">
                        <Label>Chave Hash</Label>
                        <Input 
                            value={data.sku_hash || ''} 
                            readOnly
                            placeholder="..."
                            className="bg-muted/50 h-9 font-mono text-xs text-muted-foreground"
                            title="Código único de segurança"
                        />
                    </div>
                </div>

                {/* Descrição (inline na seção Identificação) */}
                <Textarea 
                    className="min-h-[80px] resize-none"
                    placeholder="Descrição detalhada, observações técnicas, aplicação..."
                    value={data.description || ''}
                    onChange={(e) => onChange('description', e.target.value)}
                />
            </div>

            <div className="h-px bg-border/50" />

            {/* ═══ 2. CLASSIFICAÇÃO (Progressive Disclosure) ═══ */}
            <div className="space-y-3">
                <PanelHeader title="2. Classificação" icon={Box} className="mb-4" />
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* 2.1 Categorias — SEMPRE HABILITADA (Story 1.11) */}
                    <div className="space-y-1.5 transition-all duration-300">
                        <Label>Categorias <span className="text-destructive">*</span></Label>
                        <CategorySelector 
                            categories={allCategories as unknown[]}
                            selectedIds={data.categoryIds || []}
                            isLoading={isLoadingCategories}
                            isCategoryAllowed={isCategoryAllowed}
                            onSelect={handleCategoryChange}
                        />
                        {/* Visual Badge (Story 2.8) */}
                        {isDetected && (
                            <div className="mt-2 p-2 rounded-md bg-[--color-info] border border-[--color-border-info] animate-in fade-in">
                                <span className="text-xs font-semibold text-[--color-text-inverse]">
                                    📦 Tipo de Produto Detectado: <strong>{productType}</strong>
                                </span>
                            </div>
                        )}
                    </div>

                    {/* 2.2 Tipo de Material Base — Condicional por Tipo */}
                    {(productType === 'WOOD' || productType === 'GENERAL') && (
                        <div className={cn("space-y-1.5 transition-all duration-300", !hasCategory && "opacity-40 pointer-events-none")}
                             title={!hasCategory ? "Selecione pelo menos uma Categoria primeiro" : undefined}
                        >
                        <Label>Tipo de Material (Base) <span className="text-destructive">*</span></Label>
                        <Select 
                            value={data.base_material_id || ""}
                            onValueChange={(val) => {
                                // Find the selected material
                                const material = baseMaterials.find((m: Record<string, unknown>) => m.id === val);
                                if (material) {
                                    onChange('base_material_id', material.id as string);
                                    if (productType !== 'WOOD') {
                                        onChange('is_wood', false);
                                        onChange('dof_required', false);
                                        onChange('species_id', null);
                                        onChange('madeira_id', null);
                                    } else if (isWoodBaseMaterial(material)) {
                                        onChange('is_wood', true);
                                    } else {
                                        onChange('is_wood', false);
                                        onChange('dof_required', false);
                                    }
                                    
                                    // Cascading Validation: Clear categories no longer allowed for this material
                                    const currentCatIds = data.categoryIds || [];
                                    const validCatIds = currentCatIds.filter(catId => isCategoryAllowed(catId));
                                    
                                    if (validCatIds.length !== currentCatIds.length) {
                                        onChange('categoryIds', validCatIds);
                                    }
                                    
                                    const newUnit = determineDefaultUnit(validCatIds, material.id as string);
                                    if (newUnit) {
                                        onChange('uom_code', newUnit);
                                        // Sync Measurements (PRICING) with new unit
                                        const current = (data.measurements || []) as MeasurementItem[];
                                        let pricing = current.find(m => m.role === 'PRICING');
                                        if (pricing) {
                                            pricing = { ...pricing, uomCode: newUnit as string };
                                        } else {
                                            pricing = { role: 'PRICING', metric: 'DEFAULT', uomCode: newUnit as string, schemaId: 'general' };
                                        }
                                        const newMeasurements = [pricing, ...current.filter(m => m.role !== 'PRICING')];
                                        onChange('measurements', newMeasurements);
                                    }
                                }
                            }}
                            disabled={false}
                        >
                            <SelectTrigger className="h-9">
                                <SelectValue placeholder="Selecione..." />
                            </SelectTrigger>
                            <SelectContent>
                                {allowedBaseMaterials.map((mat: Record<string, unknown>) => (
                                    <SelectItem key={mat.id as string} value={mat.id as string}>
                                         <div className="flex items-center gap-2">
                                             <MaterialIcon type={mat.material_type as string} className="h-4 w-4 text-muted-foreground" />
                                             {mat.name as string}
                                         </div>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    )}

                    {/* 2.3 Materiais (Composição) — Condicional por Tipo */}
                    {(productType === 'FURNITURE' || productType === 'MATERIAL' || productType === 'GENERAL') && (
                        <div className={cn("space-y-1.5 transition-all duration-300", !hasCategory && "opacity-40 pointer-events-none")}
                             title={!hasCategory ? "Selecione pelo menos uma Categoria primeiro" : undefined}
                        >
                            <Label>Materiais (Composição)</Label>
                            <div className="flex flex-wrap gap-2 p-1.5 border rounded-md bg-background min-h-[36px] focus-within:ring-1 focus-within:ring-ring items-center">
                                {(data.materials || []).map((material: string) => (
                                    <Badge key={material} variant="secondary" className="gap-1 pl-1 pr-1 py-0 text-[10px] leading-tight h-5">
                                        {material} 
                                        <X 
                                            className="h-3 w-3 cursor-pointer hover:text-destructive hover:bg-destructive/10 rounded-full p-0.5" 
                                            onClick={() => {
                                                const newMaterials = data.materials.filter((t: string) => t !== material);
                                                onChange('materials', newMaterials);
                                            }} 
                                        />
                                    </Badge>
                                ))}
                                
                                <Popover open={openMaterialCombobox} onOpenChange={setOpenMaterialCombobox}>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="ghost"
                                            className="h-5 text-[10px] px-1.5 text-muted-foreground hover:text-foreground"
                                        >
                                            <Plus className="mr-1 h-2.5 w-2.5" />
                                            Add...
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-[300px] p-0" align="start">
                                        <Command>
                                            <CommandInput placeholder="Buscar material..." />
                                            <CommandList>
                                                <CommandEmpty>Nenhum material encontrado.</CommandEmpty>
                                                <CommandGroup heading="Materiais Disponíveis">
                                                    {(availableMaterials || []).map((material: Record<string, unknown>) => {
                                                        const isSelected = (data.materials || []).includes(material.name);
                                                        if (isSelected) return null;
                                                        return (
                                                            <CommandItem
                                                                key={material.id as string}
                                                                value={material.name as string}
                                                                onSelect={() => {
                                                                    onChange('materials', [...(data.materials || []), material.name]);
                                                                    setOpenMaterialCombobox(false);
                                                                }}
                                                            >
                                                                {material.name as string}
                                                            </CommandItem>
                                                        );
                                                    })}
                                                </CommandGroup>
                                            </CommandList>
                                        </Command>
                                    </PopoverContent>
                                </Popover>
                            </div>
                    </div>
                    )}

                    {/* 2.3a Controle DOF — regra operacional do produto */}
                    {data.is_wood && (
                        <div className="space-y-1.5 transition-all duration-300 animate-in fade-in slide-in-from-top-2">
                            <Label htmlFor="catalog-dof-required">Controle DOF</Label>
                            <div className="flex h-9 items-center justify-between rounded-md border bg-background px-3">
                                <span className="text-xs font-medium text-muted-foreground">
                                    {data.dof_required ? "Madeira com DOF" : "Madeira sem DOF"}
                                </span>
                                <Switch
                                    id="catalog-dof-required"
                                    checked={!!data.dof_required}
                                    onCheckedChange={(checked) => {
                                        onChange('is_wood', true);
                                        onChange('dof_required', checked);
                                    }}
                                    aria-label="Exigir DOF para este produto"
                                />
                            </div>
                            <p className="text-[10px] text-muted-foreground">
                                Ative apenas para madeira que precisa entrar e vender vinculada a lote/documento DOF.
                            </p>
                        </div>
                    )}

                    {/* 2.3b Essência — visível quando o produto é madeira OU exige DOF */}
                    {(data.is_wood || data.dof_required) && (
                        <div className="space-y-1.5 transition-all duration-300 animate-in fade-in slide-in-from-top-2">
                            <Label>
                                Essência
                                {data.dof_required && <span className="text-destructive"> *</span>}
                            </Label>
                            <Select
                                value={data.species_id || data.madeira_id || ""}
                                onValueChange={(val) => onChange('species_id', val)}
                            >
                                <SelectTrigger className="h-9">
                                    <SelectValue placeholder={speciesList.length === 0 ? "Nenhuma essência cadastrada" : "Selecione a essência..."} />
                                </SelectTrigger>
                                <SelectContent>
                                    {speciesList.map((s: { id: string; popular_name: string }) => (
                                        <SelectItem key={s.id} value={s.id}>
                                            {s.popular_name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {data.dof_required && !(data.species_id || data.madeira_id) && (
                                <p className="text-[10px] text-destructive">DOF exige a seleção da essência.</p>
                            )}
                        </div>
                    )}

                    {/* 2.4 Etiquetas (Tags) — SÓ habilitado quando Categoria preenchido */}
                    <div className={cn("space-y-1.5 transition-all duration-300", !hasCategory && "opacity-40 pointer-events-none")}
                         title={!hasCategory ? "Selecione pelo menos uma Categoria primeiro" : undefined}
                    >
                            <Label>Etiquetas (Tags)</Label>
                            <div className="flex flex-wrap gap-2 p-1.5 border rounded-md bg-background min-h-[36px] focus-within:ring-1 focus-within:ring-ring items-center">
                                {(data.tags || []).map((tag: string) => (
                                    <Badge key={tag} variant="outline" className="gap-1 pl-1 pr-1 py-0 text-[10px] bg-yellow-500/10 text-yellow-600 border-yellow-200 h-5">
                                        {tag} 
                                        <X 
                                            className="h-3 w-3 cursor-pointer hover:text-destructive hover:bg-destructive/10 rounded-full p-0.5" 
                                            onClick={() => {
                                                const newTags = data.tags.filter((t: string) => t !== tag);
                                                onChange('tags', newTags);
                                            }} 
                                        />
                                    </Badge>
                                ))}
                                
                                <Popover open={openTagsCombobox} onOpenChange={setOpenTagsCombobox}>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="ghost"
                                            className="h-5 text-[10px] px-1.5 text-muted-foreground hover:text-foreground"
                                        >
                                            <Plus className="mr-1 h-2.5 w-2.5" />
                                            Add...
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-[300px] p-0" align="start">
                                        <Command>
                                            <CommandInput placeholder="Buscar tag..." />
                                            <CommandList>
                                                <CommandEmpty>Nenhuma tag encontrada.</CommandEmpty>
                                                <CommandGroup heading="Tags Disponíveis">
                                                    {(availableTags || []).map((tag: Record<string, unknown>) => {
                                                        const isSelected = (data.tags || []).includes(tag.name);
                                                        if (isSelected) return null;
                                                        return (
                                                            <CommandItem
                                                                key={tag.id as string}
                                                                value={tag.name as string}
                                                                onSelect={() => {
                                                                    onChange('tags', [...(data.tags || []), tag.name]);
                                                                    setOpenTagsCombobox(false);
                                                                }}
                                                            >
                                                                {tag.name as string}
                                                            </CommandItem>
                                                        );
                                                    })}
                                                </CommandGroup>
                                            </CommandList>
                                        </Command>
                                    </PopoverContent>
                                </Popover>
                            </div>
                    </div>
                </div>
            </div>

            <div className="h-px bg-border" />

            {/* ═══ 3. DEFINIÇÕES DE MEDIÇÃO ═══ */}
            {currentCompanyId && hasCategory && (
                <div className="space-y-4 animate-in fade-in slide-in-from-top-4 duration-500">
                    <PanelHeader title="3. Definições de Medição" icon={Ruler} className="mb-4" />
                    
                    {categoryContext?.schema && !isCustomizing ? (
                        <div className="border rounded-lg p-4 bg-blue-500/5 border-blue-200/50 space-y-3 animate-in fade-in zoom-in-95">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <Badge className="bg-blue-600 hover:bg-blue-700">Padrão da Categoria</Badge>
                                    <span className="text-sm font-medium text-blue-900">{categoryContext.schema.name}</span>
                                </div>
                                <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    className="h-8 text-[11px] text-blue-700 hover:text-blue-800 hover:bg-blue-100/50"
                                    onClick={() => setIsCustomizing(true)}
                                >
                                    Personalizar Medições
                                </Button>
                            </div>
                            
                            <div className="flex flex-wrap gap-4 text-xs text-blue-800/80">
                                <div className="flex items-center gap-1.5">
                                    <span className="font-semibold">Estoque:</span>
                                    <span>{categoryContext.schema.default_stock_uom_code || 'un'}</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <span className="font-semibold">Venda:</span>
                                    <span>{categoryContext.schema.default_stock_uom_code || 'un'}</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <span className="font-semibold">Logística:</span>
                                    <span>{(categoryContext.schema.default_logistics_profile as unknown[])?.length || 0} métricas</span>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {!categoryContext?.schema && data.uom_code && !isPricingTouched && !isLogisticsTouched && (
                                <div className="flex items-center gap-2 px-1">
                                    <Badge variant="outline" className="bg-amber-50 text-amber-600 border-amber-200 text-[10px]">
                                        Unidade sugerida pelo material
                                    </Badge>
                                </div>
                            )}
                            
                            {hasDerivedConflict && (
                                <div className="p-3 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center justify-between">
                                    <span>Medições personalizadas — não atualizadas automaticamente pela categoria.</span>
                                    <Button 
                                        variant="ghost" 
                                        size="sm" 
                                        className="h-7 text-[10px] text-amber-700 hover:bg-amber-100"
                                        onClick={() => {
                                            setIsPricingTouched(false);
                                            setIsLogisticsTouched(false);
                                            setIsCustomizing(false);
                                        }}
                                    >
                                        Sincronizar com Categoria
                                    </Button>
                                </div>
                            )}
                            
                            <MeasurementManager 
                                value={data.measurements || []}
                                onChange={(val: MeasurementItem[]) => {
                                    onChange('measurements', val);
                                    // Sync Legacy uom_code: when PRICING measurement changes, update uom_code
                                    const pricing = val.find(m => m.role === 'PRICING');
                                    if (pricing && pricing.uomCode) {
                                        onChange('uom_code', pricing.uomCode);
                                    }
                                }}
                                companyId={currentCompanyId}
                                categoryId={selectedCategoryId || undefined}
                                allUnits={allUnits}
                                categoryRestrictedUnits={allowedUnitsContext?.categoryAllowed || []}
                                schemaRestrictedUnits={allowedUnitsContext?.schemaAllowed || []}
                                pricingTouched={isPricingTouched}
                                logisticsTouched={isLogisticsTouched}
                                onPricingTouchedChange={setIsPricingTouched}
                                onLogisticsTouchedChange={setIsLogisticsTouched}
                                useWoodCanonicalUnits={!!data.is_wood}
                            />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
