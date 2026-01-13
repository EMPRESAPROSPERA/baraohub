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
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";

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
  description?: string;
  parent_id?: string | null;
  hub_company_id: string;
  children?: Category[]; 
}

interface FlatCategory extends Category {
  level: number;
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
    parentId: "null" as string 
  });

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
    queryKey: ['product-categories', companyId],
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

  // Recursively get all descendant IDs to prevent circular parents
  const getSubtreeIds = (rootId: string, allCats: Category[]): string[] => {
    const ids = [rootId];
    const children = allCats.filter(c => c.parent_id === rootId);
    children.forEach(c => ids.push(...getSubtreeIds(c.id, allCats)));
    return ids;
  };

  const availableParents = useMemo(() => {
    const targetCategory = editingCategory || movingCategory; 
    if (!targetCategory) return rawCategories;
    
    const descendantIds = getSubtreeIds(targetCategory.id, rawCategories);
    return rawCategories.filter(c => !descendantIds.includes(c.id));
  }, [rawCategories, editingCategory, movingCategory]);


  // Real-time subscription
  useEffect(() => {
    if (!companyId || !asTab) return;

    const channel = supabase
      .channel(`category-changes-${companyId}`)
      .on(
        'postgres_changes',
        {
          event: '*', 
          schema: 'public',
          table: TABLES.CATEGORIES,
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
    mutationFn: async (data: { name: string; description: string; parentId: string }) => {
      if (!companyId) throw new Error('Company ID não encontrado');

      const { error } = await supabase
        .from(TABLES.CATEGORIES)
        .insert([{
          name: data.name,
          description: data.description,
          hub_company_id: companyId,
          parent_id: data.parentId === "null" ? null : data.parentId
        }]);

      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['product-categories'] });
      toast({ title: "Sucesso!", description: "Categoria criada com sucesso!" });
      setFormData({ name: "", description: "", parentId: "null" });
      setIsCreateDialogOpen(false);
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    }
  });

  const updateMutation = useMutation({
    mutationFn: async (data: { id: string; name: string; description: string; parentId: string }) => {
      const { error } = await supabase
        .from(TABLES.CATEGORIES)
        .update({
          name: data.name,
          description: data.description,
          parent_id: data.parentId === "null" ? null : data.parentId
        })
        .eq('id', data.id);

      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['product-categories'] });
      toast({ title: "Sucesso!", description: "Categoria atualizada com sucesso!" });
      setEditingCategory(null);
      setFormData({ name: "", description: "", parentId: "null" });
      setIsEditDialogOpen(false);
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (categoryId: string) => {
      const { error } = await supabase
        .from(TABLES.CATEGORIES)
        .delete()
        .eq('id', categoryId);

      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['product-categories'] });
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
      await queryClient.invalidateQueries({ queryKey: ['product-categories'] });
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
        parentId: formData.parentId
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

  const onDragEnd = (result: DropResult) => {
    const { combine, draggableId } = result;

    if (combine) {
      // Reparenting via "Drop On"
      const targetId = combine.draggableId;
      const movedId = draggableId;

      if (targetId === movedId) return;

      // Circular check
      const subtreeIds = getSubtreeIds(movedId, rawCategories);
      if (subtreeIds.includes(targetId)) {
         toast({ title: "Ação Inválida", description: "Não é possível mover uma categoria para dentro de sua filha.", variant: "destructive" });
         return;
      }

      moveMutation.mutate({ id: movedId, parentId: targetId });
    }
    
    // Future: Reordering logic if result.destination exists
  };

  const handleOpenEditDialog = (category: Category) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      description: category.description || "",
      parentId: category.parent_id || "null"
    });
    setIsEditDialogOpen(true);
  };

  const handleOpenMoveDialog = (category: Category) => {
    setMovingCategory(category);
    setFormData({
      name: "",
      description: "",
      parentId: category.parent_id || "null"
    });
    setIsMoveDialogOpen(true);
  };

  const handleOpenDeleteDialog = (category: Category) => {
    setCategoryToDelete(category);
    setIsDeleteDialogOpen(true);
  };

  // -- Render Helpers --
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
               <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
     </div>
  );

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
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              placeholder="Ex: Madeiras, Tábuas"
              required
              autoFocus
            />
          </div>
          <ParentSelect />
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
        </DialogHeader>
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Nome *</Label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              required
              autoFocus
            />
          </div>
          <ParentSelect />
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
                   <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
           </div>
          <div className="flex justify-end gap-2 pt-4">
             <Button type="button" variant="outline" onClick={() => setIsMoveDialogOpen(false)}>Cancelar</Button>
             <Button type="submit" disabled={moveMutation.isPending}>
               {moveMutation.isPending ? 'Movendo...' : 'Mover'}
             </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );

  const DeleteCategoryDialog = (
    <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
          <AlertDialogDescription>
            Tem certeza que deseja excluir <strong>"{categoryToDelete?.name}"</strong>?
            <br />
            Se houver subcategorias, elas podem ficar órfãs se não tratadas.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => setCategoryToDelete(null)}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => categoryToDelete && deleteMutation.mutate(categoryToDelete.id)}
            className="bg-destructive hover:bg-destructive/90"
          >
            Excluir
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  const content = (
    <div className="space-y-4">
      <Card className="p-4 bg-gradient-to-br from-background to-muted/20 border-2">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div 
                className="p-2 rounded-lg text-primary-foreground shadow-md shadow-primary/20"
                style={{ background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))' }}
              >
                <List className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold tracking-tight">Categorias</h2>
                <p className="text-muted-foreground text-xs">
                  Arraste uma categoria sobre outra para torná-la filha.
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Button 
                onClick={() => {
                   setFormData({ name: "", description: "", parentId: "null" });
                   setIsCreateDialogOpen(true);
                }} 
                size="sm"
                className="h-7 px-2.5 gap-1.5 text-xs shadow-sm hover:shadow-md transition-shadow"
              >
                <Plus className="h-3.5 w-3.5" />
                Nova Categoria
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Main Content Area */}
      {categoriesError ? (
        <Card className="p-6 border-red-200 bg-red-50 dark:bg-red-900/20">
            <p className="text-red-600 font-semibold mb-2">Erro ao carregar categorias</p>
            <p className="text-sm text-red-500">{categoriesError.message}</p>
        </Card>
      ) : isLoadingCategories ? (
        <Card className="p-12 text-center">
            <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">Carregando...</p>
        </Card>
      ) : !rawCategories || rawCategories.length === 0 ? (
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
      ) : (
        <DragDropContext onDragEnd={onDragEnd}>
            <Droppable droppableId="categories-list" isCombineEnabled>
              {(provided) => (
                <Card className="overflow-hidden" ref={provided.innerRef} {...provided.droppableProps}>
                   <div className="divide-y divide-border">
                      {visibleFlatCategories.map((node) => {
                          const hasChildren = node.children && node.children.length > 0;
                          const currentlyExpanded = expandedCategories.has(node.id);
                          
                          return (
                            <Draggable key={node.id} draggableId={node.id} index={0}> 
                              {(provided, snapshot) => (
                                <div
                                   ref={provided.innerRef}
                                   {...provided.draggableProps}
                                   className={cn(
                                     "flex items-center justify-between gap-4 p-2 transition-all duration-200 border-b last:border-b-0",
                                     snapshot.isDragging ? "bg-primary/10 shadow-lg border-transparent" : "hover:bg-muted/50 bg-background",
                                     snapshot.combineTargetFor && "bg-primary/20 ring-2 ring-inset ring-primary" // Highlight drop target
                                   )}
                                   style={{
                                      ...provided.draggableProps.style,
                                      marginLeft: (node.level * 24) + "px" // Indentation via margin
                                   }}
                                >
                                  <div className="flex items-center gap-3 flex-1 min-w-0">
                                     <div {...provided.dragHandleProps} className="cursor-grab active:cursor-grabbing text-muted-foreground/50 hover:text-foreground">
                                        <GripVertical className="h-4 w-4" />
                                     </div>

                                     {hasChildren ? (
                                      <Button 
                                        variant="ghost" 
                                        size="icon" 
                                        className="h-6 w-6 p-0 shrink-0" 
                                        onClick={() => toggleExpand(node.id)}
                                      >
                                        {currentlyExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                                      </Button>
                                     ) : (
                                       <div className="w-6 shrink-0" /> 
                                     )}
                      
                                    <div className="p-1.5 rounded-md bg-primary/10 group-hover:bg-primary/20 transition-colors shrink-0">
                                       {hasChildren ? <FolderOpen className="h-4 w-4 text-primary" /> : <Package className="h-4 w-4 text-primary" />}
                                    </div>
                                    
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center gap-2">
                                         <h4 className="font-semibold text-sm group-hover:text-primary transition-colors">
                                          {node.name}
                                        </h4>
                                        {node.children && node.children.length > 0 && (
                                           <Badge variant="outline" className="text-[10px] h-4 px-1">{node.children.length}</Badge>
                                        )}
                                      </div>
                                      {node.description && (
                                        <p className="text-xs text-muted-foreground line-clamp-1">
                                          {node.description}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                      
                                  <div className="flex items-center gap-1 shrink-0">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleOpenMoveDialog(node)}
                                      className="h-8 w-8 p-0 hover:bg-primary/10 hover:text-primary"
                                      title="Mover (Alterar Hierarquia)"
                                    >
                                      <ArrowRightLeft className="h-3.5 w-3.5" />
                                    </Button>
                      
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleOpenEditDialog(node)}
                                      className="h-8 w-8 p-0 hover:bg-primary/10 hover:text-primary"
                                      title="Editar"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleOpenDeleteDialog(node)}
                                      className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                                      title="Excluir"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </div>
                                </div>
                              )}
                            </Draggable>
                          );
                      })}
                      {provided.placeholder}
                   </div>
                </Card>
              )}
            </Droppable>
        </DragDropContext>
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
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Gerenciar Categorias</DialogTitle>
          </DialogHeader>
          {content}
        </DialogContent>
      </Dialog>
      {Dialogs}
    </>
  );
};
