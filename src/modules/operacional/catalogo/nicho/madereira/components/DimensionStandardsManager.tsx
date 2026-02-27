import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { Box, Component, Pencil, Plus, Scale, Settings2, Trash2 } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useToast } from "@/core/ui/hooks/useToast";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Textarea } from "@/core/ui/library/textarea";
import { Badge } from "@/core/ui/library/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/core/ui/library/form";

import { UseFormReturn, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

import { ShapesManager, ShapesManagerHandle } from "./ShapesManager";
import { DimensionSchemaDesigner, DimensionSchemaDesignerHandle } from "./DimensionSchemaDesigner";
import { ModuleTableColumn } from "@/core/ui/Layout/module-ui";
import { CRUDManager } from "@/core/ui/components/crud";

// ── Schemas & Types ─────────────────────────────────────────────────────────

const unitFormSchema = z.object({
  code: z.string().min(1, "Código obrigatório").max(6),
  label: z.string().min(1, "Descrição obrigatória"),
  name: z.string().optional(),
  comments: z.string().optional(),
  sort_order: z.coerce.number().default(10),
});
type UnitFormValues = z.infer<typeof unitFormSchema>;

const standardFormSchema = z.object({
  schema_id: z.string().min(1, "Regra obrigatória"),
  label: z.string().min(1, "Nome do padrão obrigatório"),
  dimensions: z.record(z.string(), z.any()).default({})
});
type StandardFormValues = z.infer<typeof standardFormSchema>;

// ── Columns ──────────────────────────────────────────────────────────────────

const UNIT_COLUMNS: ModuleTableColumn[] = [
  { id: 'sort_order', label: 'Ordem', align: 'center', width: '80px', cellClassName: 'text-muted-foreground font-mono text-xs' },
  { id: 'code', label: 'Código', width: '80px' },
  { id: 'name', label: 'Nome', width: '150px' },
  { id: 'label', label: 'Descrição' },
  { id: 'comments', label: 'Observações', width: '200px' }
];

const STANDARD_COLUMNS: ModuleTableColumn[] = [
  { id: 'label', label: 'Descrição' },
  { id: 'schema_type', label: 'Regra (Schema)', width: '200px' },
  { id: 'dimensions', label: 'Dimensões (mm)', width: '300px' }
];

// ── Form Components ──────────────────────────────────────────────────────────

function UnitFormContent({ form, isEditing }: { form: UseFormReturn<UnitFormValues>; isEditing: boolean }) {
  return (
    <div className="space-y-4 pt-4">
      <div className="grid grid-cols-2 gap-4">
        <FormField control={form.control} name="code" render={({ field }) => (
          <FormItem>
            <FormLabel>Código (Ex: M3, SC)</FormLabel>
            <FormControl><Input {...field} disabled={isEditing} className="uppercase" maxLength={6} /></FormControl>
            <FormMessage />
          </FormItem>
        )} />
        <FormField control={form.control} name="sort_order" render={({ field }) => (
          <FormItem>
            <FormLabel>Ordem Visual</FormLabel>
            <FormControl><Input type="number" {...field} /></FormControl>
            <FormMessage />
          </FormItem>
        )} />
      </div>
      <FormField control={form.control} name="name" render={({ field }) => (
        <FormItem>
          <FormLabel>Nome</FormLabel>
          <FormControl><Input {...field} placeholder="Ex: Metro Cúbico" /></FormControl>
          <FormMessage />
        </FormItem>
      )} />
      <FormField control={form.control} name="label" render={({ field }) => (
        <FormItem>
          <FormLabel>Descrição</FormLabel>
          <FormControl><Input {...field} placeholder="Ex: Unidade para volume de madeira" /></FormControl>
          <FormMessage />
        </FormItem>
      )} />
      <FormField control={form.control} name="comments" render={({ field }) => (
        <FormItem>
          <FormLabel>Observações</FormLabel>
          <FormControl><Textarea {...field} className="h-20 text-xs resize-none" placeholder="Notas internas..." /></FormControl>
          <FormMessage />
        </FormItem>
      )} />
    </div>
  );
}

function StandardFormContent({ form, schemas }: { form: UseFormReturn<StandardFormValues>; schemas: unknown[] }) {
  const schemaId = form.watch("schema_id");
  const dimensions = form.watch("dimensions") || {};

  return (
    <div className="space-y-4 pt-4">
      <FormField control={form.control} name="schema_id" render={({ field }) => (
        <FormItem>
          <FormLabel>Regra (Schema)</FormLabel>
          <Select value={field.value} onValueChange={(val) => {
            field.onChange(val);
            form.setValue('dimensions', {}); // Reset dimensions when schema changes
          }}>
            <FormControl>
              <SelectTrigger><SelectValue placeholder="Selecione a Regra..." /></SelectTrigger>
            </FormControl>
            <SelectContent>
              {schemas.map((s: unknown) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )} />
      
      <FormField control={form.control} name="label" render={({ field }) => (
        <FormItem>
          <FormLabel>Nome do Padrão</FormLabel>
          <FormControl><Input {...field} placeholder="Ex: Tábua Padrão 3m" /></FormControl>
          <FormMessage />
        </FormItem>
      )} />

      {schemaId ? (() => {
        const s = schemas.find((schema: unknown) => schema.id === schemaId);
        if (!s) return null;
        return (
          <div className="grid grid-cols-3 gap-3 pt-2 animate-in fade-in slide-in-from-top-2">
            {['width', 'height', 'length'].map((axis) => {
              // Note: using direct custom state management for dynamic dimensions vs FormField to keep it simple, 
              // but we wrap the container visually.
              const labelText = axis === 'width' ? (s.label_width || 'Largura') : axis === 'height' ? (s.label_height || 'Altura') : (s.label_length || 'Comprimento');
              return (
                <div key={axis} className="space-y-1.5">
                  <Label className="text-[10px] uppercase text-muted-foreground font-bold">{labelText}</Label>
                  <Input 
                    value={dimensions[axis] || ''}
                    onChange={(e) => {
                      const newDims = { ...dimensions, [axis]: e.target.value };
                      form.setValue('dimensions', newDims);
                    }}
                    className="h-8 text-sm"
                    placeholder="0"
                  />
                </div>
              );
            })}
          </div>
        );
      })() : (
        <div className="p-4 bg-muted/20 rounded-md text-center text-sm text-muted-foreground animate-pulse border border-dashed">
          Selecione uma regra acima para configurar as dimensões.
        </div>
      )}
    </div>
  );
}

// ── Main Component ──────────────────────────────────────────────────────────

export function DimensionStandardsManager() {
  const { toast } = useToast();
  const { data: companyData } = useCompanyScope();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("unidades");

  const shapesRef = useRef<ShapesManagerHandle>(null);
  const schemasRef = useRef<DimensionSchemaDesignerHandle>(null);
  const [selectedSchema, setSelectedSchema] = useState<string>('all');

  // Queries
  const { data: units = [], isLoading: isLoadingUnits } = useQuery({
    queryKey: ['dimension-units'],
    queryFn: async () => {
      const { data, error } = await supabase.from('vw_core_units').select('*').order('sort_order');
      if (error) throw error;
      return (data || []).map((u: unknown) => ({ ...u, id: u.code })); // append mapped 'id' for CRUDManager
    }
  });

  const { data: schemas = [] } = useQuery({
    queryKey: ['dimension-schemas-full'],
    queryFn: async () => {
      const { data, error } = await supabase.from(TABLES.CATALOG_DIMENSION_SCHEMAS).select('*').order('name');
      if (error) throw error;
      return data || [];
    }
  });

  const { data: standards = [], isLoading: isLoadingStandards } = useQuery({
    queryKey: ['dimension-standards'],
    queryFn: async () => {
      const { data, error } = await supabase.from(TABLES.CATALOG_DIMENSION_STANDARDS).select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    }
  });

  // Filter Standards based on toolbar dropdown
  const filteredStandards = useMemo(() => {
    if (selectedSchema === 'all') return standards;
    return standards.filter((std: unknown) => std.schema_type === selectedSchema);
  }, [standards, selectedSchema]);

  // Forms
  const unitForm = useForm<UnitFormValues>({
    resolver: zodResolver(unitFormSchema),
    defaultValues: { code: '', label: '', name: '', comments: '', sort_order: 10 }
  });

  const standardForm = useForm<StandardFormValues>({
    resolver: zodResolver(standardFormSchema),
    defaultValues: { schema_id: '', label: '', dimensions: {} }
  });

  // Mutations (Units)
  const saveUnitMutation = useMutation({
    mutationFn: async (payload: { id?: string; values: UnitFormValues }) => {
      const body = { ...payload.values, is_default: false }; // map out id and handle insertion
      if (payload.id) {
        const { error } = await supabase.from('vw_core_units').update(body).eq('id', payload.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('vw_core_units').insert(body);
        if (error) throw error;
      }
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['dimension-units'] }); toast({ title: "Unidade salva com sucesso" }); },
    onError: (err: unknown) => toast({ title: "Erro ao salvar", description: err.message, variant: "destructive" })
  });

  const deleteUnitMutation = useMutation({
    mutationFn: async (code: string) => {
      const { error } = await supabase.from('vw_core_units').delete().eq('id', code);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['dimension-units'] }); toast({ title: "Unidade removida!" }); },
    onError: (err: unknown) => toast({ title: "Erro na exclusão", description: err.message, variant: "destructive" })
  });

  // Mutations (Standards)
  const saveStandardMutation = useMutation({
    mutationFn: async (payload: { id?: string; values: StandardFormValues }) => {
      const body = {
        schema_type: payload.values.schema_id,
        dimensions: payload.values.dimensions,
        label: payload.values.label,
        hub_company_id: companyData?.companyId
      };
      if (payload.id) {
        const { error } = await supabase.from(TABLES.CATALOG_DIMENSION_STANDARDS).update(body).eq('id', payload.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from(TABLES.CATALOG_DIMENSION_STANDARDS).insert(body);
        if (error) throw error;
      }
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['dimension-standards'] }); toast({ title: "Padrão salvo com sucesso" }); },
    onError: (err: unknown) => toast({ title: "Erro ao salvar", description: err.message, variant: "destructive" })
  });

  const deleteStandardMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from(TABLES.CATALOG_DIMENSION_STANDARDS).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['dimension-standards'] }); toast({ title: "Padrão removido!" }); },
    onError: (err: unknown) => toast({ title: "Erro na exclusão", description: err.message, variant: "destructive" })
  });

  // Render Cells
  const renderUnitCell = (colId: string, unit: unknown) => {
    switch (colId) {
      case 'sort_order': return unit.sort_order;
      case 'code': return <Badge variant="secondary" className="font-mono rounded-md">{unit.code}</Badge>;
      case 'name': return <span className="font-bold text-xs uppercase">{unit.name}</span>;
      case 'label': return <span className="text-muted-foreground text-xs">{unit.label}</span>;
      case 'comments': return <span className="text-muted-foreground/70 text-xs italic truncate block max-w-[200px]">{unit.comments}</span>;
    }
  };

  const renderStandardCell = (colId: string, std: unknown) => {
    switch (colId) {
      case 'label': return <span className="font-bold">{std.label}</span>;
      case 'schema_type':
        const schemaName = schemas.find((s: unknown) => s.id === std.schema_type)?.name || 'Geral';
        return <Badge variant="outline" className="text-[10px] bg-primary/5 border-primary/10 text-primary">{schemaName}</Badge>;
      case 'dimensions':
        return (
          <div className="flex gap-2 flex-wrap">
            {Object.entries(std.dimensions || {}).map(([k, v]: unknown) => (
              <div key={k} className="flex items-center text-xs bg-muted/50 px-1.5 py-0.5 rounded border border-border/50">
                  <span className="uppercase font-bold text-muted-foreground mr-1">{k}:</span>
                  <span className="font-mono">{String(v)}</span>
              </div>
            ))}
          </div>
        );
    }
  };

  return (
    <div className="flex flex-col h-full bg-background rounded-xl border">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col h-full w-full">
        {/* Superior Header & Tabs list */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 border-b bg-card rounded-t-xl">
          <div className="flex items-center gap-3">
            <div className="bg-primary/10 rounded-lg p-2"><Scale className="h-5 w-5 text-primary" /></div>
            <div>
              <h2 className="font-bold tracking-tight text-lg">Gestão de Dimensões v2</h2>
              <p className="text-xs text-muted-foreground">Regras e padrões de medição para os produtos</p>
            </div>
          </div>
          
          <TabsList className="bg-muted">
            <TabsTrigger value="unidades" className="text-xs font-semibold gap-2"><Scale className="h-3.5 w-3.5"/> Unidades</TabsTrigger>
            <TabsTrigger value="shapes" className="text-xs font-semibold gap-2"><Box className="h-3.5 w-3.5"/> Formas</TabsTrigger>
            <TabsTrigger value="regras" className="text-xs font-semibold gap-2"><Component className="h-3.5 w-3.5"/> Regras</TabsTrigger>
            <TabsTrigger value="bitolas" className="text-xs font-semibold gap-2"><Settings2 className="h-3.5 w-3.5"/> Padrões</TabsTrigger>
          </TabsList>
        </div>

        {/* Contents */}
        <div className="flex-1 min-h-0 relative bg-muted/5">
          <TabsContent value="unidades" className="h-full m-0 p-4 data-[state=inactive]:hidden outline-none flex flex-col">
            <CRUDManager
              title="Unidades de Medida"
              description="Gerencie as unidades base do sistema."
              items={units}
              isLoading={isLoadingUnits}
              columns={UNIT_COLUMNS}
              renderCell={renderUnitCell}
              searchConfig={{ key: 'name', placeholder: 'Buscar por nome...' }}
              createModal={{
                title: "Nova Unidade",
                size: 'sm',
                content: <Form {...unitForm}><form><UnitFormContent form={unitForm} isEditing={false} /></form></Form>,
                onSubmit: unitForm.handleSubmit((values) => saveUnitMutation.mutate({ values })),
                isLoading: saveUnitMutation.isPending,
                submitLabel: 'Criar Unidade'
              }}
              editModal={{
                getTitle: (item) => `Editar Unidade: ${item.code}`,
                getContent: (item) => {
                  unitForm.reset({
                    code: item.code, label: item.label || '', name: item.name || '', comments: item.comments || '', sort_order: item.sort_order || 0
                  });
                  return <Form {...unitForm}><form><UnitFormContent form={unitForm} isEditing={true} /></form></Form>;
                },
                onSubmit: unitForm.handleSubmit((values) => saveUnitMutation.mutate({ id: unitForm.getValues('code'), values })),
                isLoading: saveUnitMutation.isPending,
                submitLabel: 'Salvar Alterações'
              }}
              deleteConfig={{
                entityType: "unidade",
                getName: (item) => item.code,
                onDelete: (item) => deleteUnitMutation.mutate(item.code),
                isLoading: deleteUnitMutation.isPending
              }}
            />
          </TabsContent>

          <TabsContent value="shapes" className="h-full m-0 p-0 overflow-hidden outline-none data-[state=inactive]:hidden flex flex-col animate-in fade-in">
             <ShapesManager ref={shapesRef} />
          </TabsContent>

          <TabsContent value="regras" className="h-full m-0 p-0 overflow-hidden outline-none data-[state=inactive]:hidden flex flex-col animate-in fade-in">
             <DimensionSchemaDesigner ref={schemasRef} onManageShapes={() => setActiveTab('shapes')} />
          </TabsContent>

          <TabsContent value="bitolas" className="h-full m-0 p-4 data-[state=inactive]:hidden outline-none flex flex-col">
             <CRUDManager
              title="Dimensões Padrão (Bitolas)"
              description="Defina tamanhos fechados para facilitar a digitação em produtos e estoque."
              items={filteredStandards}
              isLoading={isLoadingStandards}
              columns={STANDARD_COLUMNS}
              renderCell={renderStandardCell}
              searchConfig={{ key: 'label', placeholder: 'Buscar padrões...' }}
              toolbar={
                <div className="flex items-center gap-2 mr-2 border-r pr-4 h-6">
                  <span className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider hidden sm:inline-block">Regra:</span>
                  <Select value={selectedSchema} onValueChange={setSelectedSchema}>
                      <SelectTrigger className="w-[140px] h-8 text-[11px] font-medium bg-background">
                          <SelectValue placeholder="Todas" />
                      </SelectTrigger>
                      <SelectContent>
                          <SelectItem value="all">Todas</SelectItem>
                          {schemas.map((s: unknown) => (
                              <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                          ))}
                      </SelectContent>
                  </Select>
                </div>
              }
              createModal={{
                title: "Novo Padrão",
                size: 'sm',
                content: <Form {...standardForm}><form><StandardFormContent form={standardForm} schemas={schemas} /></form></Form>,
                onSubmit: standardForm.handleSubmit((values) => saveStandardMutation.mutate({ values })),
                isLoading: saveStandardMutation.isPending,
                submitLabel: 'Criar Padrão'
              }}
              editModal={{
                getTitle: (item) => `Editar Padrão: ${item.label}`,
                getContent: (item) => {
                  standardForm.reset({
                    schema_id: item.schema_type || '', label: item.label || '', dimensions: item.dimensions || {}
                  });
                  return <Form {...standardForm}><form><StandardFormContent form={standardForm} schemas={schemas} /></form></Form>;
                },
                onSubmit: (item) => {
                  standardForm.handleSubmit((values) => saveStandardMutation.mutate({ id: item.id, values }))();
                },
                isLoading: saveStandardMutation.isPending,
                submitLabel: 'Salvar Alterações'
              }}
              deleteConfig={{
                entityType: "padrão",
                getName: (item) => item.label,
                onDelete: (item) => deleteStandardMutation.mutate(item.id),
                isLoading: deleteStandardMutation.isPending
              }}
            />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
