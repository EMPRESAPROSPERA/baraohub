import { useState, useMemo, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { 
  Ruler, Scale, Box, Component, Settings2, 
  Plus, Search, Trash2, Pencil 
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useToast } from "@/core/ui/hooks/useToast";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Textarea } from "@/core/ui/library/textarea";
import { Badge } from "@/core/ui/library/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import {
  Card,
  CardContent,
} from "@/core/ui/library/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/core/ui/library/table";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/core/ui/library/dialog";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";

import { ShapesManager, ShapesManagerHandle } from "./ShapesManager";
import { DimensionSchemaDesigner, DimensionSchemaDesignerHandle } from "./DimensionSchemaDesigner";
import { ModuleDataToolbar, ModuleDataTable, ModuleTableColumn } from "@/core/ui/Layout/module-ui";
import { SegmentedControl } from "@/core/ui/library/segmented-control";

// Column Definitions
const UNIT_COLUMNS: ModuleTableColumn[] = [
    { id: 'sort_order', label: 'Ordem', align: 'center', width: '80px', cellClassName: 'text-muted-foreground font-mono text-xs' },
    { id: 'code', label: 'Código', width: '80px' },
    { id: 'name', label: 'Nome', width: '150px' },
    { id: 'label', label: 'Descrição' }, // Flex width
    { id: 'comments', label: 'Observações', width: '200px' }, // Flex width
    { id: 'actions', label: 'Ações', align: 'right', width: '100px' }
];

const STANDARD_COLUMNS: ModuleTableColumn[] = [
    { id: 'label', label: 'Descrição' },
    { id: 'schema_type', label: 'Regra (Schema)', width: '200px' },
    { id: 'dimensions', label: 'Dimensões (mm)', width: '300px' }, // mm hint
    { id: 'actions', label: 'Ações', align: 'right', width: '100px' }
];

export function DimensionStandardsManager() {
  const { toast } = useToast();
  const { data: companyData } = useCompanyScope();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("unidades");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [sortColumn, setSortColumn] = useState<string | null>('sort_order');

  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const shapesRef = useRef<ShapesManagerHandle>(null);
  const schemasRef = useRef<DimensionSchemaDesignerHandle>(null);
  
  // Reset pagination on tab change
  useEffect(() => {
      setPage(1);
      setSearch("");
  }, [activeTab]);
  
  // Dialog States
  const [isUnitDialogOpen, setIsUnitDialogOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState<any>(null);
  
  interface UnitForm {
      code: string;
      label: string;
      name?: string;
      comments?: string;
      dimension_schema_id: string | null;
      sort_order: number;
      is_default: boolean;
  }

  const [newUnit, setNewUnit] = useState<UnitForm>({ 
      code: '', label: '', name: '', comments: '', dimension_schema_id: null, sort_order: 10,
      is_default: false 
  });
  
  // Selected Schema to filter standards
  const [selectedSchema, setSelectedSchema] = useState<string>('all');

  const [isStandardDialogOpen, setIsStandardDialogOpen] = useState(false);
  const [newStandard, setNewStandard] = useState<any>({
      schema_id: '',
      dimensions: {},
      label: ''
  });

  const { data: units = [], isLoading: isLoadingUnits } = useQuery({
    queryKey: ['dimension-units'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vw_core_units')
        .select('*')
        .order('sort_order');
      
      if (error) throw error;
      return data || [];
    }
  });

  const { data: schemas = [] } = useQuery({
    queryKey: ['dimension-schemas-full'],
    queryFn: async () => {
        const { data, error } = await supabase
            .from(TABLES.CATALOG_DIMENSION_SCHEMAS)
            .select('*')
            .order('name');
        if (error) throw error;
        return data || [];
    }
  });

  const { data: standards = [] } = useQuery({
    queryKey: ['dimension-standards'],
    queryFn: async () => {
      // Fetch standards without join, we'll map schema name client-side
      const { data, error } = await supabase
        .from(TABLES.CATALOG_DIMENSION_STANDARDS)
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data || [];
    }
  });

  const saveUnitMutation = useMutation({
      mutationFn: async (data: any) => {
          // Remove dimension_schema from data object to avoid sending it to DB
          // Also remove 'id', 'created_at', 'updated_at' to avoid conflicts or immutable updates
          const { dimension_schema, id, created_at, updated_at, ...payload } = data;
          
          // Try updating via the view (if updatable) or check if we need RPC
          if (editingUnit) {
              // Usando 'id' (que é alias de code) para garantir match com a PK da view
              const { error } = await supabase.from('vw_core_units').update(payload).eq('id', editingUnit.code);
              if (error) throw error;
          } else {
              const { error } = await supabase.from('vw_core_units').insert(payload);
              if (error) throw error;
          }
      },
      onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ['dimension-units'] });
          setIsUnitDialogOpen(false);
          setEditingUnit(null);
          toast({ title: "Unidade salva com sucesso" });
      },
      onError: (err: any) => {
          toast({ title: "Erro ao salvar unidade", description: err.message, variant: "destructive" });
      }
  });

  const deleteUnitMutation = useMutation({
      mutationFn: async (code: string) => {
          const { error } = await supabase.from('vw_core_units').delete().eq('id', code);
          if (error) throw error;
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['dimension-units'] });
        toast({ title: "Unidade removida!" });
      }
  });

  const createStandardMutation = useMutation({
      mutationFn: async (data: any) => {
          const { error } = await supabase.from(TABLES.CATALOG_DIMENSION_STANDARDS).insert({
              schema_type: data.schema_id, // Map schema_id to schema_type
              dimensions: data.dimensions,
              label: data.label,
              hub_company_id: companyData.companyId
          });
          if (error) throw error;
      },
      onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ['dimension-standards'] });
          setIsStandardDialogOpen(false);
          toast({ title: "Padrão criado com sucesso" });
      }
  });

  const deleteStandardMutation = useMutation({
    mutationFn: async (id: string) => {
        const { error } = await supabase.from(TABLES.CATALOG_DIMENSION_STANDARDS).delete().eq('id', id);
        if (error) throw error;
    },
    onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['dimension-standards'] });
        toast({ title: "Padrão removido" });
    }
  });

  const handleCreateUnit = () => {
      setEditingUnit(null);
      setNewUnit({
          code: '', label: '', name: '', comments: '', dimension_schema_id: null, sort_order: 10,
          is_default: false
      });
      setIsUnitDialogOpen(true);
  };

  const handleEditUnit = (unit: any) => {
      setEditingUnit(unit);
      setNewUnit({ ...unit });
      setIsUnitDialogOpen(true);
  };

  const handleCreateStandard = () => {
      setNewStandard({ schema_id: '', dimensions: {}, label: '' });
      setIsStandardDialogOpen(true);
  };
  
  const filteredUnits = useMemo(() => {
    const lower = search.toLowerCase();
    let result = (units || []).map((u: any) => ({ ...u, id: u.id || u.code })).filter((u: any) => 
        !search || 
        u.label?.toLowerCase().includes(lower) || 
        u.code?.toLowerCase().includes(lower)
    );
    
    // Sort
    if (sortColumn) {
        result.sort((a: any, b: any) => {
            const valA = a[sortColumn];
            const valB = b[sortColumn];
            if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
            if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
            return 0;
        });
    }
    
    return result;
  }, [units, search, sortColumn, sortDirection]);

  // Pagination Slice
  const paginatedUnits = useMemo(() => {
      if (pageSize === -1) return filteredUnits;
      const start = (page - 1) * pageSize;
      return filteredUnits.slice(start, start + pageSize);
  }, [filteredUnits, page, pageSize]);

  const renderUnitCell = (colId: string, unit: any) => {
      switch (colId) {
          case 'sort_order':
              return unit.sort_order;
          case 'code':
              return <Badge variant="secondary" className="font-mono rounded-md">{unit.code}</Badge>;
          case 'name':
              return <span className="font-bold text-xs uppercase">{unit.name}</span>;
          case 'label':
              return <span className="text-muted-foreground text-xs">{unit.label}</span>;
          case 'comments':
              return <span className="text-muted-foreground/70 text-xs italic truncate block max-w-[200px]">{unit.comments}</span>;
          case 'actions':
              return (
                <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); handleEditUnit(unit); }}>
                        <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                    </Button>
                    <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-7 w-7 hover:text-destructive"
                        onClick={(e) => {
                            e.stopPropagation();
                            if(confirm('Tem certeza que deseja excluir esta unidade?')) deleteUnitMutation.mutate(unit.code);
                        }}
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                </div>
              );
          default:
              return null;
      }
  };

  const filteredStandards = useMemo(() => {
    let result = standards.filter((std: any) => {
        const matchesSearch = !search || std.label?.toLowerCase().includes(search.toLowerCase());
        const matchesSchema = selectedSchema === 'all' || std.schema_type === selectedSchema;
        return matchesSearch && matchesSchema;
    });

    if (sortColumn && activeTab === 'bitolas') {
        result.sort((a: any, b: any) => {
            const valA = a[sortColumn] || '';
            const valB = b[sortColumn] || '';
             if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
            if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
            return 0;
        });
    }
    return result;
  }, [standards, search, selectedSchema, sortColumn, sortDirection, activeTab]);

  const paginatedStandards = useMemo(() => {
      if (pageSize === -1) return filteredStandards;
      const start = (page - 1) * pageSize;
      return filteredStandards.slice(start, start + pageSize);
  }, [filteredStandards, page, pageSize]);

  const renderStandardCell = (colId: string, std: any) => {
      switch (colId) {
          case 'label':
              return <span className="font-bold">{std.label}</span>;
          case 'schema_type':
              return (
                <Badge variant="outline" className="text-[10px] bg-primary/5 border-primary/10 text-primary">
                    {schemas.find((s: any) => s.id === std.schema_type)?.name || 'Geral'}
                </Badge>
              );
          case 'dimensions':
              return (
                  <div className="flex gap-2 flex-wrap">
                      {Object.entries(std.dimensions || {}).map(([k, v]: any) => (
                        <div key={k} className="flex items-center text-xs bg-muted/50 px-1.5 py-0.5 rounded border border-border/50">
                            <span className="uppercase font-bold text-muted-foreground mr-1">{k}:</span>
                            <span className="font-mono">{v}</span>
                        </div>
                    ))}
                  </div>
              );
          case 'actions':
              return (
                  <div className="flex justify-end gap-1">
                       <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-7 w-7 hover:text-destructive"
                            onClick={(e) => {
                                e.stopPropagation();
                                if(confirm('Tem certeza?')) deleteStandardMutation.mutate(std.id);
                            }}
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                  </div>
              );
          default:
              return null;
      }
  };

  return (
    <div className="flex flex-col h-full bg-background">
        <ModuleDataToolbar
            title="Gestão de Dimensões v2"

            icon={Ruler}
            search={
                <Input
                    placeholder={
                        activeTab === 'unidades' ? "Buscar unidades..." :
                        activeTab === 'shapes' ? "Buscar formas..." :
                        activeTab === 'regras' ? "Buscar regras..." : "Buscar padrões..."
                    }
                    className="pl-8 h-8 text-xs w-64"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            }
            leftContent={
                <div className="ml-4">
                    <SegmentedControl
                        value={activeTab}
                        onChange={setActiveTab}
                        options={[
                            { value: 'unidades', label: 'Unidades', icon: Scale },
                            { value: 'shapes', label: 'Formas', icon: Box },
                            { value: 'regras', label: 'Regras', icon: Component },
                            { value: 'bitolas', label: 'Padrões', icon: Settings2 },
                        ]}
                    />
                </div>
            }
            actions={
                <div className="flex items-center gap-4">

                    {activeTab === 'unidades' && (
                        <Button size="sm" onClick={handleCreateUnit} className="h-8 gap-2 uppercase font-bold text-[10px] tracking-wider">
                            <Plus className="h-3.5 w-3.5" /> Nova Unidade
                        </Button>
                    )}
                    

                    {activeTab === 'shapes' && (
                        <Button size="sm" onClick={() => shapesRef.current?.handleCreate()} className="h-8 gap-2 uppercase font-bold text-[10px] tracking-wider">
                            <Plus className="h-3.5 w-3.5" /> Nova Forma
                        </Button>
                    )}

                    {activeTab === 'regras' && (
                        <Button size="sm" onClick={() => schemasRef.current?.handleCreate()} className="h-8 gap-2 uppercase font-bold text-[10px] tracking-wider">
                            <Plus className="h-3.5 w-3.5" /> Nova Regra
                        </Button>
                    )}

                    {activeTab === 'bitolas' && (
                        <>
                            <div className="flex items-center gap-2 mr-2 border-r pr-2 h-6">
                                <span className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider hidden sm:inline-block">Regra:</span>
                                <Select value={selectedSchema} onValueChange={setSelectedSchema}>
                                    <SelectTrigger className="w-[140px] h-7 text-[10px] font-medium bg-background">
                                        <SelectValue placeholder="Todas" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Todas</SelectItem>
                                        {schemas.map((s: any) => (
                                            <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            
                            <Button size="sm" variant="ghost" onClick={() => setActiveTab('regras')} className="h-8 w-8 p-0" title="Gerenciar Regras">
                                <Settings2 className="h-4 w-4 text-muted-foreground" />
                            </Button>

                            <Button size="sm" onClick={handleCreateStandard} className="h-8 gap-2 uppercase font-bold text-[10px] tracking-wider">
                                <Plus className="h-3.5 w-3.5" /> Novo Padrão
                            </Button>
                        </>
                    )}
                </div>
            }
        />

        <div className="flex-1 overflow-hidden relative flex flex-col">
            
            {/* TAB: UNIDADES */}
            {activeTab === 'unidades' && (
                <div className="flex-1 overflow-hidden flex flex-col animate-in fade-in slide-in-from-bottom-2">
                     <ModuleDataTable
                        data={paginatedUnits}
                        columns={UNIT_COLUMNS}
                        renderCell={renderUnitCell}
                        isLoading={isLoadingUnits}
                        
                        // Pagination
                        page={page}
                        pageSize={pageSize}
                        totalCount={filteredUnits.length}
                        onPageChange={setPage}
                        onPageSizeChange={setPageSize}
                        
                        // Sorting
                        sortColumn={sortColumn}
                        sortDirection={sortDirection}
                        onSort={(col) => {
                            if (sortColumn === col) {
                                setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
                            } else {
                                setSortColumn(col);
                                setSortDirection('asc');
                            }
                        }}
                     />
                </div>
            )}

            {/* TAB: SHAPES */}
            {activeTab === 'shapes' && (
                <div className="flex-1 overflow-hidden flex flex-col animate-in fade-in slide-in-from-bottom-2">
                    <ShapesManager ref={shapesRef} search={search} />
                </div>
            )}

            {/* TAB: REGRAS */}
            {activeTab === 'regras' && (
                <div className="flex-1 overflow-hidden flex flex-col animate-in fade-in slide-in-from-bottom-2">
                    <DimensionSchemaDesigner ref={schemasRef} onManageShapes={() => setActiveTab('shapes')} search={search} />
                </div>
            )}

            {/* TAB: PADRÕES */}
            {activeTab === 'bitolas' && (
                <div className="flex-1 overflow-hidden flex flex-col animate-in fade-in slide-in-from-bottom-2">


                    <div className="flex-1 overflow-hidden flex flex-col">
                        <ModuleDataTable
                            data={paginatedStandards}
                            columns={STANDARD_COLUMNS}
                            renderCell={renderStandardCell}
                            isLoading={false} // Standards loaded from cache mostly

                            // Pagination
                            page={page}
                            pageSize={pageSize}
                            totalCount={filteredStandards.length}
                            onPageChange={setPage}
                            onPageSizeChange={setPageSize}
                            
                            // Sorting
                            sortColumn={sortColumn}
                            sortDirection={sortDirection}
                            onSort={(col) => {
                                if (sortColumn === col) {
                                    setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
                                } else {
                                    setSortColumn(col);
                                    setSortDirection('asc');
                                }
                            }}
                        />
                    </div>
                </div>
            )}
        </div>

        {/* DIALOGS */}
        <Dialog open={isUnitDialogOpen} onOpenChange={setIsUnitDialogOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{editingUnit ? 'Editar Unidade' : 'Nova Unidade'}</DialogTitle>
                    <DialogDescription>
                        Esta unidade ficará disponível globalmente para produtos.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Código (Ex: M3, SC)</Label>
                            <Input 
                                value={newUnit.code} 
                                onChange={e => setNewUnit({...newUnit, code: e.target.value.toUpperCase()})}
                                disabled={!!editingUnit}
                                maxLength={6}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Ordem Visual</Label>
                            <Input 
                                type="number"
                                value={newUnit.sort_order} 
                                onChange={e => setNewUnit({...newUnit, sort_order: parseInt(e.target.value)})}
                            />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label>Nome</Label>
                        <Input 
                            value={newUnit.name || ''} 
                            onChange={e => setNewUnit({...newUnit, name: e.target.value})}
                            placeholder="Ex: Metro Cúbico"
                        />
                    </div>
                    <div className="space-y-2">
                        <Label>Descrição</Label>
                        <Input 
                            value={newUnit.label} 
                            onChange={e => setNewUnit({...newUnit, label: e.target.value})}
                            placeholder="Ex: Unidade para volume de madeira"
                        />
                    </div>
                    <div className="space-y-2">
                        <Label>Observações</Label>
                        <Textarea 
                            value={newUnit.comments || ''} 
                            onChange={e => setNewUnit({...newUnit, comments: e.target.value})}
                            className="h-20 text-xs resize-none"
                            placeholder="Notas internas..."
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsUnitDialogOpen(false)}>Cancelar</Button>
                    <Button onClick={() => saveUnitMutation.mutate(newUnit)}>Salvar</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>

         <Dialog open={isStandardDialogOpen} onOpenChange={setIsStandardDialogOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Novo Padrão</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                     <div className="space-y-2">
                        <Label>Regra (Schema)</Label>
                        <Select 
                            value={newStandard.schema_id} 
                            onValueChange={(v) => setNewStandard({...newStandard, schema_id: v})}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Selecione a Regra..." />
                            </SelectTrigger>
                            <SelectContent>
                                {schemas.map((s: any) => (
                                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                         <Label>Nome do Padrão</Label>
                         <Input 
                            value={newStandard.label}
                            onChange={(e) => setNewStandard({...newStandard, label: e.target.value})}
                            placeholder="Ex: Tábua Padrão 3m"
                         />
                    </div>
                    {newStandard.schema_id ? (() => {
                        const s = schemas.find((schema: any) => schema.id === newStandard.schema_id);
                        if (!s) return null;
                        return (
                            <div className="grid grid-cols-3 gap-3 pt-2 animate-in fade-in slide-in-from-top-2">
                                <div className="space-y-1.5">
                                    <Label className="text-[10px] uppercase text-muted-foreground font-bold">{s.label_width || 'Largura'}</Label>
                                    <Input 
                                        value={newStandard.dimensions?.width || ''}
                                        onChange={e => setNewStandard({...newStandard, dimensions: {...newStandard.dimensions, width: e.target.value}})}
                                        className="h-8 text-sm"
                                        placeholder="0"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-[10px] uppercase text-muted-foreground font-bold">{s.label_height || 'Altura'}</Label>
                                    <Input 
                                        value={newStandard.dimensions?.height || ''}
                                        onChange={e => setNewStandard({...newStandard, dimensions: {...newStandard.dimensions, height: e.target.value}})}
                                        className="h-8 text-sm"
                                        placeholder="0"

                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-[10px] uppercase text-muted-foreground font-bold">{s.label_length || 'Comprimento'}</Label>
                                    <Input 
                                        value={newStandard.dimensions?.length || ''}
                                        onChange={e => setNewStandard({...newStandard, dimensions: {...newStandard.dimensions, length: e.target.value}})}
                                        className="h-8 text-sm"
                                        placeholder="0"
                                    />
                                </div>
                            </div>
                        );
                    })() : (
                        <div className="p-4 bg-muted/20 rounded-md text-center text-sm text-muted-foreground animate-pulse border border-dashed">
                            Selecione uma regra acima para configurar as dimensões.
                        </div>
                    )}
                </div>
                <DialogFooter>
                    <Button onClick={() => createStandardMutation.mutate(newStandard)}>Salvar</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    </div>
  );
}
