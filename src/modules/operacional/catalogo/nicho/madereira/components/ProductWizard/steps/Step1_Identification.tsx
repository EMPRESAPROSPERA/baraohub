import React from "react";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Badge } from "@/core/ui/library/badge";
import { Textarea } from "@/core/ui/library/textarea";
import { X, Box, Ruler, LayoutGrid, Scale, Pipette } from "lucide-react";
import { WallSection } from "@/core/ui/Layout/WallFormLayout";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { MeasurementManager, MeasurementItem } from "./MeasurementManager";

export const Step1_Identification = ({ data, updateData, currentCompanyId }: any) => {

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

    // --- NEW: Fetch Core Units ---
    const { data: allUnits = [] } = useQuery({
        queryKey: ['core-units', currentCompanyId],
        queryFn: async () => {
             // Fetch from core table or units table. 
             // Ideally this should come from a centralized hook or repo, but fetching directly here for now to match pattern.
             // Using 'units' table (public) or specific view?
             // Let's assume public.units or core_units view as per other components
             const { data, error } = await supabase.from('units').select('code, label, type').order('code'); // Adjust if table name differs
             if(error) return [];
             return data;
        },
        enabled: !!currentCompanyId
    });

    // --- NEW: Fetch Schema Rules & Category Restrictions ---
    const selectedCategoryId = data.categoryPath && data.categoryPath.length > 0 
        ? data.categoryPath[data.categoryPath.length - 1] 
        : data.categoryId;

    const { data: allowedUnitsContext } = useQuery({
        queryKey: ['category-allowed-units', selectedCategoryId],
        queryFn: async () => {
             if (!selectedCategoryId) return { schemaAllowed: [], categoryAllowed: [] };
             
             // 1. Get Category Info for Schema ID
             const { data: catData } = await supabase.from(TABLES.CATEGORIES).select('dimension_schema').eq('id', selectedCategoryId).single();
             const schemaId = catData?.dimension_schema;

             // 2. Get Schema Allowed Units
             let schemaAllowed: string[] = [];
             if (schemaId && schemaId !== 'general') {
                 // Check if it's UUID
                 if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(schemaId)) {
                     const { data: sa } = await supabase
                        .from('catalog_dimension_schema_allowed_units')
                        .select('uom_code')
                        .eq('schema_id', schemaId)
                        .eq('is_active', true);
                     if (sa) schemaAllowed = sa.map(r => r.uom_code);
                 }
             }

             // 3. Get Category Allowed Units (Heritage - Not fully implemented deep search here implies direct check or we rely on backend mainly. 
             // But for UI, let's just check direct category allowed units if available, or rely on schema mostly for this task. 
             // To be robust: fetch allowed_units table for this category.
             const { data: ca } = await supabase
                .from('mod_stock_category_allowed_units')
                .select('uom_code')
                .eq('category_id', selectedCategoryId)
                .eq('hub_company_id', currentCompanyId);
             
             const categoryAllowed = ca ? ca.map(r => r.uom_code) : [];

             return { schemaAllowed, categoryAllowed };
        },
        enabled: !!selectedCategoryId
    });

    const filteredUnits = React.useMemo(() => {
        // Fallback to a hardcoded list if allUnits is not loaded or empty
        const fallbackUnits = [
            { value: 'un', label: 'Unidade (un)', type: 'UNITARY' },
            { value: 'm', label: 'Metro Linear (m)', type: 'UNITARY' },
            { value: 'm2', label: 'Metro Quadrado (m²)', type: 'DIMENSIONAL' },
            { value: 'm3', label: 'Metro Cúbico (m³)', type: 'DIMENSIONAL' },
            { value: 'kg', label: 'Quilograma (kg)', type: 'UNITARY' },
            { value: 'l', label: 'Litro (l)', type: 'UNITARY' },
        ];

        let available = allUnits.length > 0 ? allUnits.map((u:any) => ({ value: u.code, label: `${u.label} (${u.code})`, type: u.type || 'UNITARY' })) : fallbackUnits;

        if (!allowedUnitsContext) return available; // Return current available if context is not loaded

        const { schemaAllowed, categoryAllowed } = allowedUnitsContext;

        if (schemaAllowed && schemaAllowed.length > 0) {
            available = available.filter((u:any) => schemaAllowed.includes(u.value));
        }

        if (categoryAllowed && categoryAllowed.length > 0) {
             available = available.filter((u:any) => categoryAllowed.includes(u.value));
        }

        return available;
    }, [allUnits, allowedUnitsContext]);

    // Effect to clear invalid unit on Category Change
    React.useEffect(() => {
        if (data.commercialUomCode && filteredUnits.length > 0) {
            const currentIsValid = filteredUnits.some((u:any) => u.value === data.commercialUomCode);
            if (!currentIsValid) {
                 // Warn and Clear
                 // toast({ title: "Unidade alterada", description: `A unidade anterior não é compatível com a nova categoria.`, duration: 3000 });
                 // updateData('commercialUomCode', ""); // Or set to first available?
                 // Let's set to first available or empty
                 // updateData('commercialUomCode', "");
            }
        }
    }, [filteredUnits, data.commercialUomCode]); // Be careful with loops here. 
    // Actually handleCategoryChange is better place for this logic to avoid effect loops.


    const [currentTag, setCurrentTag] = React.useState("");
    const handleAddTag = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && currentTag.trim()) {
            e.preventDefault();
            if (!data.tags.includes(currentTag.trim())) {
                updateData('tags', [...data.tags, currentTag.trim()]);
            }
            setCurrentTag("");
        }
    };
    const removeTag = (tag: string) => {
        updateData('tags', data.tags.filter((t: string) => t !== tag));
    };

    const handleCategoryChange = (val: string, level: number) => {
        let newPath = [...(data.categoryPath || [])];
        if (val === "none") {
            newPath = newPath.slice(0, level);
        } else {
            newPath = [...newPath.slice(0, level), val];
        }
        updateData('categoryPath', newPath);

        // Logic for default unit (Gold Standard: Category -> Material Type Fallback)
        if (val !== "none") {
             const selectedCat = allCategories.find((c: any) => c.id === val);
             
             if (selectedCat?.default_uom_code) {
                 // Update Legacy
                 updateData('commercialUomCode', selectedCat.default_uom_code);
                 
                 // Update Measurements (Pricing) Sync
                 const current = (data.measurements || []) as MeasurementItem[];
                 let pricing = current.find(m => m.role === 'PRICING');
                 if (pricing) {
                    pricing = { ...pricing, uomCode: selectedCat.default_uom_code, schemaId: selectedCat.dimension_schema || 'general' };
                 } else {
                    pricing = { role: 'PRICING', metric: 'DEFAULT', uomCode: selectedCat.default_uom_code, schemaId: selectedCat.dimension_schema || 'general' };
                 }
                 const newMeasurements = [pricing, ...current.filter(m => m.role !== 'PRICING')];
                 updateData('measurements', newMeasurements);

                 updateData('uomSource', 'category');
             } else {
                 if (data.uomSource === 'category') {
                     updateData('uomSource', 'unset');
                 }
             }
        }
    };

    const units = [
        { value: 'un', label: 'Unidade (un)', type: 'UNITARY' },
        { value: 'm', label: 'Metro Linear (m)', type: 'UNITARY' },
        { value: 'm2', label: 'Metro Quadrado (m²)', type: 'DIMENSIONAL' },
        { value: 'm3', label: 'Metro Cúbico (m³)', type: 'DIMENSIONAL' },
        { value: 'kg', label: 'Quilograma (kg)', type: 'UNITARY' },
        { value: 'l', label: 'Litro (l)', type: 'UNITARY' },
    ];

    return (
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
             
             {/* 1. Classificação */}
             <WallSection title="1. Classificação">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label>Tipo de Material</Label>
                        <Select 
                            value={data.is_wood ? "WOOD" : "GENERAL"}
                            onValueChange={(val) => {
                                const isWood = val === "WOOD";
                                updateData('is_wood', isWood);
                                
                                // Default logic: Wood -> m3/Dimensional, General -> un/Unitary usually
                                // Só sugere se categoria não decidiu e usuário não decidiu manualmente
                                const shouldSuggest = data.uomSource !== 'category' && data.uomSource !== 'manual';
                                
                                if (isWood) {
                                    updateData('inventory_type', 'DIMENSIONAL');
                                    updateData('material', 'Madeira');
                                    if (shouldSuggest) {
                                        updateData('commercialUomCode', 'm3');
                                        updateData('uomSource', 'material');
                                    }
                                } else {
                                    updateData('inventory_type', 'UNITARY');
                                    if (shouldSuggest) {
                                        updateData('commercialUomCode', 'un');
                                        updateData('uomSource', 'material');
                                    }
                                }
                            }}
                        >
                            <SelectTrigger className="bg-background h-11">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="GENERAL">📦 Item Geral / Construção</SelectItem>
                                <SelectItem value="WOOD">🌲 Madeira / Dimensional</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
             </WallSection>

             {/* 2. Identificação */}
             <WallSection title="2. Identificação">
                <div className="grid grid-cols-12 gap-6">
                    <div className="col-span-12 md:col-span-6 space-y-2">
                        <Label>Nome do Item <span className="text-red-500">*</span></Label>
                        <Input 
                            value={data.name} 
                            onChange={(e) => updateData('name', e.target.value)}
                            placeholder="Ex: Tábua de Pinus, Cimento CP II..."
                            className="bg-background h-11"
                        />
                    </div>
                     <div className="col-span-6 md:col-span-6 space-y-2">
                        <Label>SKU (Automático)</Label>
                        <Input 
                            value={data.sku} 
                            onChange={(e) => updateData('sku', e.target.value)}
                            className="font-mono bg-muted/50 h-11"
                            readOnly
                        />
                    </div>
                </div>
             </WallSection>

             {/* 3. Categorização */}
             <WallSection title="3. Categorização">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <div className="space-y-2">
                        <Label>Categoria Principal</Label>
                        <Select 
                             value={data.categoryPath?.[0] || ""} 
                             onValueChange={(v) => handleCategoryChange(v, 0)}
                        >
                            <SelectTrigger className="bg-background h-11"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                            <SelectContent>
                                {allCategories.filter((c: any) => !c.parent_id).map((c: any) => (
                                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        
                        {/* SubCategory */}
                        {data.categoryPath?.length > 0 && (() => {
                             const parentId = data.categoryPath[0];
                             const subs = allCategories.filter((c: any) => c.parent_id === parentId);
                             if (subs.length === 0) return null;
                             return (
                                <Select 
                                    value={data.categoryPath?.[1] || ""} 
                                    onValueChange={(v) => handleCategoryChange(v, 1)}
                                >
                                    <SelectTrigger className="mt-2 bg-background h-11"><SelectValue placeholder="Sub-categoria..." /></SelectTrigger>
                                    <SelectContent>
                                        {subs.map((c: any) => (
                                            <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                             );
                        })()}
                    </div>

                    <div className="space-y-2">
                        <Label>Tags de Busca</Label>
                        <div className="flex flex-wrap gap-2 p-2 px-3 border rounded-md bg-background min-h-[44px] focus-within:ring-1 focus-within:ring-primary/30 items-center">
                            {data.tags.map((tag: string) => (
                                <Badge key={tag} variant="secondary" className="gap-1 px-2 py-1">
                                    {tag} <X className="h-3 w-3 cursor-pointer" onClick={() => removeTag(tag)} />
                                </Badge>
                            ))}
                            <Input 
                                className="flex-1 bg-transparent border-none shadow-none outline-none min-w-[100px] h-auto p-0 focus-visible:ring-0 text-sm"
                                placeholder={data.tags.length === 0 ? "Digite tags..." : ""}
                                value={currentTag}
                                onChange={(e) => setCurrentTag(e.target.value)}
                                onKeyDown={handleAddTag}
                            />
                        </div>
                    </div>
                </div>
             </WallSection>

             {/* 3.1 Medições */}
             <WallSection title="Definições de Medição">
                 <MeasurementManager 
                    value={data.measurements || []}
                    onChange={(val) => {
                        updateData('measurements', val);
                        // Sync Legacy
                        const pricing = val.find(m => m.role === 'PRICING');
                        if (pricing && pricing.uomCode) {
                            updateData('commercialUomCode', pricing.uomCode);
                        }
                    }}
                    companyId={currentCompanyId}
                    categoryId={selectedCategoryId}
                    allUnits={allUnits}
                    categoryRestrictedUnits={allowedUnitsContext?.categoryAllowed || []}
                    schemaRestrictedUnits={allowedUnitsContext?.schemaAllowed || []}
                 />
             </WallSection>

             {/* 4. Informações Adicionais */}
             <WallSection title="4. Informações Adicionais">
                <Textarea 
                    className="min-h-[100px] bg-background resize-none"
                    placeholder="Descrição detalhada do produto..."
                    value={data.description}
                    onChange={(e) => updateData('description', e.target.value)}
                />
             </WallSection>
        </div>
    );
};
