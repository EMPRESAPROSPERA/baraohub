import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Search, Loader2, Info } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useToast } from "@/core/ui/hooks/useToast";

import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription 
} from "@/core/ui/library/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/ui/library/select";
import { Label } from "@/core/ui/library/label";
import { Checkbox } from "@/core/ui/library/checkbox";
import { Badge } from "@/core/ui/library/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/core/ui/library/table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/core/ui/library/card";
import { DimensionSchemaDesigner } from "./DimensionSchemaDesigner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";

// Types
type Standard = {
  id: string;
  schema_type: string;
  label: string;
  value_main: number;
  value_secondary?: number | null;
  is_active: boolean;
};

export function DimensionStandardsManager() {
  const { data: companyData } = useCompanyScope();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingStandard, setEditingStandard] = useState<Standard | null>(null);
  const [search, setSearch] = useState("");
  const [isUnitDialogOpen, setIsUnitDialogOpen] = useState(false);
  const [unitFormData, setUnitFormData] = useState({ code: "", label: "", sort_order: 0, id: "", dimension_schema_id: "" });
  const [editingUnit, setEditingUnit] = useState<any>(null);

  // Form State
  const [formData, setFormData] = useState({
    label: "",
    value_main: "",
    value_secondary: "",
    is_active: true
  });

  const resetForm = () => {
    setFormData({ label: "", value_main: "", value_secondary: "", is_active: true });
    setEditingStandard(null);
  };

  const handleEdit = (standard: Standard) => {
    setEditingStandard(standard);
    setFormData({
      label: standard.label,
      value_main: standard.value_main.toString(),
      value_secondary: standard.value_secondary?.toString() || "",
      is_active: standard.is_active
    });
    // Ensure we are viewing the correct schema tab when editing
    setSelectedSchema(standard.schema_type);
    setIsDialogOpen(true);
  };

  const handleEditUnit = (unit: any) => {
    setEditingUnit(unit);
    setUnitFormData({ 
        code: unit.code, 
        label: unit.label, 
        sort_order: unit.sort_order || 0,
        id: unit.id,
        dimension_schema_id: unit.dimension_schema_id || ""
    });
    setIsUnitDialogOpen(true);
  };

  const handleCreateUnit = () => {
      setEditingUnit(null);
      setUnitFormData({ code: "", label: "", sort_order: 0, id: "", dimension_schema_id: "" });
      setIsUnitDialogOpen(true);
  };

  // Fetch Standards
  const { data: standards = [], isLoading } = useQuery({
    queryKey: ['dimension-standards', companyData.companyId],
    queryFn: async () => {
        if (!companyData.companyId) return [];
        const { data, error } = await supabase
            .from('catalog_dimension_standards')
            .select('*')
            .eq('hub_company_id', companyData.companyId)
            .order('label');
            
        if (error) throw error;
        return data as Standard[];
    },
    enabled: !!companyData.companyId,
  });

  // Fetch Units (Global)
  const { data: units = [] } = useQuery({
    queryKey: ['core-units'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(TABLES.CORE_UNITS)
        .select(`
            *,
            dimension_schema:dimension_schema_id (
                id,
                name
            )
        `)
        .order('sort_order', { ascending: true })
        .order('label', { ascending: true });

      if (error) throw error;
      return data;
    }
  });

  // Fetch Schemas for Selection
  const { data: availableSchemas = [] } = useQuery({
    queryKey: ['dimension-schemas-all', companyData.companyId],
    queryFn: async () => {
      if (!companyData.companyId) return [];
      const { data } = await supabase
        .from('catalog_dimension_schemas')
        .select('*')
        .eq('hub_company_id', companyData.companyId)
        .eq('is_active', true);
      return data || [];
    },
    enabled: !!companyData.companyId
  });

  // Mutations
  const createUnitMutation = useMutation({
      mutationFn: async (data: typeof unitFormData) => {
           const payload = {
                code: data.code,
                label: data.label,
                sort_order: data.sort_order,
                dimension_schema_id: data.dimension_schema_id || null
           };

           if (editingUnit) {
               // Enable code updates. Assuming database handles FK cascades or no dependencies exist yet for this specific unit.
               const { error } = await supabase
                .from(TABLES.CORE_UNITS)
                .update(payload)
                .eq('code', editingUnit.code); // Use original code to identify the record
               if (error) throw error;
          } else {
              const { error } = await supabase
                .from(TABLES.CORE_UNITS)
                .insert([payload]);
              if (error) throw error;
          }
      },
      onSuccess: () => {
          toast({ title: "Sucesso", description: editingUnit ? "Unidade atualizada." : "Unidade criada." });
          setIsUnitDialogOpen(false);
          setUnitFormData({ code: "", label: "", sort_order: 0, id: "", dimension_schema_id: "" });
          setEditingUnit(null);
          queryClient.invalidateQueries({ queryKey: ['core-units'] });
      },
      onError: (error) => {
          toast({ variant: "destructive", title: "Erro", description: "Erro ao salvar unidade: " + error.message });
      }
  });

  const deleteUnitMutation = useMutation({
      mutationFn: async (code: string) => {
          const { error } = await supabase
            .from(TABLES.CORE_UNITS)
            .delete()
            .eq('code', code);
          if (error) throw error;
      },
      onSuccess: () => {
          toast({ title: "Sucesso", description: "Unidade removida." });
          queryClient.invalidateQueries({ queryKey: ['core-units'] });
      },
      onError: (error) => {
        toast({ variant: "destructive", title: "Erro", description: "Erro ao remover (pode estar em uso): " + error.message });
      }
  });

  const saveMutation = useMutation({
    mutationFn: async (values: any) => {
        const payload = {
            ...values,
            hub_company_id: companyData.companyId,
            schema_type: selectedSchema
        };

        if (editingStandard) {
            const { error } = await supabase
                .from('catalog_dimension_standards')
                .update(payload)
                .eq('id', editingStandard.id);
            if (error) throw error;
        } else {
            const { error } = await supabase
                .from('catalog_dimension_standards')
                .insert(payload);
            if (error) throw error;
        }
    },
    onSuccess: () => {
        toast({ title: "Sucesso", description: "Padrão salvo com sucesso." });
        queryClient.invalidateQueries({ queryKey: ['dimension-standards'] });
        setIsDialogOpen(false);
        resetForm();
    },
    onError: (error) => {
        toast({ title: "Erro", description: "Falha ao salvar padrão.", variant: "destructive" });
        console.error(error);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
        const { error } = await supabase
            .from('catalog_dimension_standards')
            .delete()
            .eq('id', id);
        if (error) throw error;
    },
    onSuccess: () => {
        toast({ title: "Sucesso", description: "Padrão removido." });
        queryClient.invalidateQueries({ queryKey: ['dimension-standards'] });
    }
  });

  const { data: dynamicSchemas = [] } = useQuery({
    queryKey: ['dimension-schemas', companyData.companyId],
    queryFn: async () => {
      if (!companyData.companyId) return [];
      const { data } = await supabase
        .from('catalog_dimension_schemas')
        .select('*')
        .eq('hub_company_id', companyData.companyId)
        .eq('is_active', true);
      return data || [];
    },
    enabled: !!companyData.companyId
  });

  const [selectedSchema, setSelectedSchema] = useState<string>("");

  // Update initial selected schema when data arrives
  useMemo(() => {
    if (!selectedSchema && dynamicSchemas.length > 0) {
      setSelectedSchema(dynamicSchemas[0].id);
    }
  }, [dynamicSchemas]);

  const currentSchema = dynamicSchemas.find(s => s.id === selectedSchema);

  const filteredData = useMemo(() => {
    return standards.filter(item => {
        const matchesSearch = item.label.toLowerCase().includes(search.toLowerCase());
        const matchesSchema = item.schema_type === selectedSchema;
        return matchesSearch && matchesSchema;
    });
  }, [standards, search, selectedSchema]);

  // ... (rest of the component logic)

  return (
    <div className="space-y-6 p-6 max-w-5xl mx-auto">
        <Tabs defaultValue="unidades" className="w-full">
            <div className="flex justify-between items-center mb-6">
                <TabsList className="bg-muted/50 p-1">
                    <TabsTrigger value="unidades" className="data-[state=active]:bg-background">Unidades de Medida</TabsTrigger>
                    <TabsTrigger value="bitolas" className="data-[state=active]:bg-background">Bitolas & Padrões</TabsTrigger>
                    <TabsTrigger value="regras" className="data-[state=active]:bg-background">Regras de Exibição (CxAxL)</TabsTrigger>
                </TabsList>
            </div>

            <TabsContent value="unidades" className="mt-0 space-y-6 animation-fade-in">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div className="space-y-1">
                            <CardTitle>Unidades de Medida</CardTitle>
                            <CardDescription>
                                Unidades globais disponíveis para cadastro de materiais e produtos.
                            </CardDescription>
                        </div>
                        <Button onClick={handleCreateUnit}>
                            <Plus className="mr-2 h-4 w-4" /> Nova Unidade
                        </Button>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[80px]">Ordem</TableHead>
                                    <TableHead className="w-[100px]">Sigla</TableHead>
                                    <TableHead>Descrição</TableHead>
                                    <TableHead>Regra de Input (Schema)</TableHead>
                                    <TableHead className="text-right">Ações</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {units.map((unit: any) => (
                                    <TableRow key={unit.code}>
                                        <TableCell>
                                            <span className="text-muted-foreground font-mono text-xs">{unit.sort_order}</span>
                                        </TableCell>
                                        <TableCell className="font-medium">
                                            <Badge variant="secondary" className="font-mono">{unit.code}</Badge>
                                        </TableCell>
                                        <TableCell>{unit.label}</TableCell>
                                        <TableCell>
                                            {unit.dimension_schema ? (
                                                <Badge variant="outline" className="bg-indigo-500/10 text-indigo-600 border-indigo-200">
                                                    {unit.dimension_schema.name}
                                                </Badge>
                                            ) : (
                                                <span className="text-xs text-muted-foreground/50 italic">Padrão (Sem campos extras)</span>
                                            )}
                                        </TableCell>
                                         <TableCell className="text-right">
                                            <div className="flex justify-end gap-1">
                                                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleEditUnit(unit)}>
                                                    <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                                                </Button>
                                                <Button 
                                                    variant="ghost" 
                                                    size="icon" 
                                                    className="h-7 w-7 hover:bg-destructive/10 hover:text-destructive"
                                                    onClick={() => {
                                                        if(confirm('Tem certeza que deseja excluir esta unidade?')) deleteUnitMutation.mutate(unit.code);
                                                    }}
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {units.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                                            Nenhuma unidade cadastrada.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </TabsContent>

            <TabsContent value="regras" className="mt-0 animation-fade-in">
                <DimensionSchemaDesigner />
            </TabsContent>

            <TabsContent value="bitolas" className="mt-0 space-y-6 animation-fade-in">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                        <h2 className="text-2xl font-bold tracking-tight">Bitolas & Medidas Fixas</h2>
                        <p className="text-muted-foreground">Cadastre valores padrão para facilitar a seleção no cadastro.</p>
                    </div>
                    
                    <div className="flex items-center gap-2">
                         <Select value={selectedSchema} onValueChange={setSelectedSchema}>
                            <SelectTrigger className="w-[200px] h-9">
                                <SelectValue placeholder="Selecione o Tipo" />
                            </SelectTrigger>
                            <SelectContent>
                                {dynamicSchemas.map(opt => (
                                    <SelectItem key={opt.id} value={opt.id}>{opt.name}</SelectItem>
                                ))}
                            </SelectContent>
                         </Select>

                         <Button size="sm" onClick={() => { resetForm(); setIsDialogOpen(true); }} className="h-9">
                            <Plus className="mr-2 h-4 w-4" /> Novo Padrão
                         </Button>
                    </div>
                </div>

                <Card className="border-border/40">
                    <CardHeader className="pb-3 border-b bg-muted/5">
                        <div className="flex justify-between items-center">
                            <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                                {currentSchema?.name || 'Selecione uma regra'}
                            </CardTitle>
                            <div className="relative w-64">
                                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                                <Input 
                                    placeholder="Buscar bitola..." 
                                    className="pl-8 h-8 text-xs bg-background"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        {isLoading ? (
                            <div className="flex justify-center p-12"><Loader2 className="animate-spin text-primary" /></div>
                        ) : filteredData.length === 0 ? (
                            <div className="text-center py-16 text-muted-foreground bg-muted/5">
                                <Info className="h-10 w-10 mx-auto opacity-20 mb-3" />
                                <p>Nenhum padrão cadastrado para este tipo.</p>
                            </div>
                        ) : (
                            <Table>
                                <TableHeader className="bg-muted/30">
                                    <TableRow>
                                        <TableHead className="text-[10px] font-bold uppercase">Rótulo (Display)</TableHead>
                                        <TableHead className="text-[10px] font-bold uppercase">Valor Principal (mm)</TableHead>
                                        {selectedSchema === 'pipes' && <TableHead className="text-[10px] font-bold uppercase">Unidade Nominal</TableHead>}
                                        <TableHead className="w-[100px] text-[10px] font-bold uppercase">Status</TableHead>
                                        <TableHead className="text-right text-[10px] font-bold uppercase">Ações</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredData.map((item) => (
                                        <TableRow key={item.id} className="hover:bg-muted/20">
                                            <TableCell className="font-bold text-sm tracking-tight">{item.label}</TableCell>
                                            <TableCell className="font-mono text-xs">{item.value_main} mm</TableCell>
                                            {selectedSchema === 'pipes' && (
                                                <TableCell>
                                                    <Badge variant="outline" className="bg-muted/50 text-[10px] uppercase font-bold py-0 h-5">
                                                        {item.label.includes('"') ? 'Polegada' : 'Milímetro'}
                                                    </Badge>
                                                </TableCell>
                                            )}
                                            <TableCell>
                                                {item.is_active ? (
                                                    <Badge className="bg-green-500/10 text-green-600 hover:bg-green-500/20 border-green-500/20 text-[9px] font-bold uppercase py-0 h-5">Ativo</Badge>
                                                ) : (
                                                    <Badge variant="secondary" className="text-[9px] font-bold uppercase py-0 h-5">Inativo</Badge>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex justify-end gap-1">
                                                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleEdit(item)}>
                                                        <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                                                    </Button>
                                                    <Button 
                                                        variant="ghost" 
                                                        size="icon" 
                                                        className="h-7 w-7 hover:bg-destructive/10 hover:text-destructive"
                                                        onClick={() => {
                                                            if(confirm('Tem certeza?')) deleteMutation.mutate(item.id);
                                                        }}
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        )}
                    </CardContent>
                </Card>
            </TabsContent>
        </Tabs>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{editingStandard ? 'Editar Padrão' : 'Novo Padrão'}</DialogTitle>
                    <DialogDescription>
                        Defina as medidas padrão para o tipo {currentSchema?.name}.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Rótulo Display</Label>
                            <Input 
                                placeholder={selectedSchema === 'pipes' ? 'ex: 3/4"' : 'ex: 200x200'}
                                value={formData.label}
                                onChange={e => setFormData({...formData, label: e.target.value})}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>
                                {currentSchema?.name.includes('TUBOS') ? 'Diâmetro (mm)' : 'Valor Principal (mm)'}
                            </Label>
                            <Input 
                                type="number"
                                placeholder="ex: 25.4"
                                value={formData.value_main}
                                onChange={e => setFormData({...formData, value_main: e.target.value})}
                            />
                        </div>
                    </div>

                    <div className="flex items-center space-x-2 pt-2">
                        <Checkbox 
                            id="active" 
                            checked={formData.is_active}
                            onCheckedChange={(c) => setFormData({...formData, is_active: c as boolean})}
                        />
                        <Label htmlFor="active">Habilitado para seleção</Label>
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancelar</Button>
                    <Button 
                        onClick={() => {
                            if (!formData.label || !formData.value_main) return toast({ title: "Preencha os campos obrigatórios" });
                            saveMutation.mutate({
                                label: formData.label,
                                value_main: Number(formData.value_main),
                                value_secondary: formData.value_secondary ? Number(formData.value_secondary) : null,
                                is_active: formData.is_active
                            });
                        }}
                        disabled={saveMutation.isPending}
                    >
                        {saveMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Salvar"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
      <Dialog open={isUnitDialogOpen} onOpenChange={setIsUnitDialogOpen}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>{editingUnit ? 'Editar Unidade' : 'Nova Unidade de Medida'}</DialogTitle>
                <DialogDescription>
                    Cadastre ou edite uma unidade global.
                </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
                <div className="grid grid-cols-4 gap-4">
                    <div className="col-span-3 space-y-2">
                        <Label>Sigla (Código)</Label>
                        <Input 
                            placeholder="Ex: kg" 
                            value={unitFormData.code}
                            onChange={(e) => setUnitFormData(prev => ({ ...prev, code: e.target.value }))}
                            maxLength={5}
                        />
                    </div>
                     <div className="col-span-1 space-y-2">
                        <Label>Ordem</Label>
                        <Input 
                            type="number"
                            placeholder="0" 
                            value={unitFormData.sort_order}
                            onChange={(e) => setUnitFormData(prev => ({ ...prev, sort_order: Number(e.target.value) }))}
                        />
                    </div>
                </div>
                <div className="space-y-2">
                    <Label>Descrição</Label>
                    <Input 
                        placeholder="Ex: Quilograma" 
                        value={unitFormData.label}
                        onChange={(e) => setUnitFormData(prev => ({ ...prev, label: e.target.value }))}
                    />
                </div>
                 <div className="space-y-2">
                    <Label>Regra de Input (Schema)</Label>
                     <Select 
                        value={unitFormData.dimension_schema_id || "none"} 
                        onValueChange={(val) => setUnitFormData(prev => ({ ...prev, dimension_schema_id: val === "none" ? "" : val }))}
                    >
                        <SelectTrigger>
                            <SelectValue placeholder="Sem campos extras (Padrão)" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="none">Sem campos extras (Padrão)</SelectItem>
                            {availableSchemas.map((schema: any) => (
                                <SelectItem key={schema.id} value={schema.id}>
                                    {schema.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <p className="text-[10px] text-muted-foreground">Isso define quais campos aparecerão no cadastro do produto.</p>
                </div>
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={() => setIsUnitDialogOpen(false)}>Cancelar</Button>
                <Button onClick={() => createUnitMutation.mutate(unitFormData)} disabled={createUnitMutation.isPending || !unitFormData.code || !unitFormData.label}>
                    {createUnitMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    {editingUnit ? 'Salvar Alterações' : 'Criar Unidade'}
                </Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
