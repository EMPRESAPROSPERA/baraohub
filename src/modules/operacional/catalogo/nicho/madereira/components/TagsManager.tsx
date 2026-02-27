import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
import { AlertTriangle, Pencil, Plus, Search, Tag, Trash2 } from "lucide-react";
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
import { ModuleTableProvider } from "@/core/ui/Layout/module-ui/ModuleTableContext";
import { type ModuleAction, ModuleDataTable, ModuleRowActions, ModuleTableColumn } from "@/core/ui/Layout/module-ui";

interface TagsManagerProps {
  companyId: string;
}

interface TagItem {
  id: string;
  name: string;
  hub_company_id: string;
  created_at?: string;
}

export const TagsManager = ({ companyId }: TagsManagerProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Dialog States
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  
  // Selection States
  const [editingTag, setEditingTag] = useState<TagItem | null>(null);
  const [tagToDelete, setTagToDelete] = useState<TagItem | null>(null);
  
  // Form Data
  const [formData, setFormData] = useState({
    name: ""
  });
  
  const [searchTerm, setSearchTerm] = useState("");

  // -- Queries --
  const { data: tags = [], isLoading } = useQuery({
    queryKey: ['stock-tags', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      const { data, error } = await supabase
        .from(TABLES.STOCK_TAGS)
        .select('*')
        .eq('hub_company_id', companyId)
        .order('name');

      if (error) throw error;
      return data as TagItem[];
    },
    enabled: !!companyId
  });

  // -- Realtime Subscription --
  useEffect(() => {
    if (!companyId) return;

    const channel = supabase
      .channel('tags-list-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'mod_stock',
          table: 'tags',
          filter: `hub_company_id=eq.${companyId}`
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['stock-tags', companyId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [companyId, queryClient]);

  // Filtered Data
  const filteredTags = tags.filter(t => 
    t.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // -- Mutations --
  const createMutation = useMutation({
    mutationFn: async (data: { name: string }) => {
      if (!companyId) throw new Error('Company ID missing');
      
      const { error } = await supabase
        .from(TABLES.STOCK_TAGS)
        .insert([{
          name: data.name,
          hub_company_id: companyId,
        }]);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-tags', companyId] });
      toast({ title: "Sucesso!", description: "Tag criada com sucesso." });
      setIsCreateDialogOpen(false);
      setFormData({ name: "" });
    },
    onError: (err: unknown) => {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  });

  const updateMutation = useMutation({
    mutationFn: async (data: { id: string; name: string }) => {
      const { error } = await supabase
        .from(TABLES.STOCK_TAGS)
        .update({
          name: data.name
        })
        .eq('id', data.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-tags', companyId] });
      toast({ title: "Sucesso!", description: "Tag atualizada." });
      setIsEditDialogOpen(false);
      setEditingTag(null);
    },
    onError: (err: unknown) => {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from(TABLES.STOCK_TAGS)
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-tags', companyId] });
      toast({ title: "Sucesso!", description: "Tag excluída." });
      setIsDeleteDialogOpen(false);
      setTagToDelete(null);
    },
    onError: (err: unknown) => {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  });

  // -- Handlers --
  const handleSubmitCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(formData);
  };

  const handleSubmitEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingTag) {
      updateMutation.mutate({ ...formData, id: editingTag.id });
    }
  };

  const openEdit = (tag: TagItem) => {
    setEditingTag(tag);
    setFormData({
      name: tag.name
    });
    setIsEditDialogOpen(true);
  };

  const openDelete = (tag: TagItem) => {
    setTagToDelete(tag);
    setIsDeleteDialogOpen(true);
  };

  // -- Table Config --
  const columns: ModuleTableColumn[] = [
    { id: 'name', label: 'Nome da Tag', minWidth: '400px' },
    { id: 'actions', label: '', width: '80px', align: 'center' }
  ];

  const renderCell = (colId: string, item: TagItem) => {
    switch(colId) {
      case 'name':
        return (
          <div className="flex items-center gap-2 font-medium">
            <Tag className="h-4 w-4 text-primary/70" />
            {item.name}
          </div>
        );
      case 'actions':
        const actions: ModuleAction[] = [
            { 
                id: 'edit', 
                label: 'Editar', 
                icon: Pencil, 
                onClick: () => openEdit(item) 
            },
            { 
                id: 'delete', 
                label: 'Excluir', 
                icon: Trash2, 
                variant: 'destructive',
                onClick: () => openDelete(item) 
            }
        ];
        return <ModuleRowActions actions={actions} />;
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Header / Toolbar */}
      <div className="p-4 border-b flex items-center justify-between bg-card/30">
        <div className="relative max-w-sm w-full">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
                placeholder="Buscar tags..." 
                className="pl-9 h-9 bg-background/80"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
            />
        </div>
        <Button onClick={() => {
            setFormData({ name: "" });
            setIsCreateDialogOpen(true);
        }} className="h-9 gap-2">
            <Plus className="h-4 w-4" /> Nova Tag
        </Button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden p-4">
        <ModuleTableProvider>
             <ModuleDataTable 
                columns={columns}
                data={filteredTags}
                renderCell={(colId, item) => renderCell(colId, item as TagItem)}
                isLoading={isLoading}
                onRowClick={(item) => openEdit(item as TagItem)}
             />
        </ModuleTableProvider>
      </div>

      {/* -- Dialogs -- */}
      
      {/* Create Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Nova Tag</DialogTitle>
                <DialogDescription>Cadastre uma nova tag para classificar produtos (Ex: Promoção, Queima de Estoque).</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmitCreate} className="space-y-4">
                <div className="space-y-2">
                    <Label>Nome</Label>
                    <Input 
                        value={formData.name}
                        onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="Ex: PROMOÇÃO"
                        autoFocus
                        required
                    />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                    <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>Cancelar</Button>
                    <Button type="submit" disabled={createMutation.isPending}>
                        {createMutation.isPending ? "Criando..." : "Criar Tag"}
                    </Button>
                </div>
            </form>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Editar Tag</DialogTitle>
                <DialogDescription>
                    Modifique o nome da tag selecionada.
                </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmitEdit} className="space-y-4">
                <div className="space-y-2">
                    <Label>Nome</Label>
                    <Input 
                        value={formData.name}
                        onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                        required
                    />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                    <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>Cancelar</Button>
                    <Button type="submit" disabled={updateMutation.isPending}>
                        {updateMutation.isPending ? "Salvando..." : "Salvar Alterações"}
                    </Button>
                </div>
            </form>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Excluir Tag?</AlertDialogTitle>
                <AlertDialogDescription>
                    Você tem certeza que deseja excluir <strong>{tagToDelete?.name}</strong>?
                    <br/><br/>
                    <span className="flex items-center gap-2 text-amber-600 bg-amber-50 p-2 rounded border border-amber-200">
                        <AlertTriangle className="h-4 w-4" />
                        Atenção: Esta ação não pode ser desfeita.
                    </span>
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction 
                    onClick={() => tagToDelete && deleteMutation.mutate(tagToDelete.id)}
                    className="bg-destructive hover:bg-destructive/90"
                    disabled={deleteMutation.isPending}
                >
                    {deleteMutation.isPending ? "Excluindo..." : "Confirmar Exclusão"}
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
