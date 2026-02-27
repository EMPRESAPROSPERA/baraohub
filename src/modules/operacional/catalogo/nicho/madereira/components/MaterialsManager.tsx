import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/core/ui/hooks/useToast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/core/ui/library/popover";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Layers } from "lucide-react";
import { Badge } from "@/core/ui/library/badge";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { CRUDManager } from "@/core/ui/components/crud";
import { cn } from "@/core/ui/utils";

// Material emoji icons for the icon picker
const MATERIAL_ICONS = ['🌲','🌳','🌴','🌵','🌾','🌿','🍃','🍁','🪵','🪨','🍄','💐','🎋','🎍','🧱','🏠','🚪','🪟','🛖','🔨','🪚','🔧','🔩','⚙️','📏','📐','🪑','🛋️','🛏️','🪞','📦','🎁','🧶','💼','📁','🗂️','📌','📎','✂️','📊','📈','🔴','🟠','🟡','🟢','🔵','🟣','⚫','⚪','🟤','🔶','🔷','🔸','🔹','🔺','🔻','💠','🔘','✨','⭐','🌟','🔥','💧','⚡','❄️','💎','🏆','🔔','📷','🔍','💡','🏷️','🔖'];
const INITIAL_FORM = { name: "", description: "", is_base_material: false, requires_dof: false, default_unit: "", icon: "" };

export interface Material {
  id: string; name: string; description?: string; hub_company_id: string;
  created_at?: string; is_base_material?: boolean; requires_dof?: boolean; default_unit?: string; icon?: string;
}
type MaterialFormData = typeof INITIAL_FORM;
interface MaterialsManagerProps { companyId: string; enableDofFeatures?: boolean; }

// ── Sub-components ────────────────────────────────────────────────────────────

function IconPicker({ value, onChange }: { value?: string; onChange: (v: string | undefined) => void }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className="w-full justify-center text-lg h-10 px-0">
          {value || <span className="text-muted-foreground text-xs">...</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[340px] p-3" align="start">
        <div className="grid grid-cols-7 gap-1 max-h-[300px] overflow-y-auto p-1" onWheel={(e) => e.stopPropagation()}>
          <Button variant="outline" className={cn("h-10 w-10 p-0 text-lg", !value && "ring-2 ring-destructive/20")}
            onClick={() => onChange(undefined)} type="button" title="Sem Ícone">🚫</Button>
          {MATERIAL_ICONS.map(icon => (
            <Button key={icon} variant="ghost"
              className={cn("h-10 w-10 p-0 text-xl", value === icon && "bg-primary/20 ring-2 ring-primary scale-110")}
              onClick={() => onChange(value === icon ? undefined : icon)} type="button">{icon}</Button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function CategoriesReadOnlyView({ allCategories, materialId, allMappings }: { allCategories: unknown[]; materialId: string; allMappings: unknown[] }) {
  if (!materialId) return (
    <div className="space-y-1"><Label>Categorias vinculadas</Label>
      <p className="text-xs text-muted-foreground italic p-2 border rounded-md bg-muted/30">Salve o material primeiro para ver as categorias vinculadas.</p>
    </div>
  );
  const linkedIds = allMappings.filter((m: unknown) => m.material_id === materialId).map((m: unknown) => m.category_id);
  return (
    <div className="space-y-1"><Label>Categorias vinculadas</Label>
      <div className="flex flex-wrap gap-2 p-2 border rounded-md bg-muted/30 min-h-[42px] items-center">
        {linkedIds.length === 0 ? <span className="text-xs text-muted-foreground italic">Nenhuma — configure no Gerenciador de Categorias.</span>
          : linkedIds.map(id => <Badge key={id} variant="secondary" className="h-6 text-xs">{allCategories.find(c => c.id === id)?.name || id}</Badge>)}
      </div>
    </div>
  );
}

function MaterialForm({ data, onChange, units, allCategories, allMappings, materialId, enableDofFeatures }: {
  data: MaterialFormData; onChange: (d: MaterialFormData) => void;
  units: unknown[]; allCategories: unknown[]; allMappings: unknown[]; materialId?: string; enableDofFeatures?: boolean;
}) {
  const set = (patch: Partial<MaterialFormData>) => onChange({ ...data, ...patch });
  return (
    <div className="space-y-4">
      <div className="flex items-center space-x-2 border-b pb-3">
        <input type="checkbox" id="is_base" className="h-4 w-4 rounded accent-primary"
          checked={data.is_base_material} onChange={e => set({ is_base_material: e.target.checked })} />
        <Label htmlFor="is_base" className="cursor-pointer font-medium">É Material Base?</Label>
      </div>
      <div className="flex gap-2 items-end">
        <div className="space-y-1 w-[70px]"><Label>Ícone</Label><IconPicker value={data.icon} onChange={v => set({ icon: v || "" })} /></div>
        <div className="space-y-1 flex-1"><Label>Nome</Label>
          <Input value={data.name} onChange={e => set({ name: e.target.value.toUpperCase() })} placeholder="Ex: MDF, COMPENSADO" className="h-10" autoFocus required />
        </div>
        <div className="space-y-1 w-[140px]"><Label>Unidade</Label>
          <Select value={data.default_unit || ''} onValueChange={v => set({ default_unit: v })}>
            <SelectTrigger className="h-10"><SelectValue placeholder="Un" /></SelectTrigger>
            <SelectContent>{units.map((u: unknown) => <SelectItem key={u.code} value={u.code}>{u.code} - {u.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-1"><Label>Descrição (Opcional)</Label>
        <Input value={data.description} onChange={e => set({ description: e.target.value })} placeholder="Detalhes sobre o material..." />
      </div>
      <CategoriesReadOnlyView materialId={materialId || ""} allCategories={allCategories} allMappings={allMappings} />
      {enableDofFeatures && data.is_base_material && (
        <div className="flex items-center space-x-2 bg-amber-500/10 p-3 rounded-md border border-amber-500/20">
          <input type="checkbox" id="requires_dof" className="h-4 w-4 rounded border-amber-500 accent-amber-600"
            checked={data.requires_dof} onChange={e => set({ requires_dof: e.target.checked })} />
          <Label htmlFor="requires_dof" className="cursor-pointer text-amber-700 dark:text-amber-400 font-medium">Requer controle de DOF?</Label>
        </div>
      )}
    </div>
  );
}

// MATERIALS_COLUMNS — actions column is injected automatically by CRUDManager
const buildColumns = (enableDofFeatures: boolean) => [
  { id: 'icon', label: '', width: '40px', align: 'center' as const },
  { id: 'name', label: 'Nome do Material', minWidth: '200px' },
  { id: 'is_base_material', label: 'Tipo', width: '100px', align: 'center' as const },
  { id: 'default_unit', label: 'Unidade', width: '80px', align: 'center' as const },
  ...(enableDofFeatures ? [{ id: 'requires_dof', label: 'DOF', width: '80px', align: 'center' as const }] : []),
  { id: 'description', label: 'Descrição', minWidth: '300px' },
];

const renderMaterialCell = (colId: string, item: Material) => {
  switch (colId) {
    case 'icon': return <div className="text-xl">{item.icon || <Layers className="h-4 w-4 text-muted-foreground" />}</div>;
    case 'name': return <span className="font-medium">{item.name}</span>;
    case 'is_base_material': return item.is_base_material
      ? <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">Material Base</Badge>
      : <span className="text-muted-foreground text-xs">-</span>;
    case 'requires_dof': return item.requires_dof
      ? <Badge variant="outline" className="text-amber-600 border-amber-500/30 bg-amber-500/10">Sim</Badge>
      : <span className="text-muted-foreground text-xs">-</span>;
    case 'default_unit': return item.default_unit ? <Badge variant="outline" className="font-mono">{item.default_unit}</Badge> : <span className="text-muted-foreground text-xs">-</span>;
    case 'description': return <span className="text-muted-foreground truncate block">{item.description || '-'}</span>;
    default: return null;
  }
};

// ── Main Component ────────────────────────────────────────────────────────────

export const MaterialsManager = ({ companyId: propCompanyId, enableDofFeatures = true }: MaterialsManagerProps) => {
  const { data: companyScope } = useCompanyScope();
  const companyId = propCompanyId || companyScope?.companyId || '';
  const { toast } = useToast();
  const queryClient = useQueryClient();
  // Form state — CRUDManager does not manage form state, the parent does
  const [createForm, setCreateForm] = useState<MaterialFormData>(INITIAL_FORM);
  const [editForm, setEditForm] = useState<MaterialFormData>(INITIAL_FORM);

  const { data: materials = [], isLoading } = useQuery({
    queryKey: ['stock-materials', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      const { data, error } = await supabase.from(TABLES.STOCK_MATERIALS).select('*').eq('hub_company_id', companyId).order('name');
      if (error) throw error;
      return data as Material[];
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

  const { data: allCategories = [] } = useQuery({
    queryKey: ['all-categories', companyId],
    queryFn: async () => {
      const { data, error } = await supabase.from(TABLES.CATEGORIES).select('*').eq('hub_company_id', companyId).order('name');
      if (error) throw error; return data;
    }, enabled: !!companyId
  });

  const { data: allMappings = [] } = useQuery({
    queryKey: ['category-material-mappings'],
    queryFn: async () => {
      const { data, error } = await supabase.from(TABLES.CATEGORY_ALLOWED_MATERIALS).select('*');
      if (error) throw error; return data;
    }
  });

  // Realtime subscription for live updates
  useEffect(() => {
    if (!companyId) return;
    const channel = supabase.channel('materials-list-changes')
      .on('postgres_changes', { event: '*', schema: 'mod_stock', table: 'materials', filter: `hub_company_id=eq.${companyId}` },
        () => queryClient.invalidateQueries({ queryKey: ['stock-materials', companyId] }))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [companyId, queryClient]);

  const createMutation = useMutation({
    mutationFn: async (data: MaterialFormData) => {
      if (!companyId) throw new Error('Company ID missing');
      const { error } = await supabase.from(TABLES.STOCK_MATERIALS).insert([{ ...data, hub_company_id: companyId }]).select('id').single();
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['stock-materials', companyId] }); toast({ title: "Sucesso!", description: "Material criado." }); setCreateForm(INITIAL_FORM); },
    onError: (err: unknown) => toast({ title: "Erro", description: err.message, variant: "destructive" })
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...fields }: MaterialFormData & { id: string }) => {
      const { data: resp, error } = await supabase.from(TABLES.STOCK_MATERIALS).update(fields).match({ id, hub_company_id: companyId }).select('id');
      if (error) throw error;
      if (!resp?.length) throw new Error("Material não encontrado ou sem permissão.");
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['stock-materials', companyId] }); queryClient.invalidateQueries({ queryKey: ['category-material-mappings'] }); toast({ title: "Sucesso!", description: "Material atualizado." }); },
    onError: (err: unknown) => toast({ title: "Erro", description: err.message, variant: "destructive" })
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { data: resp, error } = await supabase.from(TABLES.STOCK_MATERIALS).delete().match({ id, hub_company_id: companyId }).select('id');
      if (error) throw error;
      if (!resp?.length) throw new Error("Material não encontrado ou sem permissão.");
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['stock-materials', companyId] }); toast({ title: "Sucesso!", description: "Material excluído." }); },
    onError: (err: unknown) => toast({ title: "Erro", description: err.message, variant: "destructive" })
  });

  const sharedFormProps = { units, allCategories, allMappings, enableDofFeatures };

  return (
    <div className="flex flex-col h-full p-4 gap-4 bg-background">
      <CRUDManager
        items={materials} isLoading={isLoading}
        columns={buildColumns(enableDofFeatures)}
        renderCell={(colId, item) => renderMaterialCell(colId, item)}
        title="Gestão de Materiais"
        description="Materiais base utilizados nos produtos do catálogo"
        searchConfig={{ key: 'name', placeholder: 'Buscar materiais...' }}
        createModal={{
          title: 'Novo Material', size: 'sm',
          content: <MaterialForm data={createForm} onChange={setCreateForm} {...sharedFormProps} />,
          onSubmit: () => createMutation.mutate(createForm),
          isLoading: createMutation.isPending, submitLabel: 'Criar Material',
        }}
        editModal={{
          getTitle: (m) => `Editar: ${m.name}`, size: 'sm',
          getContent: (m) => <MaterialForm data={editForm} onChange={setEditForm} materialId={m.id} {...sharedFormProps} />,
          onSubmit: (m) => updateMutation.mutate({ ...editForm, id: m.id }),
          isLoading: updateMutation.isPending, submitLabel: 'Salvar Alterações',
        }}
        deleteConfig={{
          entityType: 'material', getName: (m) => m.name,
          onDelete: (m) => deleteMutation.mutate(m.id),
          isLoading: deleteMutation.isPending,
          warningMessage: 'Atenção: Produtos que usam este material podem ficar sem a referência.',
        }}
      />
    </div>
  );
};
