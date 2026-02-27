import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/core/ui/hooks/useToast";
import { ArrowRightLeft, ChevronDown, ChevronRight, FolderOpen, List, Package, Pencil, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/core/ui/library/badge";
import { ModuleRowActions, ModuleTableColumn } from "@/core/ui/Layout/module-ui";
import { cn } from "@/core/ui/utils";

import { CRUDManager } from "@/core/ui/components/crud";
import { CategoryForm, CategoryFormValues, categoryFormSchema } from "./CategoryForm";
import { Form } from "@/core/ui/library/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { SearchCombobox } from "@/core/ui/components/modals/SearchCombobox";


interface CategoryManagerProps {
  isOpen?: boolean;
  onClose?: () => void;
  categories?: unknown[]; 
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
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  
  // Custom dialog state for "Move"
  const [isMoveDialogOpen, setIsMoveDialogOpen] = useState(false);
  const [movingCategory, setMovingCategory] = useState<Category | null>(null);
  const [moveTarget, setMoveTarget] = useState<string>("null");
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);

  // Forms
  const createForm = useForm<CategoryFormValues>({
      resolver: zodResolver(categoryFormSchema),
      defaultValues: { name: "", description: "", parentId: "null", dimensionSchema: "general", defaultUnit: "", allowedMaterials: [], allowedUnits: [] }
  });

  const editForm = useForm<CategoryFormValues>({
      resolver: zodResolver(categoryFormSchema),
      defaultValues: { name: "", description: "", parentId: "null", dimensionSchema: "general", defaultUnit: "", allowedMaterials: [], allowedUnits: [] }
  });

  const toggleExpand = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const newSet = new Set(expandedCategories);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setExpandedCategories(newSet);
  };

  // Queries
  const { data: categoriesFromQuery = [], isLoading: isLoadingCategories } = useQuery({
    queryKey: ['categories', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      const { data, error } = await supabase.from(TABLES.CATEGORIES).select('*').eq('hub_company_id', companyId).eq('is_active', true).order('name'); 
      if (error) throw error;
      return data || [];
    },
    enabled: !!companyId
  });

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

      return (schemasRes.data || []).map(s => ({
        ...s,
        allowed_units: (unitsRes.data || []).filter((u: unknown) => u.schema_id === s.id)
      })) as DimensionSchema[];
    },
    enabled: !!companyId
  });

  const { data: units = [] } = useQuery({
    queryKey: ['core-units'],
    queryFn: async () => {
      const { data, error } = await supabase.from(TABLES.CORE_UNITS).select('*').order('sort_order', { ascending: true }).order('label', { ascending: true });
      if (error) throw error;
      return data;
    }
  });

  const { data: materials = [] } = useQuery({
    queryKey: ['stock-materials', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      const { data, error } = await supabase.from(TABLES.STOCK_MATERIALS).select('id, name, material_type').eq('hub_company_id', companyId).order('name');
      if (error) throw error;
      return data || [];
    },
    enabled: !!companyId
  });

  const { data: categoryAllowedMaterials = [] } = useQuery({
    queryKey: ['category-allowed-materials', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      const { data, error } = await supabase.from(TABLES.CATEGORY_ALLOWED_MATERIALS).select('*').eq('hub_company_id', companyId);
      if (error) throw error;
      return data || [];
    },
    enabled: !!companyId
  });

  const { data: categoryAllowedUnits = [] } = useQuery({
    queryKey: ['category-allowed-units', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      const { data, error } = await supabase.from(TABLES.CATEGORY_ALLOWED_UNITS).select('*').eq('hub_company_id', companyId);
      if (error) throw error;
      return data || [];
    },
    enabled: !!companyId
  });

  // Calculate linked items before delete dialog via lazy query explicitly fetched
  const getLinkedItemsCount = async (categoryId: string) => {
       const { count, error } = await supabase
           .from(TABLES.CATALOG_ITEMS)
           .select('*', { count: 'exact', head: true })
           .eq('category_id', categoryId);
       if (error) throw error;
       return count || 0;
  };


  const rawCategories = asTab && categoriesProp ? categoriesProp : categoriesFromQuery;

  // Tree Logic
  const categoryTree = useMemo(() => {
    const map = new Map<string, Category>();
    const roots: Category[] = [];

    rawCategories.forEach(cat => map.set(cat.id, { ...cat, children: [] }));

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
    return roots;
  }, [rawCategories]);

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


  const getSubtreeIds = (rootId: string, allCats: Category[]): string[] => {
    const ids = [rootId];
    const children = allCats.filter(c => c.parent_id === rootId);
    children.forEach(c => ids.push(...getSubtreeIds(c.id, allCats)));
    return ids;
  };


  // -- Mutations --
  const saveMutation = useMutation({
    mutationFn: async (payload: { id?: string; values: CategoryFormValues }) => {
      if (!companyId) throw new Error('Company ID não encontrado');
      const data = payload.values;

      const selectedSchema = dynamicSchemas.find(s => s.id === data.dimensionSchema);
      const schemaName = selectedSchema ? selectedSchema.name : data.dimensionSchema;

      let targetId = payload.id;

      if (targetId) {
        // Edit 1. Update Category
        const { error } = await supabase.from(TABLES.CATEGORIES).update({
          name: data.name,
          description: data.description,
          parent_id: data.parentId === "null" ? null : data.parentId,
          dimension_schema: schemaName,
          dimension_schema_id: data.dimensionSchema !== 'general' ? data.dimensionSchema : null,
          default_uom_code: data.defaultUnit
        }).eq('id', targetId);
        if (error) throw error;
        
        await supabase.from(TABLES.CATEGORY_ALLOWED_MATERIALS).delete().match({ category_id: targetId, hub_company_id: companyId });
        await supabase.from(TABLES.CATEGORY_ALLOWED_UNITS).delete().match({ category_id: targetId, hub_company_id: companyId });

      } else {
        // Create 1. Insert Category
        const { data: newCat, error } = await supabase.from(TABLES.CATEGORIES).insert([{
          name: data.name,
          description: data.description,
          hub_company_id: companyId,
          parent_id: data.parentId === "null" ? null : data.parentId,
          dimension_schema: schemaName,
          dimension_schema_id: data.dimensionSchema !== 'general' ? data.dimensionSchema : null,
          default_uom_code: data.defaultUnit
        }]).select().single();
        if (error) throw error;
        targetId = newCat.id;
      }

      // 2 & 3. Re-insert arrays
      if (data.allowedMaterials.length > 0) {
          const relations = data.allowedMaterials.map(mid => ({ hub_company_id: companyId, category_id: targetId, material_id: mid }));
          const { error } = await supabase.from(TABLES.CATEGORY_ALLOWED_MATERIALS).insert(relations);
          if (error) throw error;
      }

      if (data.allowedUnits.length > 0) {
          const relations = data.allowedUnits.map(code => ({ hub_company_id: companyId, category_id: targetId, uom_code: code }));
          const { error } = await supabase.from(TABLES.CATEGORY_ALLOWED_UNITS).insert(relations);
          if (error) throw error;
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['categories', companyId] });
      await queryClient.invalidateQueries({ queryKey: ['category-allowed-materials', companyId] });
      await queryClient.invalidateQueries({ queryKey: ['category-allowed-units', companyId] });
      toast({ title: "Sucesso!", description: "Categoria salva com sucesso!" });
    },
    onError: (error: unknown) => {
      if (error.message?.includes("idx_categories_slug_unique_per_company")) {
        toast({ title: "Erro de Duplicidade", description: "Já existe uma categoria com este nome/slug nesta empresa.", variant: "destructive" });
      } else {
        toast({ title: "Erro", description: error.message, variant: "destructive" });
      }
      throw error;
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async ({ item, migrationTargetId }: { item: FlatCategory, migrationTargetId?: string }) => {
      if (migrationTargetId && migrationTargetId !== "null") {
          const { error: moveError } = await supabase
              .from(TABLES.CATALOG_ITEMS)
              .update({ category_id: migrationTargetId })
              .eq('category_id', item.id);
          if (moveError) throw moveError;
      }

      const { error } = await supabase.from(TABLES.CATEGORIES).delete().eq('id', item.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['categories', companyId] });
      toast({ title: "Sucesso!", description: "Categoria excluída com sucesso!" });
    },
    onError: (error: unknown) => toast({ title: "Erro", description: error.message, variant: "destructive" })
  });

  const moveMutation = useMutation({
    mutationFn: async (data: { id: string; parentId: string | null }) => {
      const { error } = await supabase.from(TABLES.CATEGORIES).update({ parent_id: data.parentId }).eq('id', data.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['categories', companyId] });
      toast({ title: "Sucesso!", description: "Categoria movida com sucesso!" });
      setMovingCategory(null);
      setIsMoveDialogOpen(false);
    }
  });


  // -- Render Helpers --
  const COLUMNS: ModuleTableColumn[] = [
    { id: 'name', label: 'Nome', minWidth: '300px' },
    { id: 'default_uom_code', label: 'Un.', width: '60px', align: 'center' },
    { id: 'slug', label: 'Slug', minWidth: '150px' },
    { id: 'description', label: 'Descrição', minWidth: '250px' }
  ];

  const renderCell = (colId: string, item: FlatCategory) => {
      const hasChildren = item.children && item.children.length > 0;
      const isExpanded = expandedCategories.has(item.id);

      switch(colId) {
          case 'name':
              return (
                <div style={{ paddingLeft: `${item.level * 24}px` }} className="flex items-center gap-3 w-full" onClick={(e) => hasChildren && toggleExpand(item.id, e)}>
                    {hasChildren ? (
                        <Button variant="ghost" size="icon" className="h-5 w-5 p-0" onClick={(e) => toggleExpand(item.id, e)}>
                            {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                        </Button>
                    ) : (
                        <div className="w-5" />
                    )}
                    
                    <div className="p-1 rounded-md bg-primary/10 shrink-0">
                        {hasChildren ? <FolderOpen className="h-3.5 w-3.5 text-primary" /> : <Package className="h-3.5 w-3.5 text-primary" />}
                    </div>
                    
                    <span className={cn("font-semibold", hasChildren ? "cursor-pointer" : "")}>{item.name}</span>
                    {hasChildren && <Badge variant="secondary" className="text-[9px] h-4 px-1">{item.children?.length}</Badge>}
                </div>
              );
          case 'default_uom_code':
             return item.default_uom_code ? (
                 <Badge variant="outline" className="font-mono text-[10px] h-5">{item.default_uom_code}</Badge>
             ) : <span className="text-muted-foreground text-xs">-</span>;
          case 'slug':
              return <span className="text-muted-foreground text-xs font-mono bg-muted/50 px-1 py-0.5 rounded">{item.slug || '-'}</span>;
          case 'description':
              return <span className="text-muted-foreground text-sm truncate max-w-[200px]">{item.description || '-'}</span>;
          default:
              return null;
      }
  };

  const content = (
      <CRUDManager
        title="Categorias"
        description="Gerencie a hierarquia de produtos e materiais."
        icon={List}
        items={visibleFlatCategories}
        isLoading={isLoadingCategories}
        columns={COLUMNS}
        renderCell={renderCell}
        searchConfig={{ key: 'name', placeholder: 'Buscar categorias...', mode: 'client' }}
        size="xl"
        createModal={{
            title: "Nova Categoria",
            description: "Organize seu catálogo criando departamentos e subcategorias.",
            icon: Plus,
            size: 'lg',
            content: (
                <Form {...createForm}>
                    <CategoryForm
                        mode="create"
                        categories={rawCategories}
                        materials={materials}
                        units={units}
                        dynamicSchemas={dynamicSchemas}
                        categoryAllowedMaterials={categoryAllowedMaterials}
                        categoryAllowedUnits={categoryAllowedUnits}
                    />
                </Form>
            ),
            onSubmit: createForm.handleSubmit(async (values) => {
                createForm.reset({ name: "", description: "", parentId: "null", dimensionSchema: "general", defaultUnit: "", allowedMaterials: [], allowedUnits: [] });
                return saveMutation.mutateAsync({ values });
            }),
            isLoading: saveMutation.isPending,
            submitLabel: 'Criar Categoria'
        }}
        editModal={{
            getTitle: (item) => `Editar Categoria: ${item.name}`,
            getContent: (item) => {
                let initialSchemaVal = 'general';
                if ((item as unknown).dimension_schema_id) {
                    initialSchemaVal = (item as unknown).dimension_schema_id;
                } else if ((item as unknown).dimension_schema && (item as unknown).dimension_schema !== 'general') {
                    const found = dynamicSchemas.find(s => s.name?.toLowerCase() === (item as unknown).dimension_schema?.toLowerCase() || s.id === (item as unknown).dimension_schema);
                    if (found) initialSchemaVal = found.id;
                    else initialSchemaVal = (item as unknown).dimension_schema;
                }

                editForm.reset({
                    name: item.name,
                    description: item.description || "",
                    parentId: item.parent_id || "null",
                    dimensionSchema: initialSchemaVal,
                    defaultUnit: item.default_uom_code || "",
                    allowedMaterials: categoryAllowedMaterials.filter((r: unknown) => r.category_id === item.id).map((r: unknown) => r.material_id),
                    allowedUnits: categoryAllowedUnits.filter((r: unknown) => r.category_id === item.id).map((r: unknown) => r.uom_code)
                });
                return (
                    <Form {...editForm}>
                        <CategoryForm
                            mode="edit"
                            categoryId={item.id}
                            categories={rawCategories}
                            materials={materials}
                            units={units}
                            dynamicSchemas={dynamicSchemas}
                            categoryAllowedMaterials={categoryAllowedMaterials}
                            categoryAllowedUnits={categoryAllowedUnits}
                        />
                    </Form>
                );
            },
            onSubmit: (item) => {
                 return editForm.handleSubmit(async (values) => saveMutation.mutateAsync({ id: item.id, values }))();
            },
            isLoading: saveMutation.isPending,
            size: 'lg',
            submitLabel: 'Salvar Alterações'
        }}
        deleteConfig={{
            entityType: "categoria",
            getName: (item) => item.name,
            warningMessage: async (item) => {
                const count = await getLinkedItemsCount(item.id);
                setCategoryToDelete(item);
                return count > 0 ? `Existem ${count} itens nesta categoria. Selecione uma categoria destino para migração.` : undefined;
            },
            migrationOptions: (item) => {
                const descendants = getSubtreeIds(item.id, fullFlatTree);
                return fullFlatTree
                   .filter(c => !descendants.includes(c.id))
                   .map(c => ({ id: c.id, name: `${c.level > 0 ? '└ '.repeat(c.level) : ''}${c.name}` }));
            },
            onDelete: (item, migrationTargetId) => deleteMutation.mutate({ item, migrationTargetId }),
            isLoading: deleteMutation.isPending
        }}
        renderActions={(item, handleEdit, handleDeleteRequest) => {
            const actions = [
                  { 
                      id: 'move', 
                      label: 'Mover', 
                      icon: ArrowRightLeft, 
                      onClick: () => {
                          setMoveTarget(item.parent_id || "null");
                          setMovingCategory(item);
                          setIsMoveDialogOpen(true);
                      } 
                  },
                  { 
                      id: 'edit', 
                      label: 'Editar', 
                      icon: Pencil, 
                      onClick: handleEdit 
                  },
                  { 
                      id: 'delete', 
                      label: 'Excluir', 
                      icon: Trash2, 
                      variant: 'destructive' as const,
                      onClick: handleDeleteRequest 
                  }
              ];
              return <ModuleRowActions actions={actions} />;
        }}
        // Remove default row click to prevent collision with expanded chevron row bounds
        onRowClick={undefined} 
        className={cn(
            "flex-1", 
            !asTab && "border-0 shadow-none bg-transparent", // Strip borders/shadows if inside a tight dialog
            asTab && "h-full"
        )}
      />
  );


  // Extra Dialogs that don't fit CRUD lifecycle naturally (Move Category)
  const additionalDialogs = (
      <Dialog open={isMoveDialogOpen} onOpenChange={setIsMoveDialogOpen}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Mover Categoria</DialogTitle>
          <DialogDescription>
            Selecione a nova categoria pai para <br/><strong>"{movingCategory?.name}"</strong>.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 pt-4">
           <div className="space-y-2">
            <Label>Mover para</Label>
            <SearchCombobox
               items={fullFlatTree.filter(c => movingCategory && !getSubtreeIds(movingCategory.id, fullFlatTree).includes(c.id))}
               value={moveTarget === "null" ? "" : moveTarget}
               onSelect={(val) => setMoveTarget(val || "null")}
               getLabel={(cat) => `${cat.level > 0 ? '└ '.repeat(cat.level) : ''}${cat.name}`}
               getId={(cat) => cat.id}
               placeholder="-- Raiz (Sem Pai) --"
               searchPlaceholder="Buscar categoria destino..."
            />
           </div>
          <div className="flex justify-end gap-2 pt-4">
             <Button type="button" variant="outline" onClick={() => setIsMoveDialogOpen(false)}>Cancelar</Button>
             <Button 
                onClick={() => movingCategory && moveMutation.mutate({ id: movingCategory.id, parentId: moveTarget === "null" ? null : moveTarget })} 
                disabled={moveMutation.isPending || moveTarget === (movingCategory?.parent_id || "null")}
              >
                {moveMutation.isPending ? 'Movendo...' : 'Mover'}
              </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );

  if (asTab) {
      return (
          <div className="w-full h-full flex flex-col">
              {content}
              {additionalDialogs}
          </div>
      );
  }

  return (
      <>
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-5xl h-[85vh] p-0 flex flex-col gap-0 bg-background/95 backdrop-blur-3xl border-border/60 shadow-2xl overflow-hidden">
                <div className="flex-1 overflow-hidden p-6 bg-muted/10">
                    <div className="h-full bg-background rounded-xl border border-border shadow-sm overflow-hidden flex flex-col">
                        {content}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
        {additionalDialogs}
      </>
  );
};
