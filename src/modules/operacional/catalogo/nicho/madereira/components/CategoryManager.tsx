import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useToast } from "@/core/ui/hooks/useToast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Pencil, Trash2, Plus, RefreshCw, Package, List, ChevronRight, ChevronDown, FolderOpen, ArrowRightLeft, GripVertical } from "lucide-react";
import { Card } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/ui/library/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/core/ui/library/alert-dialog";
import { cn } from "@/core/ui/utils";
import { ModuleDataTable, ModuleTableColumn, ModuleRowActions, type ModuleAction } from "@/core/ui/Layout/module-ui";

import { ModuleDataToolbar } from "@/core/ui/Layout/module-ui/ModuleDataToolbar";
import { ModuleTableProvider } from "@/core/ui/Layout/module-ui/ModuleTableContext";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/core/ui/library/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/core/ui/library/popover";

import { Check, X, ChevronsUpDown } from "lucide-react";
import { MaterialIcon } from "./utils/MaterialIcons";

interface CategoryManagerProps {
  isOpen?: boolean;
  onClose?: () => void;
  categories?: any[]; 
  companyId: string;
  asTab?: boolean; 
}

interface Category {
  id: string;
  name: string;
  slug?: string;
  description?: string;
  parent_id?: string | null;
  hub_company_id: string;
  children?: Category[]; 
}

interface FlatCategory extends Category {
  level: number;
}

interface DimensionSchema {
  id: string;
  name: string;
  label_width: string;
  label_height: string;
  label_length: string;
  order_sequence: string[];
}

export const CategoryManager = ({ isOpen = false, onClose, categories: categoriesProp, companyId, asTab = false }: CategoryManagerProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isMoveDialogOpen, setIsMoveDialogOpen] = useState(false);
  
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);
  const [movingCategory, setMovingCategory] = useState<Category | null>(null);

  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    parentId: "null" as string,
    dimensionSchema: "general" as "general" | "furniture" | "openings" | "timber" | "pipes",


    defaultUnit: "",
    allowedMaterials: [] as string[],
    allowedUnits: [] as string[]
  });
  
  // Delete / Migration State
  const [deleteAction, setDeleteAction] = useState<'delete' | 'migrate'>('delete');
  const [migrationTarget, setMigrationTarget] = useState<string>("null");
  
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const toggleExpand = (id: string) => {
    const newSet = new Set(expandedCategories);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setExpandedCategories(newSet);
  };

  const { data: categoriesFromQuery = [], isLoading: isLoadingCategories, error: categoriesError } = useQuery({
    queryKey: ['categories', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      const { data, error } = await supabase
        .from(TABLES.CATEGORIES)
        .select('*')
        .eq('hub_company_id', companyId)
        .eq('is_active', true)
        .order('name'); 

      if (error) throw error;
      return data || [];
    },
    enabled: asTab && !!companyId
  });

  // Fetch Dynamic Dimension Schemas
  const { data: dynamicSchemas = [] } = useQuery({
    queryKey: ['dimension-schemas', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      const { data, error } = await supabase
        .from('catalog_dimension_schemas')
        .select('*')
        .eq('hub_company_id', companyId)
        .eq('is_active', true);
      
      if (error) throw error;
      return data as DimensionSchema[];
    },
    enabled: !!companyId
  });

  // Fetch Units
  // Fetch Units
  const { data: units = [] } = useQuery({
    queryKey: ['core-units'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(TABLES.CORE_UNITS)
        .select('*')
        .order('sort_order', { ascending: true })
        .order('label', { ascending: true });

      if (error) throw error;
      return data;
    }
  });

  // Fetch Materials
  const { data: materials = [] } = useQuery({
    queryKey: ['stock-materials', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      const { data, error } = await supabase
        .from(TABLES.STOCK_MATERIALS)
        .select('id, name, material_type')
        .eq('hub_company_id', companyId)
        .order('name');

      if (error) throw error;
      return data || [];
    },
    enabled: !!companyId
  });

  // Fetch Existing Category Allowed Materials
  const { data: categoryAllowedMaterials = [] } = useQuery({
    queryKey: ['category-allowed-materials', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      const { data, error } = await supabase
        .from(TABLES.CATEGORY_ALLOWED_MATERIALS)
        .select('*');
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!companyId
  });

  // Fetch Existing Category Allowed Units
  const { data: categoryAllowedUnits = [] } = useQuery({
    queryKey: ['category-allowed-units', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      const { data, error } = await supabase
        .from(TABLES.CATEGORY_ALLOWED_UNITS)
        .select('*');
      if (error) throw error;
      return data || [];
    },
    enabled: !!companyId
  });

  // Check for linked items when opening delete dialog
  const { data: linkedItemsCount = 0, isLoading: checkingLinkedItems } = useQuery({
     queryKey: ['count-linked-items', categoryToDelete?.id, companyId],
     queryFn: async () => {
         if (!categoryToDelete) return 0;
         const { count } = await supabase
             .from(TABLES.CATALOG_ITEMS)
             .select('*', { count: 'exact', head: true })
             .eq('category_id', categoryToDelete.id);
         return count || 0;
     },
     enabled: !!categoryToDelete && isDeleteDialogOpen
  });

  const rawCategories = (categoriesProp || categoriesFromQuery) as Category[];

  // Build Tree Structure
  const categoryTree = useMemo(() => {
    const map = new Map<string, Category>();
    const roots: Category[] = [];

    // Initialize map
    rawCategories.forEach(cat => {
      map.set(cat.id, { ...cat, children: [] });
    });

    // Build tree
    rawCategories.forEach(cat => {
      const node = map.get(cat.id);
      if (node) {
        if (cat.parent_id && map.has(cat.parent_id)) {
          map.get(cat.parent_id)!.children!.push(node);
        } else {
          roots.push(node);
        }
      }
    });
    
    // Sort logic could go here if we had order field
    return roots;
  }, [rawCategories]);

  // Flatten Tree for Rendering (respecting collapsed state)
  const visibleFlatCategories = useMemo(() => {
    const flat: FlatCategory[] = [];
    
    const traverse = (nodes: Category[], level = 0) => {
      nodes.forEach(node => {
        flat.push({ ...node, level });
        if (expandedCategories.has(node.id) && node.children && node.children.length > 0) {
           traverse(node.children, level + 1);
        }
      });
    };

    traverse(categoryTree);
    return flat;
  }, [categoryTree, expandedCategories]);

  const filteredData = useMemo(() => {
    if (!searchTerm) return visibleFlatCategories;
    return rawCategories
        .filter(c => c.name.toLowerCase().includes(searchTerm.toLowerCase()))
        .map(c => ({ ...c, level: 0 }));
  }, [searchTerm, visibleFlatCategories, rawCategories]);

  // Flatten tree for Selects (Hierarchy preserved, fully expanded)
  const fullFlatTree = useMemo(() => {
    const flat: FlatCategory[] = [];
    const traverse = (nodes: Category[], currentLevel = 0) => {
      nodes.forEach(node => {
        flat.push({ ...node, level: currentLevel });
        if (node.children) traverse(node.children, currentLevel + 1);
      });
    };
    traverse(categoryTree);
    return flat;
  }, [categoryTree]);

  // Recursively get all descendant IDs to prevent circular parents
  const getSubtreeIds = (rootId: string, allCats: Category[]): string[] => {
    const ids = [rootId];
    const children = allCats.filter(c => c.parent_id === rootId);
    children.forEach(c => ids.push(...getSubtreeIds(c.id, allCats)));
    return ids;
  };

  const availableParents = useMemo(() => {
    const targetCategory = editingCategory || movingCategory; 
    if (!targetCategory) return fullFlatTree;
    
    // Calculate descendants using the full list
    const descendantIds = getSubtreeIds(targetCategory.id, fullFlatTree);
    return fullFlatTree.filter(c => !descendantIds.includes(c.id));
  }, [fullFlatTree, editingCategory, movingCategory]);


  // Real-time subscription
  useEffect(() => {
    if (!companyId || !asTab) return;

    const channel = supabase
      .channel(`category-changes-${companyId}`)
      .on(
        'postgres_changes',
        {
          event: '*', 
          schema: 'mod_stock',
          table: 'categories',
          filter: `hub_company_id=eq.${companyId}`, 
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['product-categories'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [companyId, asTab, queryClient]);

  // -- Mutations --
  const createMutation = useMutation({
    mutationFn: async (data: { name: string; description: string; parentId: string; dimensionSchema: string; defaultUnit: string, allowedMaterials: string[], allowedUnits: string[] }) => {
      if (!companyId) throw new Error('Company ID não encontrado');

      // 1. Insert Category
      const { data: newCat, error } = await supabase
        .from(TABLES.CATEGORIES)
        .insert([{
          name: data.name,
          description: data.description,
          hub_company_id: companyId,
          parent_id: data.parentId === "null" ? null : data.parentId,
          dimension_schema: data.dimensionSchema,
          default_unit: data.defaultUnit
        }])
        .select()
        .single();

      if (error) throw error;

      // 2. Insert Allowed Materials
      if (data.allowedMaterials && data.allowedMaterials.length > 0) {
          const relations = data.allowedMaterials.map(mid => ({
              category_id: newCat.id,
              material_id: mid
          }));
          const { error: relError } = await supabase
              .from(TABLES.CATEGORY_ALLOWED_MATERIALS)
              .insert(relations);
          if (relError) throw relError;
      }

      // 3. Insert Allowed Units
      if (data.allowedUnits && data.allowedUnits.length > 0) {
          const unitRelations = data.allowedUnits.map(code => ({
              category_id: newCat.id,
              unit_code: code
          }));
          const { error: unitError } = await supabase
              .from(TABLES.CATEGORY_ALLOWED_UNITS)
              .insert(unitRelations);
          if (unitError) throw unitError;
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['categories', companyId] });
      await queryClient.invalidateQueries({ queryKey: ['category-allowed-materials', companyId] });
      await queryClient.invalidateQueries({ queryKey: ['category-allowed-units', companyId] });
      toast({ title: "Sucesso!", description: "Categoria criada com sucesso!" });
      setFormData({ name: "", description: "", parentId: "null", dimensionSchema: "general", defaultUnit: "", allowedMaterials: [], allowedUnits: [] });
      setIsCreateDialogOpen(false);
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    }
  });

  const updateMutation = useMutation({
    mutationFn: async (data: { id: string; name: string; description: string; parentId: string; dimensionSchema: string; defaultUnit: string, allowedMaterials: string[], allowedUnits: string[] }) => {
      // 1. Update Category
      const { error } = await supabase
        .from(TABLES.CATEGORIES)
        .update({
          name: data.name,
          description: data.description,
          parent_id: data.parentId === "null" ? null : data.parentId,
          dimension_schema: data.dimensionSchema,
          default_unit: data.defaultUnit
        })
        .eq('id', data.id);

      if (error) throw error;

      // 2. Update Allowed Materials (Full Replace Strategy)
      // 2.1 Delete existing
      const { error: delError } = await supabase
          .from(TABLES.CATEGORY_ALLOWED_MATERIALS)
          .delete()
          .eq('category_id', data.id);
      if (delError) throw delError;

      // 2.2 Insert new
      if (data.allowedMaterials && data.allowedMaterials.length > 0) {
          const relations = data.allowedMaterials.map(mid => ({
              category_id: data.id,
              material_id: mid
          }));
          const { error: relError } = await supabase
              .from(TABLES.CATEGORY_ALLOWED_MATERIALS)
              .insert(relations);
          if (relError) throw relError;
      }

      // 3. Update Allowed Units (Full Replace)
      const { error: delUnitError } = await supabase
          .from(TABLES.CATEGORY_ALLOWED_UNITS)
          .delete()
          .eq('category_id', data.id);
      if (delUnitError) throw delUnitError;

      if (data.allowedUnits && data.allowedUnits.length > 0) {
          const unitRelations = data.allowedUnits.map(code => ({
              category_id: data.id,
              unit_code: code
          }));
          const { error: unitRelError } = await supabase
              .from(TABLES.CATEGORY_ALLOWED_UNITS)
              .insert(unitRelations);
          if (unitRelError) throw unitRelError;
      }

    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['categories', companyId] });
      await queryClient.invalidateQueries({ queryKey: ['category-allowed-materials', companyId] });
      await queryClient.invalidateQueries({ queryKey: ['category-allowed-units', companyId] });
      toast({ title: "Sucesso!", description: "Categoria atualizada com sucesso!" });
      setEditingCategory(null);
      setFormData({ name: "", description: "", parentId: "null", dimensionSchema: "general", defaultUnit: "", allowedMaterials: [], allowedUnits: [] });
      setIsEditDialogOpen(false);
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async ({ id, action, migrationTarget }: { id: string; action?: string; migrationTarget?: string }) => {
      // 1. Handle Migration (Reassign Items)
      if (deleteAction === 'migrate' && migrationTarget && migrationTarget !== "null") {
          const { error: moveError } = await supabase
              .from(TABLES.CATALOG_ITEMS)
              .update({ category_id: migrationTarget })
              .eq('category_id', id);
          if (moveError) throw moveError;
      }

      // 2. Delete Category
      const { error } = await supabase
        .from(TABLES.CATEGORIES)
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['categories', companyId] });
      toast({ title: "Sucesso!", description: "Categoria excluída com sucesso!" });
      setCategoryToDelete(null);
      setIsDeleteDialogOpen(false);
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    }
  });

  const moveMutation = useMutation({
    mutationFn: async (data: { id: string; parentId: string | null }) => {
      const { error } = await supabase
        .from(TABLES.CATEGORIES)
        .update({
          parent_id: data.parentId
        })
        .eq('id', data.id);

      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['categories', companyId] });
      toast({ title: "Sucesso!", description: "Categoria movida com sucesso!" });
      setMovingCategory(null);
      setIsMoveDialogOpen(false);
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    }
  });

  // -- Handlers --

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(formData);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingCategory) {
      updateMutation.mutate({
        id: editingCategory.id,
        name: formData.name,
        description: formData.description,
        parentId: formData.parentId,
        dimensionSchema: formData.dimensionSchema,
        defaultUnit: formData.defaultUnit,
        allowedMaterials: formData.allowedMaterials,
        allowedUnits: formData.allowedUnits
      });
    }
  };

  const handleMoveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (movingCategory) {
      moveMutation.mutate({
        id: movingCategory.id,
        parentId: formData.parentId === "null" ? null : formData.parentId
      });
    }
  };


  const handleOpenEditDialog = (category: Category & { dimension_schema?: string }) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      description: category.description || "",
      parentId: category.parent_id || "null",
      dimensionSchema: (category.dimension_schema || "general") as any,
      defaultUnit: (category as any).default_unit || "",
      allowedMaterials: categoryAllowedMaterials
            .filter((r: any) => r.category_id === category.id)
            .map((r: any) => r.material_id),
      allowedUnits: categoryAllowedUnits
            .filter((r: any) => r.category_id === category.id)
            .map((r: any) => r.unit_code)
    });
    setIsEditDialogOpen(true);
  };

  const handleOpenMoveDialog = (category: Category) => {
    moveMutation.reset();
    setMovingCategory(category);
    setFormData({
      name: "",
      description: "",
      parentId: category.parent_id || "null",
      dimensionSchema: "general",
      defaultUnit: "",
      allowedMaterials: [],
      allowedUnits: []
    });
    setIsMoveDialogOpen(true);
  };

  const handleOpenDeleteDialog = (category: Category) => {
    setCategoryToDelete(category);
    // Reset state
    setDeleteAction('delete');
    setMigrationTarget("null");
    setIsDeleteDialogOpen(true);
  };

  // -- Render Helpers --
  const UnitSelect = () => (
    <div className="space-y-2">
        <Label>Unidade Padrão da Categoria (Opcional)</Label>
        <Select
            value={formData.defaultUnit}
            onValueChange={(val) => setFormData(prev => ({ ...prev, defaultUnit: val }))}
        >
            <SelectTrigger>
                <SelectValue placeholder="Selecione (Sobrescreve Material)" />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value="">-- Padrão do Material --</SelectItem>
                {units
                  .filter((u: any) => formData.allowedUnits.length === 0 || formData.allowedUnits.includes(u.code))
                  .map((u: any) => (
                    <SelectItem key={u.code} value={u.code}>
                        {u.code} - {u.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
        <p className="text-[10px] text-muted-foreground">
            Se definido, todos os produtos desta categoria usarão esta unidade (Ex: Pisos em m²), ignorando a unidade do material.
        </p>
    </div>
  );
  const DimensionSchemaSelect = () => {
    const parent = categoriesFromQuery.find(c => c.id === formData.parentId);
    const parentSchemaId = (parent as any)?.dimension_schema;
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
           onValueChange={(val: any) => setFormData(prev => ({ ...prev, dimensionSchema: val }))}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {dynamicSchemas.length === 0 ? (
              <SelectItem value="general">Geral (C x L x A)</SelectItem>
            ) : (
              dynamicSchemas.map(schema => (
                  <SelectItem key={schema.id} value={schema.id}>
                    {schema.name} ({schema.order_sequence.map(s => {
                      if (s === 'width') return schema.label_width?.[0] || 'W';
                      if (s === 'height') return schema.label_height?.[0] || 'H';
                      if (s === 'length') return schema.label_length?.[0] || 'L';
                      return '';
                    }).join('x')})
                  </SelectItem>
              ))
            )}
          </SelectContent>
        </Select>
        <p className="text-[10px] text-muted-foreground">
          {formData.dimensionSchema === 'general' && parentSchemaId && parentSchemaId !== 'general' 
            ? `Se mantiver "Geral", esta categoria herdará o padrão "${parentSchema?.name || parentSchemaId}" do pai.`
            : "Define como as dimensões serão exibidas e cadastradas para itens desta categoria."
          }
        </p>
      </div>
    );
  };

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



  const CategoryAllowedMaterialsSelect = () => {
    // 1. Determine Parent Restrictions
    const parentId = formData.parentId;
    const parentAllowedIds = useMemo(() => {
        if (!parentId || parentId === "null") return []; // No parent = No restriction
        
        // Find parent's allowed materials
        const relations = categoryAllowedMaterials.filter((r: any) => r.category_id === parentId);
        if (relations.length === 0) return []; // Parent allows ALL
        
        return relations.map((r: any) => r.material_id);
    }, [parentId, categoryAllowedMaterials]);

    // 2. Filter Available Materials
    const availableMaterialsForSelection = useMemo(() => {
        if (parentAllowedIds.length === 0) return materials; // All allowed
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
                        {isInheriting ? "Nenhum material selecionado (Nada permitido)" : "Todos os materiais permitidos (Padrão)"}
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
                                                    <div className="flex items-center gap-2">
                                                        <MaterialIcon type={mat.material_type} className="h-4 w-4 text-muted-foreground" />
                                                        <span>{mat.name}</span>
                                                    </div>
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
            <p className="text-[10px] text-muted-foreground">
                Se vazio, permite todos. Se preenchido, produtos e subcategorias só poderão usar estes materiais.
            </p>
        </div>
    );
  };


  const CategoryAllowedUnitsSelect = () => {
    // 1. Determine Parent Restrictions
    const parentId = formData.parentId;
    const parentAllowedCodes = useMemo(() => {
        if (!parentId || parentId === "null") return [];
        const relations = categoryAllowedUnits.filter((r: any) => r.category_id === parentId);
        if (relations.length === 0) return [];
        return relations.map((r: any) => r.unit_code);
    }, [parentId, categoryAllowedUnits]);

    // 2. Filter Available Units
    const availableUnitsForSelection = useMemo(() => {
        if (parentAllowedCodes.length === 0) return units;
        return units.filter((u:any) => parentAllowedCodes.includes(u.code));
    }, [units, parentAllowedCodes]);

    const isInheriting = parentAllowedCodes.length > 0;

    return (
        <div className="space-y-2 col-span-2">
            <Label className="flex items-center justify-between">
                Unidades Permitidas
                {isInheriting && (
                    <Badge variant="secondary" className="text-[9px] h-4 px-1.5 bg-amber-50 text-amber-600 border-amber-200">
                      Restrito pela Categoria Pai
                    </Badge>
                )}
            </Label>
            
            <div className="flex flex-wrap gap-2 p-2 border rounded-md bg-background min-h-[42px] items-center">
                {formData.allowedUnits.length === 0 ? (
                    <span className="text-xs text-muted-foreground italic">
                        {isInheriting ? "Nenhuma unidade selecionada (Nada permitido)" : "Todas as unidades permitidas (Padrão)"}
                    </span>
                ) : (
                    formData.allowedUnits.map(code => {
                        return (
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
                            <CommandInput placeholder="Buscar unidade..." className="h-8" />
                            <CommandList>
                                <CommandEmpty>Nenhuma unidade encontrada.</CommandEmpty>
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
                                                    <span>{u.code} - {u.label}</span>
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
            <p className="text-[10px] text-muted-foreground">
                Se vazio, permite todas.
            </p>
        </div>
    );
  };

  const CreateCategoryDialog = (
    <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Nova Categoria</DialogTitle>
          <DialogDescription>Crie uma categoria ou subcategoria.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Nome *</Label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value.toUpperCase() }))}
              placeholder="Ex: Madeiras, Tábuas"
              required
              autoFocus
            />
          </div>
          <div className="space-y-1.5">
             <Label className="text-xs text-muted-foreground font-medium">Slug (Gerado Automaticamente)</Label>
             <Input 
                value={formData.name ? formData.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') : ''}
                readOnly 
                disabled
                className="bg-muted/50 font-mono text-xs h-8"
             />
          </div>
          <ParentSelect />
          <div className="grid grid-cols-2 gap-4">
            <DimensionSchemaSelect />
            <UnitSelect />
            <CategoryAllowedMaterialsSelect />
            <CategoryAllowedUnitsSelect />
          </div>
          <div className="space-y-2">
            <Label>Descrição</Label>
            <Textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              rows={3}
            />
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Criando...' : 'Criar Categoria'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );

  const EditCategoryDialog = (
    <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Editar Categoria</DialogTitle>
          <DialogDescription>Edite as informações da categoria.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Nome *</Label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value.toUpperCase() }))}
              required
              autoFocus
            />
          </div>
          <div className="space-y-1.5">
             <Label className="text-xs text-muted-foreground font-medium">Slug (Gerado Automaticamente)</Label>
             <Input 
                value={formData.name ? formData.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') : ''}
                readOnly 
                disabled
                className="bg-muted/50 font-mono text-xs h-8"
             />
          </div>
          <ParentSelect />
          <div className="grid grid-cols-2 gap-4">
             <DimensionSchemaSelect />
             <CategoryAllowedMaterialsSelect />
             <CategoryAllowedUnitsSelect />
          </div>
          <div className="space-y-2">
            <Label>Descrição</Label>
            <Textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              rows={3}
            />
          </div>
          <div className="flex justify-end gap-2 pt-4">
             <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>Cancelar</Button>
             <Button type="submit" disabled={updateMutation.isPending}>
               {updateMutation.isPending ? 'Salvando...' : 'Salvar'}
             </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );


  const MoveCategoryDialog = (
    <Dialog open={isMoveDialogOpen} onOpenChange={setIsMoveDialogOpen}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Mover Categoria</DialogTitle>
          <DialogDescription>
            Selecione a nova categoria pai para <br/><strong>"{movingCategory?.name}"</strong>.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleMoveSubmit} className="space-y-4">
           <div className="space-y-2">
            <Label>Mover para</Label>
            <Select 
               value={formData.parentId} 
               onValueChange={(val) => setFormData(prev => ({ ...prev, parentId: val }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="null">-- Raiz (Sem Pai) --</SelectItem>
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
          <div className="flex justify-end gap-2 pt-4">
             <Button type="button" variant="outline" onClick={() => setIsMoveDialogOpen(false)}>Cancelar</Button>
             <Button 
                type="submit" 
                disabled={moveMutation.isPending || formData.parentId === (movingCategory?.parent_id || "null")}
              >
                {moveMutation.isPending ? 'Movendo...' : 'Mover'}
              </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );

  const DeleteCategoryDialog = (
    <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Excluir Categoria</DialogTitle>
          <DialogDescription>
             Você está prestes a excluir <strong>"{categoryToDelete?.name}"</strong>.
          </DialogDescription>
        </DialogHeader>

        {checkingLinkedItems ? (
            <div className="py-4 text-center text-sm text-muted-foreground flex items-center justify-center gap-2">
                <RefreshCw className="h-4 w-4 animate-spin" /> Verificando itens vinculados...
            </div>
        ) : (
            <div className="space-y-4 py-2">
                {linkedItemsCount > 0 ? (
                    <div className="p-3 border border-amber-200 bg-amber-50 rounded-md space-y-3">
                        <div className="flex items-start gap-2 text-amber-800 text-sm">
                            <Package className="h-4 w-4 mt-0.5 shrink-0" />
                            <span>
                                Existem <strong>{linkedItemsCount} itens</strong> nesta categoria. O que deseja fazer?
                            </span>
                        </div>
                        
                        <div className="space-y-2 pl-6">
                            <div className="flex items-center gap-2">
                                <input 
                                    type="radio" 
                                    id="action-migrate" 
                                    name="deleteAction"
                                    checked={deleteAction === 'migrate'}
                                    onChange={() => setDeleteAction('migrate')}
                                    className="accent-primary"
                                />
                                <Label htmlFor="action-migrate" className="cursor-pointer font-normal">Mover itens para outra categoria</Label>
                            </div>
                            
                            {deleteAction === 'migrate' && (
                                <div className="pl-6 animate-in fade-in slide-in-from-top-1">
                                    <Select 
                                       value={migrationTarget} 
                                       onValueChange={setMigrationTarget}
                                    >
                                      <SelectTrigger className="h-8 text-xs">
                                        <SelectValue placeholder="Selecione o destino..." />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="null">-- Selecione --</SelectItem>
                                        {/* Filter out the category being deleted and its children to prevent cycles/errors */}
                                        {availableParents.filter(p => !categoryToDelete || (p.id !== categoryToDelete.id)).map(cat => (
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
                            )}

                            <div className="flex items-center gap-2">
                                <input 
                                    type="radio" 
                                    id="action-delete" 
                                    name="deleteAction"
                                    checked={deleteAction === 'delete'}
                                    onChange={() => setDeleteAction('delete')}
                                    className="accent-destructive"
                                />
                                <Label htmlFor="action-delete" className="cursor-pointer font-normal text-destructive">Apenas excluir (Desvincular itens)</Label>
                            </div>
                        </div>
                    </div>
                ) : (
                   <p className="text-sm text-muted-foreground">
                      Não há itens vinculados diretamente a esta categoria. Se houver subcategorias, elas ficarão órfãs (raiz).
                   </p>
                )}
            </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>Cancelar</Button>
          <Button 
            variant="destructive" 
            onClick={() => categoryToDelete && deleteMutation.mutate({ id: categoryToDelete.id, action: deleteAction, migrationTarget })}
            disabled={deleteMutation.isPending || checkingLinkedItems || (deleteAction === 'migrate' && (migrationTarget === "null" || !migrationTarget))}
          >
            {deleteMutation.isPending ? 'Excluindo...' : 'Confirmar Exclusão'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );

  // -- Table Config --
  const columns: ModuleTableColumn[] = [
    { id: 'name', label: 'Nome', minWidth: '300px' },
    { id: 'default_unit', label: 'Un.', width: '60px', align: 'center' },
    { id: 'slug', label: 'Slug', minWidth: '150px' },
    { id: 'description', label: 'Descrição', minWidth: '250px' },
    { id: 'actions', label: '', width: '48px', align: 'center' }
  ];

  const renderCell = (colId: string, item: FlatCategory) => {
      const hasChildren = item.children && item.children.length > 0;
      const isExpanded = expandedCategories.has(item.id);

      switch(colId) {
          case 'name':
              return (
                <div style={{ paddingLeft: `${item.level * 24}px` }} className="flex items-center gap-3">
                    {hasChildren ? (
                        <Button variant="ghost" size="icon" className="h-5 w-5 p-0" onClick={(e) => { e.stopPropagation(); toggleExpand(item.id); }}>
                            {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                        </Button>
                    ) : (
                        <div className="w-5" />
                    )}
                    
                    <div className="p-1 rounded-md bg-primary/10 shrink-0">
                        {hasChildren ? <FolderOpen className="h-3.5 w-3.5 text-primary" /> : <Package className="h-3.5 w-3.5 text-primary" />}
                    </div>
                    
                    <span className="font-semibold">{item.name}</span>
                    {hasChildren && <Badge variant="secondary" className="text-[9px] h-4 px-1">{item.children?.length}</Badge>}
                </div>
              );
          case 'default_unit':
             return (item as any).default_unit ? (
                 <Badge variant="outline" className="font-mono text-[10px] h-5">{(item as any).default_unit}</Badge>
             ) : <span className="text-muted-foreground text-xs">-</span>;
          case 'slug':
              return <span className="text-muted-foreground text-xs font-mono bg-muted/50 px-1 py-0.5 rounded">{item.slug || '-'}</span>;
          case 'description':
              return <span className="text-muted-foreground text-sm truncate">{item.description || '-'}</span>;
          case 'actions':
              const actions: ModuleAction[] = [
                  { 
                      id: 'move', 
                      label: 'Mover', 
                      icon: ArrowRightLeft, 
                      onClick: () => handleOpenMoveDialog(item) 
                  },
                  { 
                      id: 'edit', 
                      label: 'Editar', 
                      icon: Pencil, 
                      onClick: () => handleOpenEditDialog(item) 
                  },
                  { 
                      id: 'delete', 
                      label: 'Excluir', 
                      icon: Trash2, 
                      variant: 'destructive',
                      onClick: () => handleOpenDeleteDialog(item) 
                  }
              ];
              return <ModuleRowActions actions={actions} />;
          default:
              return null;
      }
  };

  const content = (
    <div className="space-y-4 h-full flex flex-col">
       {/* Header & Toolbar */}
          <ModuleDataToolbar 
             title="Categorias"
             icon={List}
             search={
                <Input 
                   placeholder="Buscar categorias..." 
                   value={searchTerm} 
                   onChange={(e) => setSearchTerm(e.target.value)} 
                   className="h-8 w-full bg-background"
                />
             }
             actions={
                <Button 
                    onClick={() => {
                        setFormData({ name: "", description: "", parentId: "null", dimensionSchema: "general", defaultUnit: "", allowedMaterials: [] });
                        setIsCreateDialogOpen(true);
                    }}  
                    size="sm"
                    className="h-8 gap-2 shadow-sm font-semibold uppercase tracking-wide text-[10px]"
                >
                    <Plus className="h-3.5 w-3.5" />
                    Nova Categoria
                </Button>
             }
             columnConfig={{
                 columns: columns,
                 onSave: () => {}, // No-op for now as columns are static
                 defaultColumns: columns
             }}
             dataActions={{
                 options: [] // Empty just to show the menu
             }}
          />

      {/* Main Content Area */}
      {categoriesError ? (
        <Card className="p-6 border-red-200 bg-red-50 dark:bg-red-900/20">
            <p className="text-red-600 font-semibold mb-2">Erro ao carregar categorias</p>
            <p className="text-sm text-red-500">{categoriesError.message}</p>
        </Card>
      ) : isLoadingCategories ? (
        <Card className="p-12 text-center h-full flex flex-col items-center justify-center">
            <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">Carregando...</p>
        </Card>
      ) : !rawCategories || rawCategories.length === 0 ? (
        <Card className="p-12 border-dashed text-center flex-1 flex flex-col items-center justify-center">
            <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <Package className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Nenhuma categoria</h3>
            <p className="text-sm text-muted-foreground mb-4">Crie categorias e subcategorias.</p>
            <Button onClick={() => setIsCreateDialogOpen(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              Criar Primeira
            </Button>
        </Card>
      ) : (
        <div className="flex-1 min-h-0 bg-background border rounded-lg shadow-sm overflow-hidden flex flex-col">
            <ModuleDataTable
                data={filteredData}
                columns={columns}
                renderCell={(colId, item) => renderCell(colId, item as FlatCategory)}
                isLoading={isLoadingCategories}
                totalCount={filteredData.length}
                pageSize={filteredData.length} // Show all
                page={1}
                onSort={(id) => {}} // Dummy sort to enable header style
                selection={{
                    selectedIds: Array.from(selectedIds),
                    onSelectionChange: (ids) => setSelectedIds(new Set(ids.map(String)))
                }}
                className="flex-1"
            />
        </div>
      )}
    </div>
  );

  const Dialogs = (
    <>
      {CreateCategoryDialog}
      {EditCategoryDialog}
      {DeleteCategoryDialog}
      {MoveCategoryDialog}
    </>
  );

  if (asTab) {
    return (
      <>
        {content}
        {Dialogs}
      </>
    );
  }

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl h-[85vh] p-0 flex flex-col gap-0 bg-background/95 backdrop-blur-3xl border-border/60 shadow-2xl overflow-hidden">
          <ModuleTableProvider storageKey="categories-manager-table">
              
              <div className="flex flex-col h-full">
                {/* Standard Dialog Header matching Module Header style */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-border/40 bg-muted/10 shrink-0">
                    <div className="space-y-1">
                        <DialogTitle className="text-xl font-bold tracking-tight">Categorias</DialogTitle>
                        <DialogDescription className="text-xs text-muted-foreground">
                            Gerencie a hierarquia de produtos e materiais.
                        </DialogDescription>
                    </div>
                    {/* Close button is automatic in DialogContent usually, but we can add extra actions here if needed */}
                </div>

                <ModuleDataToolbar 
                    icon={List}
                    search={
                        <Input 
                        placeholder="Buscar categorias..." 
                        value={searchTerm} 
                        onChange={(e) => setSearchTerm(e.target.value)} 
                        className="h-8 w-full bg-background min-w-[300px]"
                        />
                    }
                    actions={
                        <Button 
                            onClick={() => {
                                setFormData({ name: "", description: "", parentId: "null", dimensionSchema: "general", defaultUnit: "", allowedMaterials: [] });
                                setIsCreateDialogOpen(true);
                            }} 
                            size="sm"
                            className="h-8 gap-2 shadow-sm font-semibold uppercase tracking-wide text-[10px]"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            Nova Categoria
                        </Button>
                    }
                    columnConfig={{
                        columns: columns,
                        onSave: () => {}, 
                        defaultColumns: columns
                    }}
                    dataActions={{
                        options: []
                    }}
                    className="border-b-0 px-6 py-3" // Adjust padding to match dialog
                />

                {/* Main Content Area */}
                {categoriesError ? (
                    <div className="p-6">
                        <Card className="p-6 border-red-200 bg-red-50 dark:bg-red-900/20">
                            <p className="text-red-600 font-semibold mb-2">Erro ao carregar categorias</p>
                            <p className="text-sm text-red-500">{categoriesError.message}</p>
                        </Card>
                    </div>
                ) : isLoadingCategories ? (
                    <div className="p-12 flex items-center justify-center h-full">
                        <div className="flex flex-col items-center">
                            <RefreshCw className="h-8 w-8 animate-spin mb-4 text-muted-foreground" />
                            <p className="text-muted-foreground">Carregando...</p>
                        </div>
                    </div>
                ) : !rawCategories || rawCategories.length === 0 ? (
                    <div className="p-12 flex items-center justify-center h-full">
                        <Card className="p-12 border-dashed text-center">
                            <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                            <Package className="h-8 w-8 text-muted-foreground" />
                            </div>
                            <h3 className="text-lg font-semibold mb-2">Nenhuma categoria</h3>
                            <p className="text-sm text-muted-foreground mb-4">Crie categorias e subcategorias.</p>
                            <Button onClick={() => setIsCreateDialogOpen(true)} className="gap-2">
                            <Plus className="h-4 w-4" />
                            Criar Primeira
                            </Button>
                        </Card>
                    </div>
                ) : (
                    <div className="flex-1 min-h-0 bg-background/50 flex flex-col">
                        <ModuleDataTable
                            data={filteredData}
                            columns={columns}
                            renderCell={(colId, item) => renderCell(colId, item as FlatCategory)}
                            isLoading={isLoadingCategories}
                            totalCount={filteredData.length}
                            pageSize={filteredData.length} // Show all
                            page={1}
                            onSort={(id) => {}} 
                            selection={{
                                selectedIds: Array.from(selectedIds),
                                onSelectionChange: (ids) => setSelectedIds(new Set(ids.map(String)))
                            }}
                            className="flex-1 border-0" // Remove double borders if any
                        />
                    </div>
                )}
              </div>

          </ModuleTableProvider>
        </DialogContent>
      </Dialog>
      {Dialogs}
    </>
  );
};
