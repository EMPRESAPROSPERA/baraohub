import React, { useState, useMemo, useEffect } from "react";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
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
import { LayoutGrid, Settings, ShieldAlert, Ruler, Scale, Info, Check, X, Plus } from "lucide-react";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/core/ui/library/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/core/ui/library/popover";
import { MaterialIcon } from "./utils/MaterialIcons";
import { cn } from "@/core/ui/utils";

interface CategoryFormProps {
    mode: 'create' | 'edit';
    initialData?: any;
    categories: any[];
    materials: any[];
    units: any[];
    dynamicSchemas: any[];
    categoryAllowedMaterials: any[]; 
    categoryAllowedUnits: any[];
    onSubmit: (data: any) => void;
    onCancel: () => void;
    isLoading: boolean;
}

export const CategoryForm: React.FC<CategoryFormProps> = ({
    mode,
    initialData,
    categories,
    materials,
    units,
    dynamicSchemas,
    categoryAllowedMaterials,
    categoryAllowedUnits,
    onSubmit,
    onCancel,
    isLoading
}) => {
    const [formData, setFormData] = useState({
        name: "",
        description: "",
        parentId: "null",
        dimensionSchema: "general",
        defaultUnit: "",
        allowedMaterials: [] as string[],
        allowedUnits: [] as string[],
        ...initialData
    });

    // Reset logic if initialData changes (for edit mode switching)
    useEffect(() => {
        if (initialData) {
            setFormData(prev => ({ ...prev, ...initialData }));
        }
    }, [initialData]);

    const idIfEdit = mode === 'edit' ? initialData?.id : null;

    // --- Helpers (Copied & Adapted from CategoryManager) ---
    
    // Flatten Tree Logic for Parent Select
    const fullFlatTree = useMemo(() => {
        const buildTree = (cats: any[]) => {
            const roots = cats.filter(c => !c.parent_id);
            const map = new Map(cats.map(c => [c.id, {...c, children: []}]));
            cats.forEach(c => {
                if(c.parent_id && map.has(c.parent_id)) map.get(c.parent_id).children.push(map.get(c.id));
            });
            return roots.map(r => map.get(r.id));
        };
        
        const traverse = (nodes: any[], level = 0, res: any[] = []) => {
            nodes.forEach(node => {
                res.push({ ...node, level });
                // @ts-ignore
                if (node.children) traverse(node.children, level + 1, res);
            });
            return res;
        };
        
        // This is a simplified reconstruction. Ideally pass flat list from parent if possible, 
        // but here we allow recalculating for isolation. 
        // actually `categories` passed prop is likely flat list from DB.
        // We can just build a hierarchy for display.
        // ... (Reusing logic from CategoryManager essentially)
        // For simplicity, let's assume `categories` is the flat list.
        
        // Let's implement a simple hierarchy builder here or trust the parent passes sorted/organized data?
        // Parent passes `categoriesFromQuery`.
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
        if (!idIfEdit) return fullFlatTree;
        const descendants = getSubtreeIds(idIfEdit);
        return fullFlatTree.filter(c => !descendants.includes(c.id));
    }, [fullFlatTree, mode, idIfEdit]);


    // -- Sub-Components --
    
    const ParentSelect = () => (
        <div className="space-y-2">
           <Label>Categoria Pai (Opcional)</Label>
           <Select 
              value={formData.parentId} 
              onValueChange={(val) => setFormData(prev => ({ ...prev, parentId: val }))}
           >
             <SelectTrigger>
               <SelectValue placeholder="Selecione..." />
             </SelectTrigger>
             <SelectContent>
               <SelectItem value="null">-- Nenhuma (Raiz) --</SelectItem>
               {availableParents.map(cat => (
                  <SelectItem key={cat.id} value={cat.id}>
                    <span style={{ paddingLeft: `${(cat.level || 0) * 12}px` }}>
                       {cat.level > 0 && <span className="text-muted-foreground mr-1">└</span>}
                       {cat.name}
                    </span>
                  </SelectItem>
               ))}
             </SelectContent>
           </Select>
        </div>
    );

    // --- Schema Compatibility Logic ---
    const schemaAllowedUnits = useMemo(() => {
        if (!formData.dimensionSchema || formData.dimensionSchema === 'general') return [];
        const schema = dynamicSchemas.find(s => s.id === formData.dimensionSchema);
        if (!schema || !schema.allowed_units || schema.allowed_units.length === 0) return [];
        return schema.allowed_units.map((u: any) => u.uom_code);
    }, [formData.dimensionSchema, dynamicSchemas]);

    // Effect to warn/clear if swichting schema invalidates current selection
    useEffect(() => {
        if (schemaAllowedUnits.length > 0 && formData.defaultUnit) {
            if (!schemaAllowedUnits.includes(formData.defaultUnit)) {
                // Option: Auto-clear or let user know. 
                // For now, let's just clear it to avoid inconsistency, 
                // but ideally we should toast.
                setFormData(prev => ({ ...prev, defaultUnit: "" }));
                toast({
                    title: "Unidade Incompatível",
                    description: `A unidade padrão anterior não é permitida pelo novo padrão dimensional.`,
                    variant: "default"
                });
            }
        }
    }, [schemaAllowedUnits, formData.defaultUnit]);

    const DimensionSchemaSelect = () => {
        const parent = categories.find(c => c.id === formData.parentId);
        const parentSchemaId = parent?.dimension_schema;
        const parentSchema = dynamicSchemas.find(s => s.id === parentSchemaId || s.name?.toLowerCase() === parentSchemaId?.toLowerCase());
        
        return (
          <div className="space-y-2">
            <Label className="flex items-center justify-between">
              Padrão de Dimensões
              {parentSchemaId && parentSchemaId !== 'general' && (
                <Badge variant="secondary" className="text-[9px] h-4 px-1.5 bg-primary/5 text-primary border-primary/10">
                  Herdando: {parentSchema?.name || parentSchemaId}
                </Badge>
              )}
            </Label>
            <Select 
               value={formData.dimensionSchema} 
               onValueChange={(val: any) => {
                   setFormData(prev => {
                       // Check if new schema has restrictions that conflict with current selections
                       const newSchema = dynamicSchemas.find(s => s.id === val);
                       const newAllowed = newSchema?.allowed_units?.map((u:any) => u.uom_code) || [];
                       
                       let newDefaultUnit = prev.defaultUnit;
                       let newAllowedUnits = prev.allowedUnits;

                       if (newAllowed.length > 0) {
                           if (newDefaultUnit && !newAllowed.includes(newDefaultUnit)) {
                               newDefaultUnit = ""; 
                           }
                           newAllowedUnits = newAllowedUnits.filter(u => newAllowed.includes(u));
                       }

                       return { 
                           ...prev, 
                           dimensionSchema: val,
                           defaultUnit: newDefaultUnit,
                           allowedUnits: newAllowedUnits
                       };
                   });
               }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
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
                  ))
                }
              </SelectContent>
            </Select>
            <p className="text-[10px] text-muted-foreground">
              {formData.dimensionSchema === 'general' && parentSchemaId && parentSchemaId !== 'general' 
                ? `Se mantiver "Geral", esta categoria herdará o padrão "${parentSchema?.name || parentSchemaId}" do pai.`
                : "Define como as dimensões serão exibidas e quais unidades são permitidas."
              }
            </p>
          </div>
        );
    };

    const UnitSelect = () => (
        <div className="space-y-2">
            <Label className="flex justify-between">
                Unidade Padrão da Categoria (Opcional)
                {schemaAllowedUnits.length > 0 && <Badge variant="outline" className="text-[9px] h-4 px-1">Restrito pelo Schema</Badge>}
            </Label>
            <Select
                value={formData.defaultUnit || "none"}
                onValueChange={(val) => setFormData(prev => ({ ...prev, defaultUnit: val === "none" ? "" : val }))}
            >
                <SelectTrigger className={!formData.defaultUnit ? "text-muted-foreground" : ""}>
                    <SelectValue placeholder="Selecione (Sobrescreve Material)" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="none">-- Padrão do Material --</SelectItem>
                    {units
                      .filter((u: any) => {
                          // Filter by Category Allowed Units
                          const isAllowedByCategory = formData.allowedUnits.length === 0 || formData.allowedUnits.includes(u.code);
                          // Filter by Schema Allowed Units
                          const isAllowedBySchema = schemaAllowedUnits.length === 0 || schemaAllowedUnits.includes(u.code);
                          
                          return isAllowedByCategory && isAllowedBySchema;
                      })
                      .map((u: any) => (
                        <SelectItem key={u.code} value={u.code}>
                            {u.code} - {u.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <p className="text-[10px] text-muted-foreground">
                Se definido, todos os produtos desta categoria usarão esta unidade.
            </p>
        </div>
    );

    const AllowedMaterialsSelect = () => {
        const parentId = formData.parentId;
        const parentAllowedIds = useMemo(() => {
            if (!parentId || parentId === "null") return [];
            const relations = categoryAllowedMaterials.filter((r: any) => r.category_id === parentId);
            if (relations.length === 0) return [];
            return relations.map((r: any) => r.material_id);
        }, [parentId, categoryAllowedMaterials]);
    
        const availableMaterialsForSelection = useMemo(() => {
            if (parentAllowedIds.length === 0) return materials;
            return materials.filter(m => parentAllowedIds.includes(m.id));
        }, [materials, parentAllowedIds]);
    
        const isInheriting = parentAllowedIds.length > 0;

        return (
            <div className="space-y-2 col-span-2">
                <Label className="flex items-center justify-between">
                    Materiais Permitidos
                    {isInheriting && (
                        <Badge variant="secondary" className="text-[9px] h-4 px-1.5 bg-amber-50 text-amber-600 border-amber-200">
                          Restrito pela Categoria Pai
                        </Badge>
                    )}
                </Label>
                
                <div className="flex flex-wrap gap-2 p-2 border rounded-md bg-background min-h-[42px] items-center">
                    {formData.allowedMaterials.length === 0 ? (
                        <span className="text-xs text-muted-foreground italic">
                            {isInheriting ? "Nenhum material selecionado" : "Todos os materiais permitidos"}
                        </span>
                    ) : (
                        formData.allowedMaterials.map(mid => {
                            const mat = materials.find(m => m.id === mid);
                            return (
                                <Badge key={mid} variant="secondary" className="h-6 text-xs pl-2 pr-1 gap-1 flex items-center">
                                    <MaterialIcon type={mat?.material_type} className="h-3 w-3 text-muted-foreground mr-1" />
                                    {mat?.name || mid}
                                    <X 
                                        className="h-3 w-3 cursor-pointer hover:text-destructive ml-1" 
                                        onClick={() => setFormData(prev => ({
                                            ...prev,
                                            allowedMaterials: prev.allowedMaterials.filter(id => id !== mid)
                                        }))} 
                                    />
                                </Badge>
                            );
                        })
                    )}
    
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-6 px-2 text-xs border border-dashed">
                                <Plus className="h-3 w-3 mr-1" /> Adicionar
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[200px] p-0" align="start">
                            <Command>
                                <CommandInput placeholder="Buscar material..." className="h-8" />
                                <CommandList>
                                    <CommandEmpty>Nenhum material encontrado.</CommandEmpty>
                                    <CommandGroup>
                                        {availableMaterialsForSelection.map(mat => {
                                            const isSelected = formData.allowedMaterials.includes(mat.id);
                                            return (
                                                <CommandItem
                                                    key={mat.id}
                                                    value={mat.name}
                                                    onSelect={() => {
                                                        if (!isSelected) {
                                                            setFormData(prev => ({
                                                                ...prev,
                                                                allowedMaterials: [...prev.allowedMaterials, mat.id]
                                                            }));
                                                        }
                                                    }}
                                                >
                                                    <div className="flex items-center justify-between w-full">
                                                        <span>{mat.name}</span>
                                                        {isSelected && <Check className="h-3 w-3" />}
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
        );
    };

    const AllowedUnitsSelect = () => {
        const parentId = formData.parentId;
        const parentAllowedCodes = useMemo(() => {
            if (!parentId || parentId === "null") return [];
            const relations = categoryAllowedUnits.filter((r: any) => r.category_id === parentId);
            if (relations.length === 0) return [];
            return relations.map((r: any) => r.unit_code);
        }, [parentId, categoryAllowedUnits]);
    
        const availableUnitsForSelection = useMemo(() => {
            // Start with all units or parent allowed units
            let available = parentAllowedCodes.length === 0 ? units : units.filter((u:any) => parentAllowedCodes.includes(u.code));
            
            // Filter by Schema Restrictions
            if (schemaAllowedUnits.length > 0) {
                available = available.filter((u:any) => schemaAllowedUnits.includes(u.code));
            }
            
            return available;
        }, [units, parentAllowedCodes, schemaAllowedUnits]);
    
        const isInheriting = parentAllowedCodes.length > 0;
        const isSchemaRestricted = schemaAllowedUnits.length > 0;

        return (
            <div className="space-y-2 col-span-2">
                <Label className="flex items-center justify-between">
                    Unidades Permitidas
                    <div className="flex gap-1">
                        {isInheriting && (
                            <Badge variant="secondary" className="text-[9px] h-4 px-1.5 bg-amber-50 text-amber-600 border-amber-200">
                            Pai
                            </Badge>
                        )}
                        {isSchemaRestricted && (
                            <Badge variant="secondary" className="text-[9px] h-4 px-1.5 bg-blue-50 text-blue-600 border-blue-200">
                            Schema
                            </Badge>
                        )}
                    </div>
                </Label>
                
                <div className="flex flex-wrap gap-2 p-2 border rounded-md bg-background min-h-[42px] items-center">
                    {formData.allowedUnits.length === 0 ? (
                        <span className="text-xs text-muted-foreground italic">
                            {isInheriting || isSchemaRestricted ? "Nenhuma unidade selecionada" : "Todas as unidades permitidas"}
                        </span>
                    ) : (
                        formData.allowedUnits.map(code => (
                            <Badge key={code} variant="secondary" className="h-6 text-xs pl-2 pr-1 gap-1">
                                {code}
                                <X 
                                    className="h-3 w-3 cursor-pointer hover:text-destructive" 
                                    onClick={() => setFormData(prev => ({
                                        ...prev,
                                        allowedUnits: prev.allowedUnits.filter(c => c !== code)
                                    }))} 
                                />
                            </Badge>
                        ))
                    )}
    
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-6 px-2 text-xs border border-dashed">
                                <Plus className="h-3 w-3 mr-1" /> Adicionar
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[200px] p-0" align="start">
                            <Command>
                                <CommandInput placeholder="Buscar unidade..." className="h-8" />
                                <CommandList>
                                    <CommandEmpty>Nenhuma unidade disponível/compatível.</CommandEmpty>
                                    <CommandGroup>
                                        {availableUnitsForSelection.map((u:any) => {
                                            const isSelected = formData.allowedUnits.includes(u.code);
                                            return (
                                                <CommandItem
                                                    key={u.code}
                                                    value={u.code + ' ' + u.label}
                                                    onSelect={() => {
                                                        if (!isSelected) {
                                                            setFormData(prev => ({
                                                                ...prev,
                                                                allowedUnits: [...prev.allowedUnits, u.code]
                                                            }));
                                                        }
                                                    }}
                                                >
                                                    <div className="flex items-center justify-between w-full">
                                                        <span>{u.code}</span>
                                                        {isSelected && <Check className="h-3 w-3" />}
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
        );
    };

    return (
        <form onSubmit={(e) => { e.preventDefault(); onSubmit(formData); }}>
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
                        <div className="space-y-2 col-span-2">
                            <Label>Nome da Categoria *</Label>
                            <Input
                            value={formData.name}
                            onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value.toUpperCase() }))}
                            placeholder="Ex: Madeiras, Tábuas, Ferragens"
                            required
                            autoFocus
                            className="text-lg font-semibold"
                            />
                        </div>
                        
                        <div className="space-y-2">
                            <Label className="text-xs text-muted-foreground font-medium">Slug (URL Amigável)</Label>
                            <div className="relative">
                                <Input 
                                    value={formData.name ? formData.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') : ''}
                                    readOnly 
                                    disabled
                                    className="bg-muted/50 font-mono text-xs h-9 pl-8"
                                />
                                <div className="absolute left-2.5 top-2.5 text-muted-foreground">
                                    <span className="text-xs">/</span>
                                </div>
                            </div>
                        </div>

                        <ParentSelect />

                         <div className="space-y-2 col-span-2">
                            <Label>Descrição</Label>
                            <Textarea
                            value={formData.description}
                            onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                            rows={4}
                            placeholder="Descreva brevemente o que esta categoria agrupa..."
                            className="resize-none"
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
                            <DimensionSchemaSelect />
                        </div>

                        <div className="space-y-4 p-4 border rounded-lg bg-muted/20">
                            <div className="flex items-center gap-2 mb-2">
                                <Scale className="h-5 w-5 text-primary" />
                                <h4 className="font-semibold text-sm">Unidade Comercial</h4>
                            </div>
                            <UnitSelect />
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
                             Restrinja quais materiais e unidades podem ser usados nesta categoria.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-6">
                        <AllowedMaterialsSelect />
                        <span className="w-full h-px bg-border my-2 block" />
                        <AllowedUnitsSelect />
                    </div>
                </TabsContent>
            </Tabs>

            <div className="flex justify-end gap-2 pt-6 border-t mt-4">
                <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
                <Button type="submit" disabled={isLoading} className="min-w-[140px]">
                  {isLoading ? 'Salvando...' : (mode === 'create' ? 'Criar Categoria' : 'Salvar Alterações')}
                </Button>
            </div>
        </form>
    );
};
