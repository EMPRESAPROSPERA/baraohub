import React, { useEffect, useMemo } from "react";
import { Input } from "@/core/ui/library/input";
import { Textarea } from "@/core/ui/library/textarea";
import { Badge } from "@/core/ui/library/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/ui/library/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/core/ui/library/tabs";
import { Info, LayoutGrid, Ruler, Scale, Settings, ShieldAlert } from "lucide-react";
import { useFormContext } from "react-hook-form";
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/core/ui/library/form";
import { SearchCombobox } from "@/core/ui/components/modals/SearchCombobox";
import { MaterialIcon } from "./utils/MaterialIcons";
import { z } from "zod";

// Schema export for the parent component to use
export const categoryFormSchema = z.object({
    name: z.string().min(1, "O nome da categoria é obrigatório"),
    description: z.string().optional(),
    parentId: z.string().nullable().default("null"), // Stored as string "null" for Select initially, or actual ID. We handle "null" mapping before save.
    dimensionSchema: z.string().default("general"),
    defaultUnit: z.string().optional(),
    allowedMaterials: z.array(z.string()).default([]),
    allowedUnits: z.array(z.string()).default([])
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;

interface CategoryFormProps {
    mode: 'create' | 'edit';
    categoryId?: string; // idIfEdit
    categories: unknown[];
    materials: unknown[];
    units: unknown[];
    dynamicSchemas: unknown[];
    categoryAllowedMaterials: unknown[]; 
    categoryAllowedUnits: unknown[];
}

export const CategoryForm: React.FC<CategoryFormProps> = ({
    mode,
    categoryId,
    categories,
    materials,
    units,
    dynamicSchemas,
    categoryAllowedMaterials,
    categoryAllowedUnits,
}) => {
    const form = useFormContext<CategoryFormValues>();
    const watchParentId = form.watch("parentId");
    const watchDimensionSchema = form.watch("dimensionSchema");
    const watchAllowedUnits = form.watch("allowedUnits");
    const watchDefaultUnit = form.watch("defaultUnit");

    // --- Helpers (Hierarchy logic) ---
    
    // Flatten Tree Logic for Parent Select
    const fullFlatTree = useMemo(() => {
        const buildTree = (cats: unknown[]) => {
            const roots = cats.filter(c => !c.parent_id);
            const map = new Map(cats.map(c => [c.id, {...c, children: []}]));
            cats.forEach(c => {
                if(c.parent_id && map.has(c.parent_id)) map.get(c.parent_id).children.push(map.get(c.id));
            });
            return roots.map(r => map.get(r.id));
        };
        
        const traverse = (nodes: unknown[], level = 0, res: unknown[] = []) => {
            nodes.forEach(node => {
                res.push({ ...node, level });
                // @ts-ignore
                if (node.children) traverse(node.children, level + 1, res);
            });
            return res;
        };
        
        return traverse(buildTree(categories));
    }, [categories]);

    const getSubtreeIds = (rootId: string): string[] => {
        const ids = [rootId];
        const children = categories.filter(c => c.parent_id === rootId);
        children.forEach(c => ids.push(...getSubtreeIds(c.id)));
        return ids;
    };

    const availableParents = useMemo(() => {
        if (mode === 'create') return fullFlatTree;
        if (!categoryId) return fullFlatTree;
        const descendants = getSubtreeIds(categoryId);
        return fullFlatTree.filter(c => !descendants.includes(c.id));
    }, [fullFlatTree, mode, categoryId, categories]);


    // --- Schema Compatibility Logic ---
    const schemaAllowedUnits = useMemo(() => {
        if (!watchDimensionSchema || watchDimensionSchema === 'general') return [];
        const schema = dynamicSchemas.find(s => s.id === watchDimensionSchema);
        if (!schema || !schema.allowed_units || schema.allowed_units.length === 0) return [];
        return schema.allowed_units.map((u: unknown) => u.uom_code);
    }, [watchDimensionSchema, dynamicSchemas]);

    // Effect to warn/clear if switching schema invalidates current selection
    useEffect(() => {
        if (schemaAllowedUnits.length > 0 && watchDefaultUnit) {
            if (!schemaAllowedUnits.includes(watchDefaultUnit)) {
                form.setValue("defaultUnit", "");
                // Can't toast easily from here without hook, but visual feedback suffices in FormMessage or UI
            }
        }
    }, [schemaAllowedUnits, watchDefaultUnit, form]);


    // Computed properties for constraints
    const parent = categories.find(c => c.id === watchParentId);
    const parentSchemaId = parent?.dimension_schema;
    const parentSchema = dynamicSchemas.find(s => s.id === parentSchemaId || s.name?.toLowerCase() === parentSchemaId?.toLowerCase());

    const parentAllowedMaterialIds = useMemo(() => {
        if (!watchParentId || watchParentId === "null") return [];
        const relations = categoryAllowedMaterials.filter((r: unknown) => r.category_id === watchParentId);
        if (relations.length === 0) return [];
        return relations.map((r: unknown) => r.material_id);
    }, [watchParentId, categoryAllowedMaterials]);

    const availableMaterialsForSelection = useMemo(() => {
        if (parentAllowedMaterialIds.length === 0) return materials;
        return materials.filter(m => parentAllowedMaterialIds.includes(m.id));
    }, [materials, parentAllowedMaterialIds]);

    const isInheritingMaterials = parentAllowedMaterialIds.length > 0;

    const parentAllowedUnitCodes = useMemo(() => {
        if (!watchParentId || watchParentId === "null") return [];
        const relations = categoryAllowedUnits.filter((r: unknown) => r.category_id === watchParentId);
        if (relations.length === 0) return [];
        return relations.map((r: unknown) => r.unit_code);
    }, [watchParentId, categoryAllowedUnits]);

    const availableUnitsForSelection = useMemo(() => {
        let available = parentAllowedUnitCodes.length === 0 ? units : units.filter((u:unknown) => parentAllowedUnitCodes.includes(u.code));
        if (schemaAllowedUnits.length > 0) {
            available = available.filter((u:unknown) => schemaAllowedUnits.includes(u.code));
        }
        return available;
    }, [units, parentAllowedUnitCodes, schemaAllowedUnits]);

    const isInheritingUnits = parentAllowedUnitCodes.length > 0;
    const isSchemaRestrictedUnits = schemaAllowedUnits.length > 0;

    return (
        <Tabs defaultValue="general" className="w-full">
            <TabsList className="grid w-full grid-cols-3 mb-4">
                <TabsTrigger value="general" className="gap-2">
                    <LayoutGrid className="h-4 w-4" /> Geral
                </TabsTrigger>
                <TabsTrigger value="settings" className="gap-2">
                    <Settings className="h-4 w-4" /> Configurações
                </TabsTrigger>
                <TabsTrigger value="restrictions" className="gap-2">
                    <ShieldAlert className="h-4 w-4" /> Restrições
                </TabsTrigger>
            </TabsList>

            <TabsContent value="general" className="space-y-4 py-2 min-h-[300px]">
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-4 col-span-2">
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Nome da Categoria *</FormLabel>
                                    <FormControl>
                                        <Input
                                            {...field}
                                            onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                                            placeholder="Ex: Madeiras, Tábuas, Ferragens"
                                            autoFocus
                                            className="text-lg font-semibold"
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>
                    
                    <div className="space-y-2">
                        <FormLabel className="text-xs text-muted-foreground font-medium">Slug (URL Amigável)</FormLabel>
                        <div className="relative">
                            <Input 
                                value={form.watch('name') ? form.watch('name').normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') : ''}
                                readOnly 
                                disabled
                                className="bg-muted/50 font-mono text-xs h-9 pl-8"
                            />
                            <div className="absolute left-2.5 top-2.5 text-muted-foreground">
                                <span className="text-xs">/</span>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <FormField
                            control={form.control}
                            name="parentId"
                            render={({ field }) => {
                                // Maps empty to "null"
                                const mappedValue = field.value && field.value !== "null" ? field.value : "";
                                
                                return (
                                    <FormItem className="flex flex-col pt-1">
                                        <FormLabel>Categoria Pai (Opcional)</FormLabel>
                                        <SearchCombobox
                                            items={availableParents}
                                            value={mappedValue}
                                            onSelect={(id) => field.onChange(id || "null")}
                                            getLabel={(cat) => {
                                                const indentation = cat.level > 0 ? "└ " : "";
                                                return `${indentation}${cat.name}`;
                                            }}
                                            getId={(cat) => cat.id}
                                            placeholder="Sem categoria pai (raiz)"
                                            searchPlaceholder="Buscar categoria..."
                                        />
                                        <FormMessage />
                                    </FormItem>
                                );
                            }}
                        />
                    </div>

                    <div className="space-y-2 col-span-2">
                        <FormField
                            control={form.control}
                            name="description"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Descrição</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            {...field}
                                            value={field.value || ""}
                                            rows={4}
                                            placeholder="Descreva brevemente o que esta categoria agrupa..."
                                            className="resize-none"
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>
                </div>
            </TabsContent>

            <TabsContent value="settings" className="space-y-6 py-2 min-h-[300px]">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4 p-4 border rounded-lg bg-muted/20">
                        <div className="flex items-center gap-2 mb-2">
                            <Ruler className="h-5 w-5 text-primary" />
                            <h4 className="font-semibold text-sm">Padrão Dimensional</h4>
                        </div>
                        
                        <FormField
                            control={form.control}
                            name="dimensionSchema"
                            render={({ field }) => (
                                <FormItem>
                                    <div className="flex items-center justify-between">
                                        <FormLabel>Padrão de Dimensões</FormLabel>
                                        {parentSchemaId && parentSchemaId !== 'general' && (
                                            <Badge variant="secondary" className="text-[9px] h-4 px-1.5 bg-primary/5 text-primary border-primary/10">
                                            Herdando: {parentSchema?.name || parentSchemaId}
                                            </Badge>
                                        )}
                                    </div>
                                    <Select 
                                        value={field.value} 
                                        onValueChange={(val: unknown) => {
                                            field.onChange(val);
                                            // Handle cascade clears on schema change
                                            const newSchema = dynamicSchemas.find(s => s.id === val);
                                            const newAllowed = newSchema?.allowed_units?.map((u:unknown) => u.uom_code) || [];
                                            
                                            if (newAllowed.length > 0) {
                                                if (watchDefaultUnit && !newAllowed.includes(watchDefaultUnit)) {
                                                    form.setValue("defaultUnit", ""); 
                                                }
                                                const filteredUnits = watchAllowedUnits.filter(u => newAllowed.includes(u));
                                                form.setValue("allowedUnits", filteredUnits);
                                            }
                                        }}
                                    >
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="general">Geral (C x L x A) - Sem restrições</SelectItem>
                                            {dynamicSchemas.map(schema => (
                                                <SelectItem key={schema.id} value={schema.id}>
                                                    {schema.name} <span className="text-muted-foreground text-xs ml-1">
                                                        ({schema.order_sequence.map((s: string) => {
                                                        if (s === 'width') return schema.label_width?.[0] || 'W';
                                                        if (s === 'height') return schema.label_height?.[0] || 'H';
                                                        if (s === 'length') return schema.label_length?.[0] || 'L';
                                                        return '';
                                                        }).join('x')})
                                                        {schema.allowed_units?.length > 0 && ` • ${schema.allowed_units.length} un. permitidas`}
                                                    </span>
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormDescription className="text-[10px]">
                                        {field.value === 'general' && parentSchemaId && parentSchemaId !== 'general' 
                                            ? `Se mantiver "Geral", esta categoria herdará o padrão "${parentSchema?.name || parentSchemaId}" do pai.`
                                            : "Define como as dimensões serão exibidas e quais unidades são permitidas."}
                                    </FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>

                    <div className="space-y-4 p-4 border rounded-lg bg-muted/20">
                        <div className="flex items-center gap-2 mb-2">
                            <Scale className="h-5 w-5 text-primary" />
                            <h4 className="font-semibold text-sm">Unidade Comercial</h4>
                        </div>
                        
                        <FormField
                            control={form.control}
                            name="defaultUnit"
                            render={({ field }) => (
                                <FormItem>
                                    <div className="flex justify-between items-center">
                                        <FormLabel>Unidade Padrão da Categoria</FormLabel>
                                        {schemaAllowedUnits.length > 0 && <Badge variant="outline" className="text-[9px] h-4 px-1">Restrito pelo Schema</Badge>}
                                    </div>
                                    <Select
                                        value={field.value || "none"}
                                        onValueChange={(val) => field.onChange(val === "none" ? "" : val)}
                                    >
                                        <FormControl>
                                            <SelectTrigger className={!field.value ? "text-muted-foreground" : ""}>
                                                <SelectValue placeholder="Selecione (Sobrescreve Material)" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="none">-- Padrão do Material --</SelectItem>
                                            {units
                                            .filter((u: unknown) => {
                                                const isAllowedByCategory = watchAllowedUnits.length === 0 || watchAllowedUnits.includes(u.code);
                                                const isAllowedBySchema = schemaAllowedUnits.length === 0 || schemaAllowedUnits.includes(u.code);
                                                return isAllowedByCategory && isAllowedBySchema;
                                            })
                                            .map((u: unknown) => (
                                                <SelectItem key={u.code} value={u.code}>
                                                    {u.code} - {u.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormDescription className="text-[10px]">
                                        Se definido, todos os produtos desta categoria usarão esta unidade.
                                    </FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>
                </div>
                <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-md text-xs text-blue-700 dark:text-blue-300 flex gap-2">
                    <Info className="h-4 w-4 shrink-0 mt-0.5" />
                    <p>
                        {mode === 'create' 
                            ? "Defina aqui regras que serão aplicadas a todos os produtos desta categoria."
                            : "Alterações aqui afetarão novos produtos. Produtos existentes manterão suas configurações originais."}
                    </p>
                </div>
            </TabsContent>

            <TabsContent value="restrictions" className="space-y-4 py-2 min-h-[300px]">
                <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 p-4 rounded-md mb-4">
                    <h4 className="flex items-center gap-2 font-semibold text-amber-800 dark:text-amber-500 text-sm mb-1">
                        <ShieldAlert className="h-4 w-4" />
                        Controle de Integridade
                    </h4>
                    <p className="text-xs text-amber-700/80 dark:text-amber-400">
                            Restrinja quais materiais e unidades podem ser usados nesta categoria. Omissão de seleção indica liberação irrestrita (limitada apenas pelo pai ou pelo Schema Dimension configurado).
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-6 pt-2">
                    <FormField
                        control={form.control}
                        name="allowedMaterials"
                        render={({ field }) => (
                            <FormItem className="flex flex-col">
                                <FormLabel className="flex items-center justify-between">
                                    Materiais Permitidos
                                    {isInheritingMaterials && (
                                        <Badge variant="secondary" className="text-[9px] h-4 px-1.5 bg-amber-50 text-amber-600 border-amber-200">
                                            Restrito pela Categoria Pai
                                        </Badge>
                                    )}
                                </FormLabel>
                                <SearchCombobox
                                    items={availableMaterialsForSelection}
                                    value={field.value}
                                    onSelect={(selectedIds) => field.onChange(selectedIds)}
                                    getLabel={(mat: unknown) => mat.name}
                                    getId={(mat: unknown) => mat.id}
                                    renderItem={(mat: unknown) => (
                                        <div className="flex items-center gap-2">
                                            <MaterialIcon type={mat.material_type} className="h-3.5 w-3.5 text-muted-foreground" />
                                            <span>{mat.name}</span>
                                        </div>
                                    )}
                                    multiple
                                    placeholder={isInheritingMaterials ? "Selecione a partir dos materiais permitidos pelo pai..." : "Busque e adicione materiais permitidos..."}
                                />
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <span className="w-full h-px bg-border my-2 block" />

                    <FormField
                        control={form.control}
                        name="allowedUnits"
                        render={({ field }) => (
                            <FormItem className="flex flex-col">
                                <FormLabel className="flex items-center justify-between">
                                    Unidades Permitidas
                                    <div className="flex gap-1">
                                        {isInheritingUnits && (
                                            <Badge variant="secondary" className="text-[9px] h-4 px-1.5 bg-amber-50 text-amber-600 border-amber-200">
                                            Pai
                                            </Badge>
                                        )}
                                        {isSchemaRestrictedUnits && (
                                            <Badge variant="secondary" className="text-[9px] h-4 px-1.5 bg-blue-50 text-blue-600 border-blue-200">
                                            Schema
                                            </Badge>
                                        )}
                                    </div>
                                </FormLabel>
                                <SearchCombobox
                                    items={availableUnitsForSelection}
                                    value={field.value}
                                    onSelect={(selectedCodes) => field.onChange(selectedCodes)}
                                    getLabel={(u: unknown) => `${u.code} - ${u.label}`}
                                    getId={(u: unknown) => u.code}
                                    multiple
                                    placeholder={isInheritingUnits || isSchemaRestrictedUnits ? "Selecione a partir das unidades estritas..." : "Busque e adicione unidades permitidas..."}
                                />
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>
            </TabsContent>
        </Tabs>
    );
};
