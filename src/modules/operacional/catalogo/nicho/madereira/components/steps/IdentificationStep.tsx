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
import { Check, Plus, X, Box, Tag, FileText } from "lucide-react";
import { PanelHeader } from "@/core/ui/Layout/module-ui";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/core/ui/library/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/core/ui/library/popover";
import { cn } from "@/core/ui/utils";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { MaterialIcon } from "../utils/MaterialIcons";

interface IdentificationStepProps {
    formData: any;
    onUpdate: (field: string, value: any) => void;
}

export const IdentificationStep = ({ 
    formData, 
    onUpdate, 
}: IdentificationStepProps) => {
    
    const [openMaterialCombobox, setOpenMaterialCombobox] = useState(false);
    const [openCategoryCombobox, setOpenCategoryCombobox] = useState(false);
    const [openTagsCombobox, setOpenTagsCombobox] = useState(false);
    
    // Get Company Context
    const { data: companyData } = useCompanyScope();
    const currentCompanyId = companyData?.companyId;

    // --- Data Fetching ---
    
    // 1. Categories
    const { data: allCategories = [] } = useQuery({
        queryKey: ['catalog-categories', currentCompanyId],
        queryFn: async () => {
             if (!currentCompanyId) return [];
             const { data } = await supabase
                .from(TABLES.CATEGORIES)
                .select('*')
                .eq('hub_company_id', currentCompanyId)
                .order('name');
             return data || [];
        },
        enabled: !!currentCompanyId
    });

    // 2. Materials
    const { data: availableMaterials = [] } = useQuery({
        queryKey: ['catalog-materials', currentCompanyId],
        queryFn: async () => {
             if (!currentCompanyId) return [];
             const { data } = await supabase
                .from(TABLES.STOCK_MATERIALS)
                .select('*')
                .eq('hub_company_id', currentCompanyId)
                .order('name');
             return data || [];
        },
        enabled: !!currentCompanyId
    });

    // 2.a Base Materials (For Type Selection)
    const { data: baseMaterials = [] } = useQuery({
        queryKey: ['catalog-base-materials', currentCompanyId],
        queryFn: async () => {
             if (!currentCompanyId) return [];
             const { data } = await supabase
                .from(TABLES.STOCK_MATERIALS)
                .select('*')
                .eq('hub_company_id', currentCompanyId)
                .eq('is_base_material', true)
                .order('name');
             return data || [];
        },
        enabled: !!currentCompanyId
    });

    // 3. Tags
    const { data: availableTags = [] } = useQuery({
        queryKey: ['catalog-tags', currentCompanyId],
        queryFn: async () => {
             if (!currentCompanyId) return [];
             const { data } = await supabase
                .from(TABLES.STOCK_TAGS)
                .select('*')
                .eq('hub_company_id', currentCompanyId)
                .order('name');
             return data || [];
        },
        enabled: !!currentCompanyId
    });
    
    // 4. Category Constraints (Allowed Materials)
    const { data: categoryConstraints = [] } = useQuery({
        queryKey: ['category-constraints', currentCompanyId],
        queryFn: async () => {
             if (!currentCompanyId) return [];
             const { data } = await supabase
                .from(TABLES.CATEGORY_ALLOWED_MATERIALS)
                .select('*');
             return data || [];
        },
        enabled: !!currentCompanyId
    });

    // Helper for Category Tree
    const flatCategoriesWithLevel = React.useMemo(() => {
        const buildTree = (parentId: string | null = null, level = 0): any[] => {
          return (allCategories || [])
            .filter((cat: any) => cat.parent_id === parentId)
            .map((cat: any) => ({
              ...cat,
              level,
              children: buildTree(cat.id, level + 1)
            }));
        };
        const tree = buildTree();
        const flat: any[] = [];
        const traverse = (nodes: any[]) => {
          nodes.forEach(node => {
            flat.push(node);
            if (node.children && node.children.length > 0) traverse(node.children);
          });
        };
        traverse(tree);
        return flat;
    }, [allCategories]);

    // Helper to determine Default Unit
    const determineDefaultUnit = (categoryIds: string[], materialId: string | null) => {
        // 1. Check Categories (Priority)
        for (const catId of categoryIds) {
            const cat = allCategories.find((c: any) => c.id === catId);
            if (cat && cat.default_unit) return cat.default_unit;
        }

        // 2. Check Material (Fallback)
        if (materialId) {
            const mat = baseMaterials.find((m: any) => m.id === materialId);
            if (mat && mat.default_unit) return mat.default_unit;
        }

        return null; // No default found
    };

    // Helper: Get Allowed Materials based on Selected Categories (Intersection Constraint)
    const allowedBaseMaterials = React.useMemo(() => {
        const selectedCatIds = formData.categoryIds || [];
        if (selectedCatIds.length === 0) return baseMaterials;

        let allowedIds: Set<string> | null = null;
        
        for (const catId of selectedCatIds) {
            const constraints = categoryConstraints.filter((c: any) => c.category_id === catId);
            if (constraints.length > 0) {
                const materialIds = new Set(constraints.map((c: any) => c.material_id));
                if (allowedIds === null) {
                    allowedIds = materialIds;
                } else {
                    // Intersection: Product must be valid for ALL selected categories
                    allowedIds = new Set([...allowedIds].filter(x => materialIds.has(x)));
                }
            }
        }
        
        if (allowedIds === null) return baseMaterials; // No categories had restrictions
        return baseMaterials.filter((m: any) => allowedIds!.has(m.id));
    }, [formData.categoryIds, baseMaterials, categoryConstraints]);

    // Helper: Check if Category is allowed for selected Material
    const isCategoryAllowed = (catId: string) => {
        const materialId = formData.base_material_id;
        if (!materialId) return true;
        
        const constraints = categoryConstraints.filter((c: any) => c.category_id === catId);
        if (constraints.length === 0) return true; // Category allows anything
        
        return constraints.some((c: any) => c.material_id === materialId);
    };

    return (
        <div className="p-6 md:p-8 h-full overflow-y-auto space-y-4 animate-in slide-in-from-left duration-500">
            {/* Section: Classificação e Material */}
            <div className="space-y-3">
                <PanelHeader title="1. Classificação e Grupo" icon={Box} className="mb-4" />
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        {/* 1. Material Base */}
                        <div className="space-y-1.5">
                        <Label>Tipo de Material (Base)</Label>
                        <Select 
                            value={formData.base_material_id || ""}
                            onValueChange={(val) => {
                                // Find the selected material
                                const material = baseMaterials.find((m: any) => m.id === val);
                                if (material) {
                                    onUpdate('base_material_id', material.id);
                                    // A product is wood if it requires DOF OR if its material type is explicitly 'wood'
                                    const isWood = material.requires_dof || material.material_type === 'wood';
                                    onUpdate('is_wood', isWood);
                                    
                                    const newUnit = determineDefaultUnit(formData.categoryIds || [], material.id);
                                    if (newUnit) onUpdate('uom_code', newUnit);
                                }
                            }}
                            disabled={false}
                        >
                            <SelectTrigger className="h-9">
                                <SelectValue placeholder="Selecione..." />
                            </SelectTrigger>
                            <SelectContent>
                                {allowedBaseMaterials.map((mat: any) => (
                                    <SelectItem key={mat.id} value={mat.id}>
                                         <div className="flex items-center gap-2">
                                             <MaterialIcon type={mat.material_type} className="h-4 w-4 text-muted-foreground" />
                                             {mat.name}
                                         </div>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                        {/* 2. Materiais (Composição) */}
                        <div className="space-y-1.5">
                            <Label>Materiais (Composição)</Label>
                            <div className="flex flex-wrap gap-2 p-1.5 border rounded-md bg-background min-h-[36px] focus-within:ring-1 focus-within:ring-ring items-center">
                                {(formData.materials || []).map((material: string) => (
                                    <Badge key={material} variant="secondary" className="gap-1 pl-1 pr-1 py-0 text-[10px] leading-tight h-5">
                                        {material} 
                                        <X 
                                            className="h-3 w-3 cursor-pointer hover:text-destructive hover:bg-destructive/10 rounded-full p-0.5" 
                                            onClick={() => {
                                                const newMaterials = formData.materials.filter((t: string) => t !== material);
                                                onUpdate('materials', newMaterials);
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
                                                    {(availableMaterials || []).map((material: any) => {
                                                        const isSelected = (formData.materials || []).includes(material.name);
                                                        if (isSelected) return null;
                                                        return (
                                                            <CommandItem
                                                                key={material.id}
                                                                value={material.name}
                                                                onSelect={() => {
                                                                    onUpdate('materials', [...(formData.materials || []), material.name]);
                                                                    setOpenMaterialCombobox(false);
                                                                }}
                                                            >
                                                                {material.name}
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

                    {/* 3. Categorias (Multi-select) */}
                    <div className="space-y-1.5">
                        <Label>Categorias</Label>
                        <div className="flex flex-wrap gap-2 p-1.5 border rounded-md bg-background min-h-[36px] focus-within:ring-1 focus-within:ring-ring items-center">
                            {(formData.categoryIds || []).map((catId: string) => {
                                const category = allCategories.find((c: any) => c.id === catId);
                                return (
                                    <Badge key={catId} variant="outline" className="gap-1 pl-1 pr-1 py-0 text-[10px] bg-blue-500/10 text-blue-600 border-blue-200 h-5">
                                        {category?.name || '...'} 
                                        <X 
                                            className="h-3 w-3 cursor-pointer hover:text-destructive hover:bg-destructive/10 rounded-full p-0.5" 
                                            onClick={() => {
                                                const newCategoryIds = formData.categoryIds.filter((id: string) => id !== catId);
                                                onUpdate('categoryIds', newCategoryIds);

                                                const newUnit = determineDefaultUnit(newCategoryIds, formData.base_material_id);
                                                if (newUnit) onUpdate('uom_code', newUnit);
                                            }} 
                                        />
                                    </Badge>
                                );
                            })}
                            
                            <Popover open={openCategoryCombobox} onOpenChange={setOpenCategoryCombobox}>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="ghost"
                                            className="h-5 text-[10px] px-1.5 text-muted-foreground hover:text-foreground"
                                        >
                                            <Plus className="mr-1 h-2.5 w-2.5" />
                                            Selecionar...
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-[300px] p-0" align="start">
                                        <Command>
                                            <CommandInput placeholder="Buscar categoria..." />
                                            <CommandList>
                                                <CommandEmpty>Nenhuma categoria encontrada.</CommandEmpty>
                                                <CommandGroup heading="Categorias">
                                                    {(flatCategoriesWithLevel || []).map((cat: any) => {
                                                        const isSelected = (formData.categoryIds || []).includes(cat.id);
                                                        const isAllowed = isCategoryAllowed(cat.id);
                                                        
                                                        // If not allowed, we can either hide it or show as disabled
                                                        // Hiding keeps the list clean. 
                                                        if (!isAllowed && !isSelected) return null;

                                                        return (
                                                            <CommandItem
                                                                key={cat.id}
                                                                value={cat.name}
                                                                disabled={!isAllowed}
                                                                onSelect={() => {
                                                                    if (!isAllowed) return; // Prevent selection if somehow clicked
                                                                    
                                                                    if (isSelected) {
                                                                        const newCategoryIds = formData.categoryIds.filter((id: string) => id !== cat.id);
                                                                        onUpdate('categoryIds', newCategoryIds);

                                                                        const newUnit = determineDefaultUnit(newCategoryIds, formData.base_material_id);
                                                                        if (newUnit) onUpdate('uom_code', newUnit);
                                                                    } else {
                                                                        const newCategoryIds = [...(formData.categoryIds || []), cat.id];
                                                                        onUpdate('categoryIds', newCategoryIds);

                                                                        const newUnit = determineDefaultUnit(newCategoryIds, formData.base_material_id);
                                                                        if (newUnit) onUpdate('uom_code', newUnit);
                                                                    }
                                                                }}
                                                            >
                                                                <div className={cn("flex items-center gap-2 w-full", !isAllowed && "opacity-50 grayscale")}>
                                                                    <Check className={cn("h-4 w-4 shrink-0", isSelected ? "opacity-100" : "opacity-0")} />
                                                                     <span style={{ paddingLeft: `${cat.level * 12}px` }} className="text-xs truncate">
                                                                        {cat.name} {!isAllowed && "(Material Incompatível)"}
                                                                     </span>
                                                                </div>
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

                    {/* 4. Etiquetas (Tags) */}
                    <div className="space-y-1.5">
                            <Label>Etiquetas (Tags)</Label>
                            <div className="flex flex-wrap gap-2 p-1.5 border rounded-md bg-background min-h-[36px] focus-within:ring-1 focus-within:ring-ring items-center">
                                {(formData.tags || []).map((tag: string) => (
                                    <Badge key={tag} variant="outline" className="gap-1 pl-1 pr-1 py-0 text-[10px] bg-yellow-500/10 text-yellow-600 border-yellow-200 h-5">
                                        {tag} 
                                        <X 
                                            className="h-3 w-3 cursor-pointer hover:text-destructive hover:bg-destructive/10 rounded-full p-0.5" 
                                            onClick={() => {
                                                const newTags = formData.tags.filter((t: string) => t !== tag);
                                                onUpdate('tags', newTags);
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
                                                    {(availableTags || []).map((tag: any) => {
                                                        const isSelected = (formData.tags || []).includes(tag.name);
                                                        if (isSelected) return null;
                                                        return (
                                                            <CommandItem
                                                                key={tag.id}
                                                                value={tag.name}
                                                                onSelect={() => {
                                                                    onUpdate('tags', [...(formData.tags || []), tag.name]);
                                                                    setOpenTagsCombobox(false);
                                                                }}
                                                            >
                                                                {tag.name}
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

            <div className="h-px bg-border/50" />

            {/* Section: Identificação */}
            <div className="space-y-3">
                <PanelHeader title="2. Identificação Básica" icon={FileText} className="mb-4" />
                <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    <div className="space-y-1.5 col-span-1 md:col-span-2 lg:col-span-3">
                        <Label>Nome do Produto <span className="text-destructive">*</span></Label>
                        <div className="flex gap-2">
                            <Input 
                                value={formData.name || ''} 
                                onChange={(e) => onUpdate('name', e.target.value)} 
                                placeholder="Ex: Tábua de Pinus, Cadeira..."
                                autoFocus
                                className="h-9"
                            />
                        </div>
                    </div>
                    
                    <div className="space-y-1.5">
                        <Label>Unidade</Label>
                        <Select 
                            value={formData.uom_code} 
                            onValueChange={(v) => onUpdate('uom_code', v)}
                        >
                            <SelectTrigger className="h-9"><SelectValue placeholder="..." /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="un">un</SelectItem>
                                <SelectItem value="m">m</SelectItem>
                                <SelectItem value="m2">m²</SelectItem>
                                <SelectItem value="m3">m³</SelectItem>
                                <SelectItem value="kg">kg</SelectItem>
                                <SelectItem value="l">l</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-1.5 col-span-1 md:col-span-2 lg:col-span-1">
                        <Label>SKU (Automático)</Label>
                        <Input 
                            value={formData.sku_readable || ''} 
                            readOnly
                            placeholder="..."
                            className="bg-muted/50 h-9 font-mono text-xs text-muted-foreground"
                            title="Parte legível do SKU"
                        />
                    </div>

                    <div className="space-y-1.5 col-span-1 md:col-span-2 lg:col-span-1">
                        <Label>Chave Hash</Label>
                        <Input 
                            value={formData.sku_hash || ''} 
                            readOnly
                            placeholder="..."
                            className="bg-muted/50 h-9 font-mono text-xs text-muted-foreground"
                            title="Código único de segurança"
                        />
                    </div>
                </div>
            </div>

            <div className="h-px bg-border" />

            {/* Section: Descrição */}
            <div className="space-y-4">
                <PanelHeader title="3. Informações Adicionais" icon={Tag} className="mb-4" />
                <Textarea 
                    className="min-h-[100px] resize-none"
                    placeholder="Descrição detalhada, observações técnicas, aplicação..."
                    value={formData.description || ''}
                    onChange={(e) => onUpdate('description', e.target.value)}
                />
            </div>
        </div>
    );
};
