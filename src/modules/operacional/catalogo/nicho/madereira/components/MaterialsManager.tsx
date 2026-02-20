import { useState, useEffect } from "react";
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
import { Check, X } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/ui/library/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/core/ui/library/popover";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Pencil, Trash2, Plus, RefreshCw, Layers, Search, AlertTriangle } from "lucide-react";
import { Card } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
  } from "@/core/ui/library/command";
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
import { ModuleDataTable, ModuleTableColumn, ModuleRowActions, type ModuleAction, ModuleDataToolbar } from "@/core/ui/Layout/module-ui";
import { cn } from "@/core/ui/utils";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";

// Comprehensive list of icons for materials
// Enhanced Icon Library - Safe & Category Organized
const MATERIAL_ICONS = Array.from(new Set([
  // Woods & Nature
  '🌲', '🌳', '🌴', '🌵', '🌾', '🌿', '🍃', '🍁', '🪵', '🪨', '🍄', '💐', '🎋', '🎍',
  // Construction & Materials
  '🧱', '🏠', '🏡', '🏚️', '🏗️', '🏛️', '🏟️', '🏘️', '🚪', '🪟', '🛖', '⛺', '🌉', '🏯', '🔨', '🪚', '🔧', '🪛', '🔩', '⚙️', '⛓️', '🪝', '📏', '📐',
  // Furniture & Decor
  '🪑', '🛋️', '🛏️', '🪞', '🧸', '🖼️', '🏺', '🏮', '📦', '🎁', '🎀', '🧶', '🧵',
  // Business & Office
  '💼', '📁', '📂', '🗂️', '📅', '📌', '📍', '📎', '✂️', '🖊️', '📝', '📊', '📈', '📉',
  // Colors & Symbols
  '🔴', '🟠', '🟡', '🟢', '🔵', '🟣', '⚫', '⚪', '🟤',
  '🟥', '🟧', '🟨', '🟩', '🟦', '🟪', '⬛', '⬜', '🟫',
  '🔶', '🔷', '🔸', '🔹', '🔺', '🔻', '💠', '🔘',
  // Misc
  '✨', '⭐', '🌟', '🔥', '💧', '⚡', '❄️', '💎', '🏆', '🔔', '📢', '📷', '🔍', '💡', '🏷️', '🔖'
]));

const AllowedCategoriesSelect = ({ 
    allCategories, 
    selectedIds, 
    onToggle 
}: { 
    allCategories: any[], 
    selectedIds: string[], 
    onToggle: (id: string) => void 
}) => {
    return (
        <div className="space-y-2">
            <Label>Categorias Permitidas</Label>
            <div className="flex flex-wrap gap-2 p-2 border rounded-md bg-background min-h-[42px] items-center">
                {selectedIds.length === 0 ? (
                    <span className="text-xs text-muted-foreground italic">Todas as categorias permitidas</span>
                ) : (
                    selectedIds.map(id => {
                        const cat = allCategories.find(c => c.id === id);
                        return (
                            <Badge key={id} variant="secondary" className="h-6 text-xs pl-2 pr-1 gap-1 flex items-center">
                                {cat?.name || id}
                                <X 
                                    className="h-3 w-3 cursor-pointer hover:text-destructive ml-1" 
                                    onClick={() => onToggle(id)} 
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
                    <PopoverContent className="w-[280px] p-0" align="start">
                        <Command>
                            <CommandInput placeholder="Buscar categoria..." className="h-8" />
                            <CommandList>
                                <CommandEmpty>Nenhuma categoria encontrada.</CommandEmpty>
                                <CommandGroup>
                                    {allCategories.map(cat => {
                                        const isSelected = selectedIds.includes(cat.id);
                                        return (
                                            <CommandItem
                                                key={cat.id}
                                                value={cat.name}
                                                onSelect={() => onToggle(cat.id)}
                                            >
                                                <div className="flex items-center justify-between w-full">
                                                    <span>{cat.name}</span>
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
                Define quais categorias aparecerão no Novo Produto quando este material for selecionado.
            </p>
        </div>
    );
};



interface MaterialsManagerProps {
  companyId: string;
  enableDofFeatures?: boolean;
}

interface Material {
  id: string;
  name: string;
  description?: string;
  hub_company_id: string;
  created_at?: string;
  is_base_material?: boolean;
  requires_dof?: boolean;
  default_unit?: string;
  icon?: string;
}

export const MaterialsManager = ({ companyId: propCompanyId, enableDofFeatures = true }: MaterialsManagerProps) => {
  const { data: companyScope } = useCompanyScope();
  const companyId = propCompanyId || companyScope?.companyId || '';
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Dialog States
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  
  // Selection States
  const [editingMaterial, setEditingMaterial] = useState<Material | null>(null);
  const [materialToDelete, setMaterialToDelete] = useState<Material | null>(null);
  
  // Form Data
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    is_base_material: false,
    requires_dof: false,
    default_unit: "",
    icon: "",
    allowedCategoryIds: [] as string[]
  });
  
  const [searchTerm, setSearchTerm] = useState("");

  // -- Queries --
  const { data: materials = [], isLoading } = useQuery({
    queryKey: ['stock-materials', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      const { data, error } = await supabase
        .from(TABLES.STOCK_MATERIALS)
        .select('*')
        .eq('hub_company_id', companyId)
        .order('name');

      if (error) throw error;
      return data as Material[];
    },
    enabled: !!companyId
  });

  // -- Units Query --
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

  // -- Categories Query --
  const { data: allCategories = [] } = useQuery({
    queryKey: ['all-categories', companyId],
    queryFn: async () => {
        const { data, error } = await supabase
            .from(TABLES.CATEGORIES)
            .select('*')
            .eq('hub_company_id', companyId)
            .order('name');
        if (error) throw error;
        return data;
    },
    enabled: !!companyId
  });

  // -- Category Assignments (Mappings) --
  const { data: allMappings = [] } = useQuery({
    queryKey: ['category-material-mappings'],
    queryFn: async () => {
        const { data, error } = await supabase
            .from(TABLES.CATEGORY_ALLOWED_MATERIALS)
            .select('*');
        if (error) throw error;
        return data;
    }
  });

  // -- Realtime Subscription --
  useEffect(() => {
    if (!companyId) return;

    const channel = supabase
      .channel('materials-list-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'mod_stock',
          table: 'materials', // Usando nome físico direto ou via constante se mapeada corretamente para 'materials'
          filter: `hub_company_id=eq.${companyId}`
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['stock-materials', companyId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [companyId, queryClient]);

  // Filtered Data
  const filteredMaterials = materials.filter(m => 
    m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // -- Mutations --
  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      if (!companyId) throw new Error('Company ID missing');
      
      const { data: newMaterial, error } = await supabase
        .from(TABLES.STOCK_MATERIALS)
        .insert([{
          name: data.name,
          description: data.description,
          hub_company_id: companyId,
          is_base_material: data.is_base_material,
          requires_dof: data.requires_dof,
          default_unit: data.default_unit,
          icon: data.icon
        }])
        .select('id')
        .single();

      if (error) throw error;

      // Insert mappings if any
      if (data.allowedCategoryIds.length > 0 && newMaterial) {
        const mappings = data.allowedCategoryIds.map(catId => ({
            category_id: catId,
            material_id: newMaterial.id
        }));
        const { error: mapError } = await supabase
            .from(TABLES.CATEGORY_ALLOWED_MATERIALS)
            .insert(mappings);
        if (mapError) throw mapError;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-materials', companyId] });
      toast({ title: "Sucesso!", description: "Material criado com sucesso." });
      setIsCreateDialogOpen(false);
      setFormData({
            name: "",
            description: "",
            is_base_material: false,
            requires_dof: false,
            default_unit: "",
            icon: "",
            allowedCategoryIds: []
      });
    },
    onError: (err: any) => {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  });

  const updateMutation = useMutation({
    mutationFn: async (data: typeof formData & { id: string }) => {
      const { data: dataResp, error } = await supabase
        .from(TABLES.STOCK_MATERIALS)
        .update({
          name: data.name,
          description: data.description,
          is_base_material: data.is_base_material,
          requires_dof: data.requires_dof,
          default_unit: data.default_unit,
          icon: data.icon
        })
        .match({ id: data.id, hub_company_id: companyId })
        .select('id');

      if (error) throw error;
      if (!dataResp || dataResp.length === 0) throw new Error("Material não encontrado ou sem permissão.");

      // Sync Mappings
      // 1. Delete existing for this material
      const { error: delError } = await supabase
        .from(TABLES.CATEGORY_ALLOWED_MATERIALS)
        .delete()
        .eq('material_id', data.id);
      
      if (delError) throw delError;

      // 2. Insert new ones
      if (data.allowedCategoryIds.length > 0) {
        const mappings = data.allowedCategoryIds.map(catId => ({
            category_id: catId,
            material_id: data.id
        }));
        const { error: insError } = await supabase
            .from(TABLES.CATEGORY_ALLOWED_MATERIALS)
            .insert(mappings);
        if (insError) throw insError;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-materials', companyId] });
      queryClient.invalidateQueries({ queryKey: ['category-material-mappings'] });
      toast({ title: "Sucesso!", description: "Material atualizado." });
      setIsEditDialogOpen(false);
      setEditingMaterial(null);
    },
    onError: (err: any) => {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { data: dataResp, error } = await supabase
        .from(TABLES.STOCK_MATERIALS)
        .delete()
        .match({ id: id, hub_company_id: companyId })
        .select('id');

      if (error) throw error;
      if (!dataResp || dataResp.length === 0) throw new Error("Material não encontrado ou sem permissão.");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-materials', companyId] });
      toast({ title: "Sucesso!", description: "Material excluído." });
      setIsDeleteDialogOpen(false);
      setMaterialToDelete(null);
    },
    onError: (err: any) => {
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
    if (editingMaterial) {
      updateMutation.mutate({ ...formData, id: editingMaterial.id });
    }
  };

  const openEdit = (material: Material) => {
    setEditingMaterial(material);
    setFormData({
      name: material.name,
      description: material.description || "",
      is_base_material: material.is_base_material || false,
      requires_dof: material.requires_dof || false,
      default_unit: material.default_unit || "",
      icon: material.icon || "",
      allowedCategoryIds: allMappings
        .filter((am: any) => am.material_id === material.id)
        .map((am: any) => am.category_id)
    });
    setIsEditDialogOpen(true);
  };

  const openDelete = (material: Material) => {
    setMaterialToDelete(material);
    setIsDeleteDialogOpen(true);
  };

  // -- Table Config --
  const columns: ModuleTableColumn[] = [
    { id: 'icon', label: '', width: '40px', align: 'center' },
    { id: 'name', label: 'Nome do Material', minWidth: '200px' },
    { id: 'is_base_material', label: 'Tipo', width: '100px', align: 'center' },
    { id: 'default_unit', label: 'Unidade', width: '80px', align: 'center' },
    ...(enableDofFeatures ? [{ id: 'requires_dof', label: 'DOF', width: '80px', align: 'center' as const }] : []),
    { id: 'description', label: 'Descrição', minWidth: '300px' },
    { id: 'actions', label: '', width: '80px', align: 'center' }
  ];

  const renderCell = (colId: string, item: Material) => {
    switch(colId) {
      case 'icon':
        return <div className="text-xl">{item.icon || <Layers className="h-4 w-4 text-muted-foreground" />}</div>;
      case 'name':
        return (
          <div className="flex items-center gap-2 font-medium">
            {item.name}
          </div>
        );
      case 'is_base_material':
        return item.is_base_material ? (
          <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
            Material Base
          </Badge>
        ) : (
             <span className="text-muted-foreground text-xs">-</span>
        );
       case 'requires_dof':
        return item.requires_dof ? (
          <Badge variant="outline" className="text-amber-600 border-amber-500/30 bg-amber-500/10">
            Sim
          </Badge>
        ) : (
          <span className="text-muted-foreground text-xs">-</span>
        );
      case 'default_unit':
        return item.default_unit ? (
            <Badge variant="outline" className="font-mono">
                {item.default_unit}
            </Badge>
        ) : <span className="text-muted-foreground text-xs text-center">-</span>;
      case 'description':
        return <span className="text-muted-foreground truncate block">{item.description || '-'}</span>;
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
      <ModuleDataToolbar
        title="Gestão de Materiais"
        icon={Layers}
        search={
          <Input 
            placeholder="Buscar materiais..." 
            className="pl-8 h-8 text-xs w-64"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        }
        actions={
          <Button onClick={() => {
              setFormData({
                  name: "",
                  description: "",
                  is_base_material: false,
                  requires_dof: false,
                  default_unit: "",
                  icon: "",
                  allowedCategoryIds: []
              });
              setIsCreateDialogOpen(true);
          }} className="h-9 gap-2">
              <Plus className="h-4 w-4" /> Novo Material
          </Button>
        }
      />

      {/* Content */}
      <div className="flex-1 overflow-hidden p-4">
        <ModuleTableProvider>
             <ModuleDataTable 
                columns={columns}
                data={filteredMaterials}
                renderCell={(colId, item) => renderCell(colId, item as Material)}
                isLoading={isLoading}
                onRowClick={(item) => openEdit(item as Material)}
             />
        </ModuleTableProvider>
      </div>

      {/* -- Dialogs -- */}
      
      {/* Create Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="max-w-md">
            <DialogHeader>
                <DialogTitle>Novo Material</DialogTitle>
                <DialogDescription>Cadastre um novo tipo de material para uso nos produtos.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmitCreate} className="space-y-4">
                {/* 1. Base Material Checkbox (Top) */}
                <div className="flex items-center space-x-2 border-b pb-4">
                    <input 
                        type="checkbox" 
                        id="create_is_base"
                        className="h-4 w-4 rounded border-gray-300 accent-primary"
                        checked={formData.is_base_material}
                        onChange={(e) => setFormData(prev => ({ ...prev, is_base_material: e.target.checked }))}
                    />
                    <Label htmlFor="create_is_base" className="cursor-pointer font-medium">É Material Base?</Label>
                </div>

                {/* 2. Icon | Name | Unit (Row) */}
                <div className="flex gap-2 items-end">
                    <div className="space-y-2 w-[70px]">
                        <Label>Ícone</Label>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button variant="outline" className="w-full justify-center text-lg h-10 px-0">
                                    {formData.icon || <span className="text-muted-foreground text-xs">...</span>}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[340px] p-3" align="start">
                                <div className="grid grid-cols-7 gap-1 max-h-[300px] overflow-y-auto p-1 modern-scrollbar" onWheel={(e) => e.stopPropagation()}>
                                    <Button
                                        variant="outline"
                                        className={cn(
                                            "h-10 w-10 p-0 text-lg hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30 transition-all",
                                            !formData.icon && "bg-destructive/10 text-destructive border-destructive/50 ring-2 ring-destructive/20"
                                        )}
                                        onClick={() => setFormData(prev => ({ ...prev, icon: undefined }))}
                                        title="Sem Ícone"
                                        type="button"
                                    >
                                        🚫
                                    </Button>
                                    {MATERIAL_ICONS.map(icon => (
                                        <Button 
                                            key={icon} 
                                            variant="ghost" 
                                            className={cn(
                                                "h-10 w-10 p-0 text-xl transition-all duration-200",
                                                formData.icon === icon 
                                                    ? "bg-primary/20 text-primary ring-2 ring-primary scale-110 hover:bg-primary/30" 
                                                    : "hover:bg-muted/80 hover:scale-110"
                                            )}
                                            onClick={() => setFormData(prev => ({ ...prev, icon: prev.icon === icon ? undefined : icon }))}
                                            type="button"
                                        >
                                            {icon}
                                        </Button>
                                    ))}
                                </div>
                            </PopoverContent>
                        </Popover>
                    </div>

                    <div className="space-y-2 flex-1">
                        <Label>Nome</Label>
                        <Input 
                            value={formData.name}
                            onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value.toUpperCase() }))}
                            placeholder="Ex: MDF, COMPENSADO"
                            className="h-10"
                            autoFocus
                            required
                        />
                    </div>

                    <div className="space-y-2 w-[140px]">
                        <Label>Unidade</Label>
                        <Select
                            value={formData.default_unit || ''}
                            onValueChange={(val) => setFormData(prev => ({ ...prev, default_unit: val }))}
                        >
                            <SelectTrigger className="h-10">
                                <SelectValue placeholder="Un" />
                            </SelectTrigger>
                            <SelectContent>
                                {units.map((u: any) => (
                                    <SelectItem key={u.code} value={u.code}>
                                        {u.code} - {u.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <div className="space-y-2">
                    <Label>Descrição (Opcional)</Label>
                    <Input 
                        value={formData.description}
                        onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                        placeholder="Detalhes sobre o material..."
                    />
                </div>

                {/* Taxonomy: Allowed Categories */}
                <AllowedCategoriesSelect 
                    allCategories={allCategories}
                    selectedIds={formData.allowedCategoryIds}
                    onToggle={(id) => setFormData(prev => ({
                        ...prev,
                        allowedCategoryIds: prev.allowedCategoryIds.includes(id)
                            ? prev.allowedCategoryIds.filter(cid => cid !== id)
                            : [...prev.allowedCategoryIds, id]
                    }))}
                />

                {/* 4. DOF Checkbox (Conditional) */}
                {enableDofFeatures && formData.is_base_material && (
                    <div className="flex items-center space-x-2 bg-amber-500/10 p-3 rounded-md border border-amber-500/20">
                        <input 
                            type="checkbox" 
                            id="create_dof"
                            className="h-4 w-4 rounded border-amber-500 accent-amber-600"
                            checked={formData.requires_dof}
                            onChange={(e) => setFormData(prev => ({ ...prev, requires_dof: e.target.checked }))}
                        />
                        <Label htmlFor="create_dof" className="cursor-pointer text-amber-700 dark:text-amber-400 font-medium">Requer controle de DOF?</Label>
                    </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                    <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>Cancelar</Button>
                    <Button type="submit" disabled={createMutation.isPending}>
                        {createMutation.isPending ? "Criando..." : "Criar Material"}
                    </Button>
                </div>
            </form>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-md">
            <DialogHeader>
                <DialogTitle>Editar Material</DialogTitle>
                <DialogDescription>Atualize as informações do material selecionado.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmitEdit} className="space-y-4">
                 {/* 1. Base Material Checkbox (Top) */}
                <div className="flex items-center space-x-2 border-b pb-4">
                    <input 
                        type="checkbox" 
                        id="edit_is_base"
                        className="h-4 w-4 rounded border-gray-300 accent-primary"
                        checked={formData.is_base_material}
                        onChange={(e) => setFormData(prev => ({ ...prev, is_base_material: e.target.checked }))}
                    />
                    <Label htmlFor="edit_is_base" className="cursor-pointer font-medium">É Material Base?</Label>
                </div>

                 {/* 2. Icon | Name | Unit (Row) */}
                 <div className="flex gap-2 items-end">
                    <div className="space-y-2 w-[70px]">
                        <Label>Ícone</Label>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button variant="outline" className="w-full justify-center text-lg h-10 px-0">
                                    {formData.icon || <span className="text-muted-foreground text-xs">...</span>}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[340px] p-3" align="start">
                                <div className="grid grid-cols-7 gap-1 max-h-[300px] overflow-y-auto p-1 modern-scrollbar" onWheel={(e) => e.stopPropagation()}>
                                    <Button
                                        variant="outline"
                                        className={cn(
                                            "h-10 w-10 p-0 text-lg hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30 transition-all",
                                            !formData.icon && "bg-destructive/10 text-destructive border-destructive/50 ring-2 ring-destructive/20"
                                        )}
                                        onClick={() => setFormData(prev => ({ ...prev, icon: undefined }))}
                                        title="Sem Ícone"
                                        type="button"
                                    >
                                        🚫
                                    </Button>
                                    {MATERIAL_ICONS.map(icon => (
                                        <Button 
                                            key={icon} 
                                            variant="ghost" 
                                            className={cn(
                                                "h-10 w-10 p-0 text-xl transition-all duration-200",
                                                formData.icon === icon 
                                                    ? "bg-primary/20 text-primary ring-2 ring-primary scale-110 hover:bg-primary/30" 
                                                    : "hover:bg-muted/80 hover:scale-110"
                                            )}
                                            onClick={() => setFormData(prev => ({ ...prev, icon: prev.icon === icon ? undefined : icon }))}
                                            type="button"
                                        >
                                            {icon}
                                        </Button>
                                    ))}
                                </div>
                            </PopoverContent>
                        </Popover>
                    </div>

                    <div className="space-y-2 flex-1">
                        <Label>Nome</Label>
                        <Input 
                            value={formData.name}
                            onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value.toUpperCase() }))}
                            required
                            className="h-10"
                        />
                    </div>

                    <div className="space-y-2 w-[140px]">
                        <Label>Unidade</Label>
                        <Select
                            value={formData.default_unit || ''}
                            onValueChange={(val) => setFormData(prev => ({ ...prev, default_unit: val }))}
                        >
                            <SelectTrigger className="h-10">
                                <SelectValue placeholder="Un" />
                            </SelectTrigger>
                            <SelectContent>
                                {units.map((u: any) => (
                                    <SelectItem key={u.code} value={u.code}>
                                        {u.code} - {u.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                 </div>

                 <div className="space-y-2">
                    <Label>Descrição</Label>
                    <Input 
                        value={formData.description}
                        onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                        placeholder="Detalhes sobre o material..."
                    />
                </div>

                {/* Taxonomy: Allowed Categories */}
                <AllowedCategoriesSelect 
                    allCategories={allCategories}
                    selectedIds={formData.allowedCategoryIds}
                    onToggle={(id) => setFormData(prev => ({
                        ...prev,
                        allowedCategoryIds: prev.allowedCategoryIds.includes(id)
                            ? prev.allowedCategoryIds.filter(cid => cid !== id)
                            : [...prev.allowedCategoryIds, id]
                    }))}
                />

                {/* 4. DOF Checkbox (Conditional) */}
                {enableDofFeatures && formData.is_base_material && (
                    <div className="flex items-center space-x-2 bg-amber-500/10 p-3 rounded-md border border-amber-500/20">
                        <input 
                            type="checkbox" 
                            id="edit_dof"
                            className="h-4 w-4 rounded border-amber-500 accent-amber-600"
                            checked={formData.requires_dof}
                            onChange={(e) => setFormData(prev => ({ ...prev, requires_dof: e.target.checked }))}
                        />
                        <Label htmlFor="edit_dof" className="cursor-pointer text-amber-700 dark:text-amber-400 font-medium">Requer controle de DOF?</Label>
                    </div>
                )}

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
                <AlertDialogTitle>Excluir Material?</AlertDialogTitle>
                <AlertDialogDescription>
                    Você tem certeza que deseja excluir <strong>{materialToDelete?.name}</strong>?
                    <br/><br/>
                    <span className="flex items-center gap-2 text-amber-600 bg-amber-50 p-2 rounded border border-amber-200">
                        <AlertTriangle className="h-4 w-4" />
                        Atenção: Produtos que usam este material podem ficar sem a referência.
                    </span>
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction 
                    onClick={() => materialToDelete && deleteMutation.mutate(materialToDelete.id)}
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
