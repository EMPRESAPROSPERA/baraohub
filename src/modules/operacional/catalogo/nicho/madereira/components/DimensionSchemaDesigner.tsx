import { forwardRef, useImperativeHandle, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Box, Check, ChevronDown, Info, Plus, Scale, Settings2, ShoppingBag, Trash2, Truck, X } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useToast } from "@/core/ui/hooks/useToast";

import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Badge } from "@/core/ui/library/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/core/ui/library/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/core/ui/library/command";

import { ModuleTableColumn, PanelHeader } from "@/core/ui/Layout/module-ui";
import { CRUDManager, StepperModal } from "@/core/ui/components/crud";
import { useDimensionShapes } from "../hooks/useDimensionShapes";

const SCHEMA_COLUMNS: ModuleTableColumn[] = [
    { id: 'name', label: 'Nome da Regra' },
    { id: 'config', label: 'Configuração (Eixos)' },
    { id: 'units', label: 'Unidades' },
    { id: 'status', label: 'Status', width: '100px' }
];

export interface DimensionSchemaDesignerHandle {
    handleCreate: () => void;
}

interface DimensionSchemaDesignerProps {
    onManageShapes?: () => void;
    search?: string;
}

export const DimensionSchemaDesigner = forwardRef<DimensionSchemaDesignerHandle, DimensionSchemaDesignerProps>(({ onManageShapes, search = "" }, ref) => {
    const { data: companyData } = useCompanyScope();
    const { toast } = useToast();
    const queryClient = useQueryClient();

    const { shapes } = useDimensionShapes();

    const { data: schemas = [], isLoading } = useQuery({
        queryKey: ['dimension-schemas', companyData?.companyId],
        queryFn: async () => {
             const { data, error } = await supabase
                .from(TABLES.CATALOG_DIMENSION_SCHEMAS)
                .select(`*`)
                .eq('hub_company_id', companyData?.companyId)
                .order('created_at', { ascending: false });
            if (error) throw error;
            return data;
        },
        enabled: !!companyData?.companyId
    });

    const { data: units = [] } = useQuery({
        queryKey: ['units-measure', companyData?.companyId],
        queryFn: async () => {
             const { data, error } = await supabase.from('vw_core_units').select('*');
            if (error) throw error;
            return data;
        },
        enabled: !!companyData?.companyId
    });

    // Stepper state for form modal
    const [schemaFormStep, setSchemaFormStep] = useState(1);
    const [schemaFormDirection, setSchemaFormDirection] = useState<'forward' | 'backward'>('forward');

    // Form Initial State - Kept 1:1 with previous structure for mutation compatibility
    const initialFormState = {
        name: "",
        shape_id: null as string | null,
        label_width: "Largura",
        label_height: "Altura",
        label_length: "Comprimento",
        order_sequence: ["width", "height", "length"],
        allowed_units: [] as string[],
        is_active: true,
        default_stock_strategy: 'dimensional',
        default_stock_schema_id: null as string | null,
        default_stock_uom_code: null as string | null,
        default_logistics_profile: [] as unknown[],
        is_wood_schema: false
    };

    const [formData, setFormData] = useState(initialFormState);

    const saveMutation = useMutation({
        mutationFn: async (payload: { id?: string, values: typeof formData }) => {
            const body = {
                name: payload.values.name,
                hub_company_id: companyData?.companyId,
                shape_id: payload.values.shape_id,
                label_width: payload.values.label_width,
                label_height: payload.values.label_height,
                label_length: payload.values.label_length,
                order_sequence: payload.values.order_sequence,
                is_active: payload.values.is_active,
                default_stock_strategy: payload.values.default_stock_strategy,
                default_stock_schema_id: payload.values.default_stock_schema_id,
                default_stock_uom_code: payload.values.default_stock_uom_code,
                default_logistics_profile: payload.values.default_logistics_profile,
                is_wood_schema: payload.values.is_wood_schema
            };

            let schemaId = payload.id;

            if (schemaId) {
                const { error } = await supabase.from(TABLES.CATALOG_DIMENSION_SCHEMAS).update(body).eq('id', schemaId);
                if (error) throw error;
                await supabase.from(TABLES.CATALOG_DIMENSION_SCHEMA_ALLOWED_UNITS).delete().eq('schema_id', schemaId);
            } else {
                const { data, error } = await supabase.from(TABLES.CATALOG_DIMENSION_SCHEMAS).insert(body).select().single();
                if (error) throw error;
                schemaId = data.id;
            }

            if (payload.values.allowed_units && payload.values.allowed_units.length > 0) {
                const unitsPayload = payload.values.allowed_units.map((u: string) => ({
                    hub_company_id: companyData?.companyId,
                    schema_id: schemaId,
                    uom_code: u,
                    is_active: true
                }));
                const { error: unitsError } = await supabase.from(TABLES.CATALOG_DIMENSION_SCHEMA_ALLOWED_UNITS).insert(unitsPayload);
                if (unitsError) throw unitsError;
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['dimension-schemas'] });
            queryClient.invalidateQueries({ queryKey: ['dimension-schemas-full'] });
            toast({ title: "Regra salva com sucesso!" });
        },
        onError: (err: unknown) => toast({ title: "Erro", description: err.message, variant: "destructive" })
    });

    const deleteMutation = useMutation({
        mutationFn: async (id: string) => {
            const { error } = await supabase.from(TABLES.CATALOG_DIMENSION_SCHEMAS).delete().eq('id', id);
            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['dimension-schemas'] });
            queryClient.invalidateQueries({ queryKey: ['dimension-schemas-full'] });
            toast({ title: "Regra removida com sucesso!" });
        },
        onError: (err: unknown) => toast({ title: "Erro na exclusão", description: err.message, variant: "destructive" })
    });

    // Custom imperative trigger open if requested externally (not usually needed by CRUDManager)
    useImperativeHandle(ref, () => ({
        handleCreate: () => {
            setFormData(initialFormState);
        }
    }));

    // Builders for Steps - migrated straight from switch-case renderer
    const buildSteps = () => [
        {
            label: 'Identificação',
            shortLabel: 'Geral',
            icon: <Scale className="h-4 w-4" />,
            isValid: () => !!formData.name,
            content: (
                <div className="space-y-6">
                    <div className="space-y-4">
                        <div className="flex justify-between items-start gap-4">
                            <div className="space-y-1.5 flex-1">
                                <Label className="uppercase text-[10px] font-bold tracking-wider text-muted-foreground">Nome da Regra <span className="text-destructive">*</span></Label>
                                <Input 
                                    value={formData.name} 
                                    onChange={e => setFormData({ ...formData, name: e.target.value.toUpperCase() })} 
                                    placeholder="EX: TÁBUA DE PINUS, CHAPA MDF..." 
                                    className="font-bold uppercase h-10 border-primary/20 focus:border-primary"
                                    autoFocus
                                />
                                <p className="text-[10px] text-muted-foreground">Nome comercial desta regra de medidas.</p>
                            </div>
                            <div className="flex items-center space-x-2 pt-7">
                                <Label className="cursor-pointer flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 text-amber-900 px-3 py-2 rounded-md hover:bg-amber-500/20 transition-colors" title="Define se produtos com esta regra exibirão atributos de madeira (espécie, secagem, etc).">
                                    <input 
                                        type="checkbox" 
                                        className="accent-amber-600 h-4 w-4"
                                        checked={formData.is_wood_schema}
                                        onChange={(e) => setFormData({...formData, is_wood_schema: e.target.checked})}
                                    />
                                    <span className="text-xs font-bold">Madeireiro</span>
                                </Label>
                                
                                <Label className="cursor-pointer flex items-center gap-2 bg-background border px-3 py-2 rounded-md hover:bg-accent/50 transition-colors">
                                    <input 
                                        type="checkbox" 
                                        className="accent-primary h-4 w-4"
                                        checked={formData.is_active}
                                        onChange={(e) => setFormData({...formData, is_active: e.target.checked})}
                                    />
                                    <span className="text-xs font-medium">Ativo</span>
                                </Label>
                            </div>
                        </div>

                        <div className="bg-muted/10 p-4 rounded-xl border border-dashed space-y-4">
                            <div className="flex items-center gap-2 mb-1">
                                <div className="bg-primary/10 p-1.5 rounded-lg text-primary">
                                    <Box className="h-4 w-4" />
                                </div>
                                <div className="flex-1">
                                    <Label className="text-sm font-bold">Forma Base (Shape)</Label>
                                    <p className="text-[10px] text-muted-foreground">Define a estrutura física e os eixos do material.</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-1.5 md:col-span-2">
                                    <div className="flex items-center gap-2">
                                        <div className="flex-1">
                                            <Select 
                                                value={formData.shape_id || ""} 
                                                onValueChange={(val) => {
                                                    const shape = shapes.find((s: unknown) => s.id === val);
                                                    if (shape) {
                                                        setFormData({
                                                            ...formData,
                                                            shape_id: shape.id,
                                                            label_width: shape.label_width,
                                                            label_height: shape.label_height,
                                                            label_length: shape.label_length,
                                                            order_sequence: shape.order_sequence
                                                        });
                                                    }
                                                }}
                                            >
                                                <SelectTrigger className="h-10 text-sm">
                                                    <SelectValue placeholder="Selecione a forma..." />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {shapes.map((s: unknown) => (
                                                        <SelectItem key={s.id} value={s.id}>
                                                            {s.name} <span className="text-muted-foreground text-xs ml-2">({s.label_length} x {s.label_width} x {s.label_height})</span>
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <Button 
                                            type="button" variant="outline" size="icon" 
                                            onClick={(e) => { e.preventDefault(); if(onManageShapes) onManageShapes(); }} 
                                            title="Gerenciar Formas Base" className="h-10 w-10 shrink-0"
                                        >
                                            <Settings2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            </div>
                            
                            <div className={`space-y-4 pt-2 ${!formData.shape_id ? 'opacity-50 pointer-events-none grayscale' : ''}`}>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div className="space-y-1.5">
                                        <Label className="text-[10px] font-bold uppercase text-muted-foreground">Label Largura</Label>
                                        <Input className="h-9 text-xs bg-muted" value={formData.label_width} readOnly disabled />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-[10px] font-bold uppercase text-muted-foreground">Label Altura</Label>
                                        <Input className="h-9 text-xs bg-muted" value={formData.label_height} readOnly disabled />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-[10px] font-bold uppercase text-muted-foreground">Label Comprimento</Label>
                                        <Input className="h-9 text-xs bg-muted" value={formData.label_length} readOnly disabled />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <div className="flex justify-between items-center">
                                        <Label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Sequência de Digitação (Herdado)</Label>
                                    </div>
                                    <div className="flex flex-col gap-2">
                                        {(formData.order_sequence || []).map((field, idx) => (
                                            <div key={idx} className="flex items-center gap-2 bg-muted/50 p-2 rounded-lg border shadow-sm">
                                                <span className="bg-muted text-muted-foreground w-5 h-5 rounded flex items-center justify-center text-[10px] font-bold shrink-0">{idx + 1}</span>
                                                <div className="flex-1">
                                                    <Input 
                                                        className="h-7 text-[10px] px-2 border-none shadow-none focus:ring-0 bg-transparent"
                                                        value={field === 'width' ? 'Largura' : field === 'height' ? 'Altura' : 'Comprimento'}
                                                        readOnly disabled
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                            
                            {!formData.shape_id && (
                                <div className="flex items-center justify-center p-8 text-muted-foreground text-xs italic bg-muted/5 rounded-lg border border-dashed">
                                    Selecione uma forma acima para visualizar a configuração.
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )
        },
        {
            label: 'Estoque',
            shortLabel: 'Físico',
            icon: <Box className="h-4 w-4" />,
            content: (
                <div className="space-y-6">
                    <div className="space-y-4">
                        <PanelHeader title="Configuração de Estoque" icon={Settings2} className="mb-4" />
                        <div className="bg-blue-50/50 p-6 rounded-xl space-y-4 border border-blue-100">
                            <div className="flex items-start gap-3 mb-2">
                                <div className="bg-blue-100 p-2 rounded-lg text-blue-600 mt-1">
                                    <Settings2 className="h-5 w-5" />
                                </div>
                                <div>
                                    <Label className="text-base font-bold text-blue-900">Estratégia Principal</Label>
                                    <p className="text-xs text-blue-600/80 mt-1 leading-relaxed">
                                        Defina como este produto é controlado fisicamente. Esta será a base para todas as operações (Venda, Logística, etc).
                                    </p>
                                </div>
                            </div>
                            
                            <div className="grid grid-cols-1 gap-4 pt-2">
                                <Select 
                                    value={formData.default_stock_strategy} 
                                    onValueChange={(v) => setFormData(prev => ({ ...prev, default_stock_strategy: v }))}
                                >
                                    <SelectTrigger className="h-11 text-sm bg-background border-blue-200 font-medium">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="dimensional">Dimensional (M³/Linear - Padrão)</SelectItem>
                                        <SelectItem value="unitary">Unitário (Peça Fixa)</SelectItem>
                                    </SelectContent>
                                </Select>

                                <div className="text-[10px] text-muted-foreground space-y-1 bg-background/50 p-2 rounded border border-blue-100">
                                    <p><strong>Diferença de Conceitos:</strong></p>
                                    <ul className="list-disc pl-3 space-y-1">
                                        <li><strong>Definição (Step 1):</strong> O que é o produto fisicamente (Tábua, Ripa) e quais eixos ele tem.</li>
                                        <li><strong>Estoque (Aqui):</strong> Como a empresa <em>controla</em> internamente (M³, Peça).</li>
                                        <li><strong>Venda (Step 3):</strong> Como o cliente <em>compra</em> (Dúzia, Metro, Peça).</li>
                                        <li><strong>Logística (Step 4):</strong> Peso e volume para transporte (Kg, M³).</li>
                                    </ul>
                                </div>

                                {formData.default_stock_strategy === 'dimensional' && (
                                    <div className="grid grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2 pt-4 border-t border-blue-200">
                                        <div className="space-y-1.5">
                                            <Label className="text-[10px] uppercase font-bold text-blue-800">Schema de Estoque</Label>
                                            <Select 
                                                value={formData.default_stock_schema_id || ""} 
                                                onValueChange={(v) => setFormData(prev => ({ ...prev, default_stock_schema_id: v }))}
                                            >
                                                <SelectTrigger className="h-9 text-xs bg-background">
                                                    <SelectValue placeholder="Selecione o Schema..." />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {schemas.map((s: unknown) => (
                                                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <p className="text-[9px] text-blue-600/70">Geralmente é a própria regra sendo criada.</p>
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label className="text-[10px] uppercase font-bold text-blue-800">UN Padrao Estoque</Label>
                                            <Select 
                                                value={formData.default_stock_uom_code || ""} 
                                                onValueChange={(v) => setFormData(prev => ({ ...prev, default_stock_uom_code: v }))}
                                            >
                                                <SelectTrigger className="h-9 text-xs bg-background">
                                                    <SelectValue placeholder="UN..." />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {units.map((u: unknown) => (
                                                        <SelectItem key={u.code} value={u.code}>{u.code}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                        
                        <div className="bg-amber-50 border border-amber-100 p-4 rounded-lg flex gap-3 text-amber-800 text-xs">
                            <Info className="w-4 h-4 mt-0.5 shrink-0" />
                            <p><strong>Nota:</strong> A Venda copiará esta configuração por padrão, mas poderá ser alterada manualmente no cadastro do produto se necessário.</p>
                        </div>
                    </div>
                </div>
            )
        },
        {
            label: 'Venda & UN',
            shortLabel: 'Comercial',
            icon: <ShoppingBag className="h-4 w-4" />,
            content: (
                <div className="space-y-6">
                    <div>
                        <PanelHeader title="Configuração Comercial (Venda)" icon={ShoppingBag} className="mb-4" />
                        <div className="space-y-4 pt-2">
                            <div className="p-4 bg-muted/20 rounded-xl border border-dashed">
                                <Label className="uppercase text-[10px] font-bold tracking-wider text-muted-foreground flex items-center gap-1.5 mb-3">
                                    Unidades Permitidas para Venda
                                </Label>
                                <p className="text-[10px] text-muted-foreground mb-4 leading-relaxed">
                                    Selecione quais unidades de medida (Ex: UN, M2, M3) o usuário poderá escolher
                                    ao vender produtos com esta regra dimensional. Se deixar vazio, todas as unidades serão permitidas.
                                </p>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button variant="outline" role="combobox" className="w-full justify-between h-9 text-xs bg-background">
                                            {formData.allowed_units.length > 0 
                                                ? `${formData.allowed_units.length} unidades selecionadas` 
                                                : "Todas as unidades permitidas (Padrão)"}
                                            <ChevronDown className="ml-2 h-3 w-3 opacity-50" />
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-[400px] p-0" align="start">
                                        <Command>
                                            <CommandInput placeholder="Buscar unidade..." />
                                            <CommandList>
                                                <CommandEmpty>Nenhuma unidade.</CommandEmpty>
                                                <CommandGroup>
                                                    {units.map((unit: unknown) => {
                                                        const isSelected = formData.allowed_units.includes(unit.code);
                                                        return (
                                                            <CommandItem
                                                                key={unit.code}
                                                                value={unit.code + ' ' + unit.label}
                                                                onSelect={() => {
                                                                    setFormData(prev => {
                                                                        const newUnits = isSelected 
                                                                            ? prev.allowed_units.filter(u => u !== unit.code)
                                                                            : [...prev.allowed_units, unit.code];
                                                                        return { ...prev, allowed_units: newUnits };
                                                                    });
                                                                }}
                                                            >
                                                                <div className={`mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-primary ${isSelected ? "bg-primary text-primary-foreground" : "opacity-50 [&_svg]:invisible"}`}>
                                                                    <Check className="h-3 w-3" />
                                                                </div>
                                                                <span>{unit.code} - {unit.label}</span>
                                                            </CommandItem>
                                                        );
                                                    })}
                                                </CommandGroup>
                                            </CommandList>
                                        </Command>
                                    </PopoverContent>
                                </Popover>
                                {formData.allowed_units.length > 0 && (
                                    <div className="flex flex-wrap gap-1 mt-3">
                                        {formData.allowed_units.map(u => (
                                            <Badge key={u} variant="secondary" className="h-6 px-2 text-[10px] gap-1 animate-in zoom-in-50 bg-background border shadow-sm">
                                                {u}
                                                <X className="h-3 w-3 cursor-pointer hover:text-destructive" onClick={() => setFormData(prev => ({...prev, allowed_units: prev.allowed_units.filter(x => x !== u)}))} />
                                            </Badge>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )
        },
        {
            label: 'Logística',
            shortLabel: 'Transp.',
            icon: <Truck className="h-4 w-4" />,
            content: (
                <div className="space-y-6">
                    <div className="space-y-4">
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <PanelHeader 
                                    title="Perfil Logístico" 
                                    icon={Truck} 
                                    actions={
                                        <Button 
                                            variant="outline" size="sm" 
                                            className="h-7 text-[10px] rounded-full px-3 hover:bg-primary/5 hover:text-primary transition-colors bg-background"
                                            onClick={() => setFormData(prev => ({
                                                ...prev,
                                                default_logistics_profile: [...prev.default_logistics_profile, { metric: 'WEIGHT', schemaId: 'general', uomCode: '' }]
                                            }))}
                                        >
                                            <Plus className="h-3 w-3 mr-1" /> Add Métrica
                                        </Button>
                                    } 
                                    className="mb-2"
                                />
                                <p className="text-[10px] text-muted-foreground px-6 pb-4">Métricas para cálculo de frete.</p>
                            </div>
                            
                            <div className="space-y-2">
                                {formData.default_logistics_profile.length === 0 && (
                                    <div className="text-center p-6 border border-dashed rounded-xl bg-muted/5 transition-all hover:bg-muted/10">
                                        <p className="text-xs text-muted-foreground font-medium">Nenhuma métrica logística cadastrada.</p>
                                        <p className="text-[10px] text-muted-foreground/60 mt-1">O produto não terá cálculo de peso/volume automático.</p>
                                    </div>
                                )}
                                {formData.default_logistics_profile.map((item, idx) => (
                                    <div key={idx} className="flex gap-2 items-end border p-3 rounded-xl bg-card shadow-sm animate-in fade-in slide-in-from-bottom-2">
                                        <div className="space-y-1 w-[90px]">
                                            <Label className="text-[9px] font-bold text-muted-foreground uppercase">Tipo</Label>
                                            <Select 
                                                value={item.metric} 
                                                onValueChange={(v) => {
                                                    const newProfile = [...formData.default_logistics_profile];
                                                    newProfile[idx].metric = v;
                                                    setFormData(prev => ({ ...prev, default_logistics_profile: newProfile }));
                                                }}
                                            >
                                                <SelectTrigger className="h-7 text-[10px] bg-background"><SelectValue /></SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="WEIGHT">Peso</SelectItem>
                                                    <SelectItem value="VOLUME">Volume</SelectItem>
                                                    <SelectItem value="OTHER">Outro</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="flex-1 space-y-1">
                                            <Label className="text-[9px] font-bold text-muted-foreground uppercase">Regra & Unidade</Label>
                                            <div className="flex gap-1">
                                                <Select 
                                                    value={item.schemaId || "general"} 
                                                    onValueChange={(v) => {
                                                        const newProfile = [...formData.default_logistics_profile];
                                                        newProfile[idx].schemaId = v;
                                                        setFormData(prev => ({ ...prev, default_logistics_profile: newProfile }));
                                                    }}
                                                >
                                                    <SelectTrigger className="h-7 text-[10px] flex-1 text-muted-foreground bg-background"><SelectValue /></SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="general">Geral</SelectItem>
                                                        {schemas.map((s: unknown) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                                                    </SelectContent>
                                                </Select>
                                                <Select 
                                                    value={item.uomCode} 
                                                    onValueChange={(v) => {
                                                        const newProfile = [...formData.default_logistics_profile];
                                                        newProfile[idx].uomCode = v;
                                                        setFormData(prev => ({ ...prev, default_logistics_profile: newProfile }));
                                                    }}
                                                >
                                                    <SelectTrigger className="h-7 text-[10px] w-[70px] bg-background"><SelectValue /></SelectTrigger>
                                                    <SelectContent>
                                                        {units.map((u: unknown) => <SelectItem key={u.code} value={u.code}>{u.code}</SelectItem>)}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        </div>
                                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:bg-destructive/10 rounded-full transition-colors bg-background border border-transparent hover:border-destructive/20" onClick={() => {
                                            const newProfile = formData.default_logistics_profile.filter((_, i) => i !== idx);
                                            setFormData(prev => ({ ...prev, default_logistics_profile: newProfile }));
                                        }}>
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )
        }
    ];

    const renderSchemaCell = (colId: string, schema: unknown) => {
        switch (colId) {
            case 'name':
                return (
                    <span className="font-bold text-xs uppercase tracking-wider text-primary">
                        {schema.name}
                    </span>
                );
            case 'config':
                return (
                    <div className="flex gap-2">
                        {schema.order_sequence.map((field: string, idx: number) => (
                            <Badge key={field} variant="outline" className="text-[10px] font-normal border-muted-foreground/30 text-muted-foreground">
                                {idx + 1}. {field === 'width' ? schema.label_width : field === 'height' ? schema.label_height : schema.label_length}
                            </Badge>
                        ))}
                    </div>
                );
            case 'units':
                return (
                    <div className="flex flex-wrap gap-1">
                        {schema.allowed_units && schema.allowed_units.length > 0 ? (
                            schema.allowed_units.map((au: unknown) => (
                                <Badge key={au.uom_code} variant="secondary" className="text-[9px] px-1 h-5">
                                    {au.uom_code}
                                </Badge>
                            ))
                        ) : (
                            <span className="text-[10px] text-muted-foreground italic">Todas</span>
                        )}
                    </div>
                );
            case 'status':
                return schema.is_active ? (
                    <Badge className="bg-green-500/10 text-green-600 hover:bg-green-500/20 border-green-500/20 text-[9px] font-bold uppercase py-0 h-5">Ativo</Badge>
                ) : (
                    <Badge variant="destructive" className="text-[9px] h-5 px-1">Inativo</Badge>
                );
            default:
                return null;
        }
    };

    return (
        <div className="h-full flex-1 min-h-0 bg-background rounded-tr-xl rounded-b-xl border border-t-0 p-4">
            <CRUDManager
                title="Regras Dimensionais"
                description="Defina os esquemas de medidas usados pelos produtos, configurando os eixos de medição."
                items={schemas}
                isLoading={isLoading}
                columns={SCHEMA_COLUMNS}
                renderCell={renderSchemaCell}
                searchConfig={{ key: 'name', placeholder: 'Buscar regra dimensional...' }}
                createModal={{
                    title: "Nova Regra Dimensional",
                    size: "lg",
                    content: (
                        <div key={`create-step-${schemaFormStep}-${schemaFormDirection}`} className="space-y-0">
                            {(() => {
                                const steps = buildSteps();
                                return (
                                    <>
                                        {/* Step Indicator */}
                                        <div className="w-full bg-muted/5 border-b py-4 -mx-6 px-6">
                                            <div className="max-w-md mx-auto relative px-4">
                                                <div className="absolute top-4 left-4 right-4 h-0.5 bg-muted-foreground/20 -z-10" />
                                                <div className="flex items-center justify-between">
                                                    {steps.map((_, idx) => {
                                                        const stepNum = idx + 1;
                                                        const isActive = stepNum === schemaFormStep;
                                                        const isCompleted = stepNum < schemaFormStep;
                                                        return (
                                                            <div key={stepNum} className="flex flex-col items-center gap-1">
                                                                <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-sm font-bold bg-background transition-all duration-300 ${
                                                                    isActive ? 'bg-primary border-primary text-primary-foreground scale-110 shadow-md ring-4 ring-primary/10' : ''
                                                                } ${
                                                                    isCompleted ? 'bg-primary border-primary text-primary-foreground' : ''
                                                                } ${
                                                                    !isActive && !isCompleted ? 'border-muted-foreground/30 text-muted-foreground' : ''
                                                                }`}>
                                                                    {isCompleted ? <Check className="h-4 w-4" /> : stepNum}
                                                                </div>
                                                                <span className="text-[9px] uppercase font-bold tracking-wider text-muted-foreground text-center">{steps[idx].shortLabel}</span>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </div>
                                        {/* Step Content */}
                                        <div className={`animate-in fade-in duration-300 ${schemaFormDirection === 'forward' ? 'slide-in-from-right-4' : 'slide-in-from-left-4'}`}>
                                            {steps[schemaFormStep - 1].content}
                                        </div>
                                        {/* Step Navigation */}
                                        <div className="flex gap-2 pt-4 border-t -mx-6 px-6">
                                            <Button variant="ghost" onClick={() => {
                                                if (schemaFormStep > 1) {
                                                    setSchemaFormDirection('backward');
                                                    setSchemaFormStep(schemaFormStep - 1);
                                                }
                                            }} disabled={schemaFormStep === 1}>
                                                Voltar
                                            </Button>
                                            <div className="flex-1" />
                                            {schemaFormStep < steps.length ? (
                                                <Button onClick={async () => {
                                                    const valid = await steps[schemaFormStep - 1].isValid();
                                                    if (valid) {
                                                        setSchemaFormDirection('forward');
                                                        setSchemaFormStep(schemaFormStep + 1);
                                                    }
                                                }}>
                                                    Próximo
                                                </Button>
                                            ) : null}
                                        </div>
                                    </>
                                );
                            })()}
                        </div>
                    ),
                    onSubmit: () => {
                        setSchemaFormStep(1);
                        saveMutation.mutate({ values: formData });
                    },
                    isLoading: saveMutation.isPending,
                    submitLabel: 'Criar Regra'
                }}
                editModal={{
                    getTitle: (item) => `Editar Regra: ${item.name}`,
                    size: "lg",
                    getContent: (item) => {
                        setFormData({
                            name: item.name,
                            shape_id: item.shape_id || null,
                            label_width: item.shape?.label_width || item.label_width,
                            label_height: item.shape?.label_height || item.label_height,
                            label_length: item.shape?.label_length || item.label_length,
                            order_sequence: item.shape?.order_sequence || item.order_sequence,
                            allowed_units: item.allowed_units?.map((u: unknown) => u.uom_code) || [],
                            is_active: item.is_active ?? true,
                            default_stock_strategy: item.default_stock_strategy || 'dimensional',
                            default_stock_schema_id: item.default_stock_schema_id || null,
                            default_stock_uom_code: item.default_stock_uom_code || null,
                            default_logistics_profile: item.default_logistics_profile || [],
                            is_wood_schema: item.is_wood_schema ?? false
                        });
                        setSchemaFormStep(1);
                        return (
                            <div key={`edit-step-${schemaFormStep}-${schemaFormDirection}`} className="space-y-0">
                                {(() => {
                                    const steps = buildSteps();
                                    return (
                                        <>
                                            {/* Step Indicator */}
                                            <div className="w-full bg-muted/5 border-b py-4 -mx-6 px-6">
                                                <div className="max-w-md mx-auto relative px-4">
                                                    <div className="absolute top-4 left-4 right-4 h-0.5 bg-muted-foreground/20 -z-10" />
                                                    <div className="flex items-center justify-between">
                                                        {steps.map((_, idx) => {
                                                            const stepNum = idx + 1;
                                                            const isActive = stepNum === schemaFormStep;
                                                            const isCompleted = stepNum < schemaFormStep;
                                                            return (
                                                                <div key={stepNum} className="flex flex-col items-center gap-1">
                                                                    <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-sm font-bold bg-background transition-all duration-300 ${
                                                                        isActive ? 'bg-primary border-primary text-primary-foreground scale-110 shadow-md ring-4 ring-primary/10' : ''
                                                                    } ${
                                                                        isCompleted ? 'bg-primary border-primary text-primary-foreground' : ''
                                                                    } ${
                                                                        !isActive && !isCompleted ? 'border-muted-foreground/30 text-muted-foreground' : ''
                                                                    }`}>
                                                                        {isCompleted ? <Check className="h-4 w-4" /> : stepNum}
                                                                    </div>
                                                                    <span className="text-[9px] uppercase font-bold tracking-wider text-muted-foreground text-center">{steps[idx].shortLabel}</span>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            </div>
                                            {/* Step Content */}
                                            <div className={`animate-in fade-in duration-300 ${schemaFormDirection === 'forward' ? 'slide-in-from-right-4' : 'slide-in-from-left-4'}`}>
                                                {steps[schemaFormStep - 1].content}
                                            </div>
                                            {/* Step Navigation */}
                                            <div className="flex gap-2 pt-4 border-t -mx-6 px-6">
                                                <Button variant="ghost" onClick={() => {
                                                    if (schemaFormStep > 1) {
                                                        setSchemaFormDirection('backward');
                                                        setSchemaFormStep(schemaFormStep - 1);
                                                    }
                                                }} disabled={schemaFormStep === 1}>
                                                    Voltar
                                                </Button>
                                                <div className="flex-1" />
                                                {schemaFormStep < steps.length ? (
                                                    <Button onClick={async () => {
                                                        const valid = await steps[schemaFormStep - 1].isValid();
                                                        if (valid) {
                                                            setSchemaFormDirection('forward');
                                                            setSchemaFormStep(schemaFormStep + 1);
                                                        }
                                                    }}>
                                                        Próximo
                                                    </Button>
                                                ) : null}
                                            </div>
                                        </>
                                    );
                                })()}
                            </div>
                        );
                    },
                    onSubmit: (item) => {
                        setSchemaFormStep(1);
                        saveMutation.mutate({ id: item.id, values: formData });
                    },
                    isLoading: saveMutation.isPending,
                    submitLabel: 'Salvar Alterações'
                }}
                deleteConfig={{
                    entityType: "regra dimensional",
                    getName: (item) => item.name,
                    onDelete: (item) => deleteMutation.mutate(item.id),
                    isLoading: deleteMutation.isPending,
                    warningMessage: "Excluir esta regra? Categorias que a utilizam voltarão para o padrão Geral."
                }}
            />
        </div>
    );
});

DimensionSchemaDesigner.displayName = "DimensionSchemaDesigner";
