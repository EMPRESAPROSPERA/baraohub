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
import { Pencil, Trash2, Plus, RefreshCw, Package, List, ChevronRight, ChevronDown, FolderOpen, ArrowRightLeft, GripVertical, Info, Ruler, Scale } from "lucide-react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";

import { Check, X, ChevronsUpDown, Settings, ShieldAlert, LayoutGrid } from "lucide-react";
import { MaterialIcon } from "./utils/MaterialIcons";
import { CategoryForm } from "./CategoryForm";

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
  default_uom_code?: string;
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
  allowed_units?: { uom_code: string }[];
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
      
      const [schemasRes, unitsRes] = await Promise.all([
        supabase.from(TABLES.CATALOG_DIMENSION_SCHEMAS).select('*').eq('hub_company_id', companyId).eq('is_active', true),
        supabase.from(TABLES.CATALOG_DIMENSION_SCHEMA_ALLOWED_UNITS).select('*').eq('hub_company_id', companyId)
      ]);

      if (schemasRes.error) throw schemasRes.error;
      if (unitsRes.error) throw unitsRes.error;

      // Merge manually since views might not have the relationship defined in PostgREST
      return (schemasRes.data || []).map(s => ({
        ...s,
        allowed_units: (unitsRes.data || []).filter((u: any) => u.schema_id === s.id)
      })) as DimensionSchema[];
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
        .select('*')
        .eq('hub_company_id', companyId);
      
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
        .select('*')
        .eq('hub_company_id', companyId);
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

      // Find schema name for legacy string compatibility
      const selectedSchema = dynamicSchemas.find(s => s.id === data.dimensionSchema);
      const schemaName = selectedSchema ? selectedSchema.name : data.dimensionSchema;

      // 1. Insert Category
      const { data: newCat, error } = await supabase
        .from(TABLES.CATEGORIES)
        .insert([{
          name: data.name,
          description: data.description,
          hub_company_id: companyId,
          parent_id: data.parentId === "null" ? null : data.parentId,
          dimension_schema: schemaName,
          dimension_schema_id: data.dimensionSchema !== 'general' ? data.dimensionSchema : null,
          default_uom_code: data.defaultUnit
        }])
        .select()
        .single();

      if (error) throw error;

      // 2. Insert Allowed Materials
      if (data.allowedMaterials && data.allowedMaterials.length > 0) {
          const relations = data.allowedMaterials.map(mid => ({
              hub_company_id: companyId,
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
              hub_company_id: companyId,
              category_id: newCat.id,
              uom_code: code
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
      if (error.message?.includes("idx_categories_slug_unique_per_company")) {
        toast({ title: "Erro de Duplicidade", description: "Já existe uma categoria com este nome/slug nesta empresa.", variant: "destructive" });
      } else {
        toast({ title: "Erro", description: error.message, variant: "destructive" });
      }
    }
  });

  const updateMutation = useMutation({
    mutationFn: async (data: { id: string; name: string; description: string; parentId: string; dimensionSchema: string; defaultUnit: string, allowedMaterials: string[], allowedUnits: string[] }) => {
      // Find schema name for legacy string compatibility
      const selectedSchema = dynamicSchemas.find(s => s.id === data.dimensionSchema);
      const schemaName = selectedSchema ? selectedSchema.name : data.dimensionSchema;

      // 1. Update Category
      const { error } = await supabase
        .from(TABLES.CATEGORIES)
        .update({
          name: data.name,
          description: data.description,
          parent_id: data.parentId === "null" ? null : data.parentId,
          dimension_schema: schemaName,
          dimension_schema_id: data.dimensionSchema !== 'general' ? data.dimensionSchema : null,
          default_uom_code: data.defaultUnit
        })
        .eq('id', data.id);

      if (error) throw error;

      // 2. Update Allowed Materials (Full Replace Strategy)
      // 2.1 Delete existing
      const { error: delError } = await supabase
          .from(TABLES.CATEGORY_ALLOWED_MATERIALS)
          .delete()
          .match({ category_id: data.id, hub_company_id: companyId });
      if (delError) throw delError;

      // 2.2 Insert new
      if (data.allowedMaterials && data.allowedMaterials.length > 0) {
          const relations = data.allowedMaterials.map(mid => ({
              hub_company_id: companyId,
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
          .match({ category_id: data.id, hub_company_id: companyId });
      if (delUnitError) throw delUnitError;

      if (data.allowedUnits && data.allowedUnits.length > 0) {
          const unitRelations = data.allowedUnits.map(code => ({
              hub_company_id: companyId,
              category_id: data.id,
              uom_code: code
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
      if (error.message?.includes("idx_categories_slug_unique_per_company")) {
        toast({ title: "Erro de Duplicidade", description: "Já existe uma categoria com este nome/slug nesta empresa.", variant: "destructive" });
      } else {
        toast({ title: "Erro", description: error.message, variant: "destructive" });
      }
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
      if (error.message?.includes("idx_categories_slug_unique_per_company")) {
        toast({ title: "Erro de Duplicidade", description: "Já existe uma categoria com este nome/slug nesta empresa.", variant: "destructive" });
      } else {
        toast({ title: "Erro", description: error.message, variant: "destructive" });
      }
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
      if (error.message?.includes("idx_categories_slug_unique_per_company")) {
        toast({ title: "Erro de Duplicidade", description: "Já existe uma categoria com este nome/slug nesta empresa.", variant: "destructive" });
      } else {
        toast({ title: "Erro", description: error.message, variant: "destructive" });
      }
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


  const handleOpenEditDialog = (category: Category & { dimension_schema?: string, dimension_schema_id?: string }) => {
    setEditingCategory(category);
    
    // Fallback: If no dimension_schema_id exists, try to find it by name
    let initialSchemaVal = 'general';
    if (category.dimension_schema_id) {
        initialSchemaVal = category.dimension_schema_id;
    } else if (category.dimension_schema && category.dimension_schema !== 'general') {
        const found = dynamicSchemas.find(s => s.name?.toLowerCase() === category.dimension_schema?.toLowerCase() || s.id === category.dimension_schema);
        if (found) initialSchemaVal = found.id;
        else initialSchemaVal = category.dimension_schema; // Might be an old UUID leftover
    }

    setFormData({
      name: category.name,
      description: category.description || "",
      parentId: category.parent_id || "null",
      dimensionSchema: initialSchemaVal as any,
      defaultUnit: category.default_uom_code || "",
      allowedMaterials: categoryAllowedMaterials
            .filter((r: any) => r.category_id === category.id)
            .map((r: any) => r.material_id),
      allowedUnits: categoryAllowedUnits
            .filter((r: any) => r.category_id === category.id)
            .map((r: any) => r.uom_code)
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
  // Sub-components moved to CategoryForm.tsx

  const CreateCategoryDialog = (
    <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="p-2 bg-primary/10 rounded-md">
                <Plus className="h-5 w-5 text-primary" />
            </div>
            Nova Categoria
          </DialogTitle>
          <DialogDescription>
            Organize seu catálogo criando departamentos e subcategorias.
          </DialogDescription>
        </DialogHeader>

        <CategoryForm 
            mode="create"
            categories={categoriesFromQuery}
            materials={materials}
            units={units}
            dynamicSchemas={dynamicSchemas}
            categoryAllowedMaterials={categoryAllowedMaterials}
            categoryAllowedUnits={categoryAllowedUnits}
            isLoading={createMutation.isPending}
            onCancel={() => setIsCreateDialogOpen(false)}
            onSubmit={(data) => createMutation.mutate(data)}
        />
      </DialogContent>
    </Dialog>
  );

  const EditCategoryDialog = (
    <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="p-2 bg-primary/10 rounded-md">
                <Pencil className="h-5 w-5 text-primary" />
            </div>
            Editar Categoria
          </DialogTitle>
          <DialogDescription>
            Atualize as informações e regras desta categoria.
          </DialogDescription>
        </DialogHeader>
        
        <CategoryForm 
            mode="edit"
            initialData={{
                id: editingCategory?.id,
                name: formData.name,
                description: formData.description,
                parentId: formData.parentId,
                dimensionSchema: formData.dimensionSchema,
                defaultUnit: formData.defaultUnit,
                allowedMaterials: formData.allowedMaterials,
                allowedUnits: formData.allowedUnits
            }}
            categories={categoriesFromQuery}
            materials={materials}
            units={units}
            dynamicSchemas={dynamicSchemas}
            categoryAllowedMaterials={categoryAllowedMaterials}
            categoryAllowedUnits={categoryAllowedUnits}
            isLoading={updateMutation.isPending}
            onCancel={() => setIsEditDialogOpen(false)}
            onSubmit={(data) => {
                if(editingCategory) {
                    updateMutation.mutate({ ...data, id: editingCategory.id });
                }
            }}
        />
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
    { id: 'default_uom_code', label: 'Un.', width: '60px', align: 'center' },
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
          case 'default_uom_code':
             return (item as any).default_uom_code ? (
                 <Badge variant="outline" className="font-mono text-[10px] h-5">{(item as any).default_uom_code}</Badge>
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
                        setFormData({ name: "", description: "", parentId: "null", dimensionSchema: "general", defaultUnit: "", allowedMaterials: [], allowedUnits: [] });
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
                                setFormData({ name: "", description: "", parentId: "null", dimensionSchema: "general", defaultUnit: "", allowedMaterials: [], allowedUnits: [] });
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
