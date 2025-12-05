import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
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
import { Pencil, Trash2, Plus, RefreshCw, Package, List, Grid3x3 } from "lucide-react";
import { Card } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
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

interface CategoryManagerProps {
  isOpen?: boolean;
  onClose?: () => void;
  categories?: any[]; // Opcional - se não fornecido, busca internamente quando asTab=true
  companyId: string;
  asTab?: boolean; // Novo prop para renderizar como aba ao invés de dialog
}

export const CategoryManager = ({ isOpen = false, onClose, categories: categoriesProp, companyId, asTab = false }: CategoryManagerProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<any>(null);
  const [viewMode, setViewMode] = useState<"cards" | "list">("cards"); // Modo de visualização
  const [formData, setFormData] = useState({
    name: "",
    description: ""
  });

  // Buscar categorias internamente quando usado como tab (se não fornecidas como prop)
  const { data: categoriesFromQuery = [], isLoading: isLoadingCategories, error: categoriesError, refetch: refetchCategories } = useQuery({
    queryKey: ['product-categories', companyId],
    queryFn: async () => {
      if (!companyId) {
        console.log('[CategoryManager] Sem companyId, retornando array vazio');
        return [];
      }

      console.log('[CategoryManager] Buscando categorias para companyId:', companyId);

      // Buscar categorias apenas por hub_company_id (sistema novo)
      const { data, error } = await supabase
        .from('mod_estoque_produto_categoria')
        .select('*')
        .eq('hub_company_id', companyId)
        .eq('is_active', true)
        .order('name');

      if (error) {
        console.error('[CategoryManager] Erro ao buscar categorias:', error);
        throw error;
      }
      
      console.log('[CategoryManager] Categorias encontradas:', data?.length || 0, data);
      return data || [];
    },
    enabled: asTab && !!companyId // Sempre buscar quando usado como tab
  });

  // Debug log
  if (categoriesError) {
    console.error('[CategoryManager] Erro na query de categorias:', categoriesError);
  }

  // Usar categorias da prop se fornecidas, senão usar do query
  const categories = categoriesProp || categoriesFromQuery;

  // Debug: log do estado da query
  useEffect(() => {
    console.log('[CategoryManager] Estado da query:', {
      asTab,
      categoriesProp: categoriesProp?.length || 0,
      categoriesFromQuery: categoriesFromQuery?.length || 0,
      categories: categories?.length || 0,
      isLoadingCategories,
      categoriesError: categoriesError?.message,
      companyId,
      enabled: asTab && !!companyId
    });
  }, [asTab, categoriesProp, categoriesFromQuery, categories, isLoadingCategories, categoriesError, companyId]);

  // Subscription para atualização em tempo real
  useEffect(() => {
    if (!companyId || !asTab) return;

    console.log('[CategoryManager] Configurando subscription Realtime para companyId:', companyId);

    // Criar subscription para escutar mudanças na tabela
    const channel = supabase
      .channel(`category-changes-${companyId}`)
      .on(
        'postgres_changes',
        {
          event: '*', // Escutar todos os eventos (INSERT, UPDATE, DELETE)
          schema: 'public',
          table: 'mod_estoque_produto_categoria',
          filter: `hub_company_id=eq.${companyId}`, // Apenas categorias da empresa atual
        },
        (payload) => {
          console.log('[CategoryManager] Mudança detectada via Realtime:', payload);
          
          // Invalidar e refetch automaticamente quando houver mudanças
          queryClient.invalidateQueries({ queryKey: ['product-categories', companyId] });
          queryClient.invalidateQueries({ queryKey: ['product-categories'] });
          
          // Refetch imediato
          queryClient.refetchQueries({ queryKey: ['product-categories', companyId] });
        }
      )
      .subscribe((status) => {
        console.log('[CategoryManager] Status da subscription:', status);
      });

    // Cleanup: remover subscription quando o componente desmontar ou companyId mudar
    return () => {
      console.log('[CategoryManager] Removendo subscription Realtime');
      supabase.removeChannel(channel);
    };
  }, [companyId, asTab, queryClient]);

  const createMutation = useMutation({
    mutationFn: async (data: { name: string; description: string }) => {
      if (!companyId) {
        throw new Error('Company ID não encontrado');
      }

      const { error } = await supabase
        .from('mod_estoque_produto_categoria')
        .insert([{
          name: data.name,
          description: data.description,
          hub_company_id: companyId,
          company_id: companyId // Campo obrigatório para compatibilidade
        }]);

      if (error) throw error;
    },
    onSuccess: async () => {
      // O Realtime vai atualizar automaticamente, mas invalidamos aqui também para garantir resposta imediata
      await queryClient.invalidateQueries({ queryKey: ['product-categories'] });
      await queryClient.refetchQueries({ queryKey: ['product-categories', companyId] });
      toast({ 
        title: "Sucesso!", 
        description: "Categoria criada com sucesso!" 
      });
      setFormData({ name: "", description: "" });
      setIsCreateDialogOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao criar categoria",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const updateMutation = useMutation({
    mutationFn: async (data: { id: string; name: string; description: string }) => {
      const { error } = await supabase
        .from('mod_estoque_produto_categoria')
        .update({
          name: data.name,
          description: data.description
        })
        .eq('id', data.id);

      if (error) throw error;
    },
    onSuccess: async () => {
      // O Realtime vai atualizar automaticamente, mas invalidamos aqui também para garantir resposta imediata
      await queryClient.invalidateQueries({ queryKey: ['product-categories'] });
      await queryClient.refetchQueries({ queryKey: ['product-categories', companyId] });
      toast({ 
        title: "Sucesso!", 
        description: "Categoria atualizada com sucesso!" 
      });
      setEditingCategory(null);
      setFormData({ name: "", description: "" });
      setIsEditDialogOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao atualizar categoria",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (categoryId: string) => {
      const { error } = await supabase
        .from('mod_estoque_produto_categoria')
        .delete()
        .eq('id', categoryId);

      if (error) throw error;
    },
    onSuccess: async () => {
      // O Realtime vai atualizar automaticamente, mas invalidamos aqui também para garantir resposta imediata
      await queryClient.invalidateQueries({ queryKey: ['product-categories'] });
      await queryClient.refetchQueries({ queryKey: ['product-categories', companyId] });
      toast({ 
        title: "Sucesso!", 
        description: "Categoria excluída com sucesso!" 
      });
      setCategoryToDelete(null);
      setIsDeleteDialogOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao excluir categoria",
        description: error.message,
        variant: "destructive"
      });
    }
  });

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
        description: formData.description
      });
    }
  };

  const handleOpenCreateDialog = () => {
    setFormData({ name: "", description: "" });
    setIsCreateDialogOpen(true);
  };

  const handleOpenEditDialog = (category: any) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      description: category.description || ""
    });
    setIsEditDialogOpen(true);
  };

  const handleOpenDeleteDialog = (category: any) => {
    setCategoryToDelete(category);
    setIsDeleteDialogOpen(true);
  };

  const handleCloseCreateDialog = () => {
    setIsCreateDialogOpen(false);
    setFormData({ name: "", description: "" });
  };

  const handleCloseEditDialog = () => {
    setIsEditDialogOpen(false);
    setEditingCategory(null);
    setFormData({ name: "", description: "" });
  };

  const content = (
    <div className="space-y-4">
      {/* Header com ações */}
      <Card className="p-4 bg-gradient-to-br from-background to-muted/20 border-2">
        <div className="flex flex-col gap-3">
          {/* Título e descrição */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div 
                className="p-2 rounded-lg text-primary-foreground shadow-md shadow-primary/20"
                style={{
                  background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))'
                }}
              >
                <Package className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold tracking-tight">
                  Categorias de Produtos
                </h2>
                <p className="text-muted-foreground text-xs">
                  Organize seus produtos em categorias para facilitar a gestão
                </p>
              </div>
            </div>
            
            {/* Botões de ação */}
            <div className="flex items-center gap-2">
              <Button 
                onClick={handleOpenCreateDialog} 
                size="sm"
                className="h-7 px-2.5 gap-1.5 text-xs shadow-sm hover:shadow-md transition-shadow"
              >
                <Plus className="h-3.5 w-3.5" />
                Nova Categoria
              </Button>
            </div>
          </div>

          {/* Barra de ferramentas */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-end gap-3 pt-3 border-t">
            {/* Todos os controles alinhados à direita */}
            <div className="flex items-center gap-2 flex-wrap justify-end">
              {/* Toggle de visualização */}
              <div className="flex items-center gap-0.5 p-0.5 bg-muted/50 rounded-md border">
                <Button
                  variant={viewMode === "list" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode("list")}
                  className="h-7 px-2.5"
                  title="Visualização em Lista"
                >
                  <List className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant={viewMode === "cards" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode("cards")}
                  className="h-7 px-2.5"
                  title="Visualização em Cards"
                >
                  <Grid3x3 className="h-3.5 w-3.5" />
                </Button>
              </div>

              {/* Separador visual */}
              <div className="h-6 w-px bg-border" />

              {/* Botão de atualizar */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetchCategories()}
                disabled={isLoadingCategories}
                className="h-7 px-2.5 gap-1.5 text-xs"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isLoadingCategories ? 'animate-spin' : ''}`} />
                {isLoadingCategories ? 'Atualizando...' : 'Atualizar'}
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Lista de categorias */}
      {categoriesError ? (
        <Card className="p-6 border-red-200 bg-red-50 dark:bg-red-900/20">
          <div className="text-center">
            <p className="text-red-600 dark:text-red-400 font-semibold mb-2">
              Erro ao carregar categorias
            </p>
            <p className="text-sm text-red-500 dark:text-red-300">
              {categoriesError.message}
            </p>
          </div>
        </Card>
      ) : isLoadingCategories ? (
        <Card className="p-12">
          <div className="text-center">
            <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">Carregando categorias...</p>
          </div>
        </Card>
      ) : !categories || categories.length === 0 ? (
        <Card className="p-12 border-dashed">
          <div className="text-center space-y-4">
            <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center">
              <Package className="h-8 w-8 text-muted-foreground" />
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-2">Nenhuma categoria cadastrada</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Comece criando sua primeira categoria para organizar seus produtos
              </p>
              <Button onClick={handleOpenCreateDialog} className="gap-2">
                <Plus className="h-4 w-4" />
                Criar Primeira Categoria
              </Button>
            </div>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {/* Visualização em Cards */}
          {viewMode === "cards" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {categories.map((category) => (
                <Card 
                  key={category.id} 
                  className="group hover:shadow-xl transition-all duration-300 border-2 hover:border-primary/30 bg-gradient-to-br from-card to-card/50"
                >
                  <div className="p-4">
                    <div className="flex items-start gap-2.5 mb-3">
                      <div className="p-2 rounded-md bg-primary/10 group-hover:bg-primary/20 transition-colors">
                        <Package className="h-4 w-4 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-base mb-1.5 truncate group-hover:text-primary transition-colors">
                          {category.name}
                        </h4>
                        {category.description && (
                          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                            {category.description}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-3 border-t bg-muted/30 -mx-4 -mb-4 px-4 py-2 rounded-b-lg">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenEditDialog(category)}
                        className="h-8 w-8 p-0 hover:bg-primary/10 hover:text-primary"
                        title="Editar categoria"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenDeleteDialog(category)}
                        className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                        title="Excluir categoria"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {/* Visualização em Lista */}
          {viewMode === "list" && (
            <Card className="overflow-hidden">
              <div className="divide-y divide-border">
                {categories.map((category, index) => (
                  <div
                    key={category.id}
                    className="group hover:bg-muted/50 transition-colors duration-200 last:border-b-0"
                  >
                    <div className="p-3 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="p-2 rounded-md bg-primary/10 group-hover:bg-primary/20 transition-colors shrink-0">
                          <Package className="h-4 w-4 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-semibold text-sm mb-0.5 group-hover:text-primary transition-colors">
                            {category.name}
                          </h4>
                          {category.description && (
                            <p className="text-xs text-muted-foreground line-clamp-1">
                              {category.description}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenEditDialog(category)}
                          className="h-9 w-9 p-0 hover:bg-primary/10 hover:text-primary"
                          title="Editar categoria"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenDeleteDialog(category)}
                          className="h-9 w-9 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                          title="Excluir categoria"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );

  // Dialog de Criar Categoria
  const CreateCategoryDialog = (
    <Dialog open={isCreateDialogOpen} onOpenChange={handleCloseCreateDialog}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Nova Categoria
          </DialogTitle>
          <DialogDescription>
            Crie uma nova categoria para organizar seus produtos
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="create-name">Nome da Categoria *</Label>
            <Input
              id="create-name"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              placeholder="Ex: Móveis, Tábuas, Ferramentas"
              required
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="create-description">Descrição</Label>
            <Textarea
              id="create-description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Descrição opcional da categoria"
              rows={3}
            />
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleCloseCreateDialog}
              disabled={createMutation.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Criando...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Criar Categoria
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );

  // Dialog de Editar Categoria
  const EditCategoryDialog = (
    <Dialog open={isEditDialogOpen} onOpenChange={handleCloseEditDialog}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Pencil className="h-5 w-5" />
            Editar Categoria
          </DialogTitle>
          <DialogDescription>
            Atualize as informações da categoria
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="edit-name">Nome da Categoria *</Label>
            <Input
              id="edit-name"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              placeholder="Ex: Móveis, Tábuas, Ferramentas"
              required
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-description">Descrição</Label>
            <Textarea
              id="edit-description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Descrição opcional da categoria"
              rows={3}
            />
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleCloseEditDialog}
              disabled={updateMutation.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={updateMutation.isPending}
            >
              {updateMutation.isPending ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Atualizando...
                </>
              ) : (
                <>
                  <Pencil className="h-4 w-4 mr-2" />
                  Salvar Alterações
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );

  // Dialog de Confirmar Exclusão
  const DeleteCategoryDialog = (
    <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
          <AlertDialogDescription>
            Tem certeza que deseja excluir a categoria <strong>"{categoryToDelete?.name}"</strong>?
            <br />
            <span className="text-sm text-muted-foreground">
              Esta ação não pode ser desfeita. Produtos associados a esta categoria não serão excluídos.
            </span>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => setCategoryToDelete(null)}>
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              if (categoryToDelete) {
                deleteMutation.mutate(categoryToDelete.id);
              }
            }}
            disabled={deleteMutation.isPending}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {deleteMutation.isPending ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Excluindo...
              </>
            ) : (
              <>
                <Trash2 className="h-4 w-4 mr-2" />
                Excluir
              </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  if (asTab) {
    return (
      <>
        {content}
        {CreateCategoryDialog}
        {EditCategoryDialog}
        {DeleteCategoryDialog}
      </>
    );
  }

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Gerenciar Categorias</DialogTitle>
            <DialogDescription>
              Crie, edite ou exclua categorias de produtos
            </DialogDescription>
          </DialogHeader>
          {content}
        </DialogContent>
      </Dialog>
      {CreateCategoryDialog}
      {EditCategoryDialog}
      {DeleteCategoryDialog}
    </>
  );
};
