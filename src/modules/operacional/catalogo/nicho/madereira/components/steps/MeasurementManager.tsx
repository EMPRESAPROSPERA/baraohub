import React from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Label } from "@/core/ui/library/label";
import { Input } from "@/core/ui/library/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Button } from "@/core/ui/library/button";
import { Checkbox } from "@/core/ui/library/checkbox";
import { Box, Info, Plus, Trash2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { Badge } from "@/core/ui/library/badge";
import { RotateCcw } from "lucide-react";
import { Alert, AlertDescription } from "@/core/ui/library/alert";

// Helper type for the Logistics Profile from DB
interface LogisticsProfileItem { 
    metric: 'WEIGHT' | 'VOLUME' | 'OTHER'; 
    schemaId: string; 
    uomCode: string; 
}

export interface MeasurementItem {
    role: 'PRICING' | 'STOCK' | 'LOGISTICS';
    metric: 'DEFAULT' | 'WEIGHT' | 'VOLUME' | 'OTHER';
    schemaId: string;
    uomCode: string;
    dim1?: number | null;
    dim2?: number | null;
    dim3?: number | null;
}

interface MeasurementManagerProps {
    value: MeasurementItem[];
    onChange: (val: MeasurementItem[]) => void;
    companyId: string;
    categoryId?: string;
    allUnits: unknown[]; // { code, label, type }
    categoryRestrictedUnits: string[];
    schemaRestrictedUnits: string[]; // Pricing Schema Restrictions from Category
    pricingTouched?: boolean;
    logisticsTouched?: boolean;
    onPricingTouchedChange?: (touched: boolean) => void;
    onLogisticsTouchedChange?: (touched: boolean) => void;
}

export const MeasurementManager = ({ 
    value = [], 
    onChange, 
    companyId, 
    categoryId, 
    allUnits = [],
    categoryRestrictedUnits = [],
    schemaRestrictedUnits = [],
    pricingTouched,
    logisticsTouched,
    onPricingTouchedChange,
    onLogisticsTouchedChange
}: MeasurementManagerProps) => {

    // --- State & Init ---
    const [internalPricingTouched, setInternalPricingTouched] = React.useState(false);
    const [internalLogisticsTouched, setInternalLogisticsTouched] = React.useState(false);
    
    const isPricingTouched = pricingTouched !== undefined ? pricingTouched : internalPricingTouched;
    const isLogisticsTouched = logisticsTouched !== undefined ? logisticsTouched : internalLogisticsTouched;

    const setIsPricingTouched = (val: boolean) => {
        setInternalPricingTouched(val);
        onPricingTouchedChange?.(val);
    };

    const setIsLogisticsTouched = (val: boolean) => {
        setInternalLogisticsTouched(val);
        onLogisticsTouchedChange?.(val);
    };
    
    // Init with STOCK as primary
    React.useEffect(() => {
        if (value.length === 0) {
            onChange([{
                role: 'STOCK',
                metric: 'DEFAULT',
                schemaId: 'general',
                uomCode: '',
                dim1: null, dim2: null, dim3: null
            }]);
        }
    }, [value.length]);

    // --- Queries ---
    const { data: schemas = [] } = useQuery({
        queryKey: ['dimension-schemas-full', companyId],
        queryFn: async () => {
            const [schemasRes, unitsRes] = await Promise.all([
                supabase.from(TABLES.CATALOG_DIMENSION_SCHEMAS).select('*').eq('hub_company_id', companyId).eq('is_active', true),
                supabase.from(TABLES.CATALOG_DIMENSION_SCHEMA_ALLOWED_UNITS).select('*').eq('hub_company_id', companyId)
            ]);

            if (schemasRes.error) throw schemasRes.error;
            if (unitsRes.error) throw unitsRes.error;

            // Merge
            return (schemasRes.data || []).map(s => ({
                ...s,
                allowed_units: (unitsRes.data || []).filter((u: unknown) => u.schema_id === s.id)
            }));
        },
        enabled: !!companyId
    });

    // --- Helper: Filter Units per Role/Item ---
    const getAvailableUnits = (role: string, item: MeasurementItem) => {
        // 1. Base Pool: All Units
        let available = [...allUnits];

        // 2. PRICING Specific Restrictions (Category + Category's Schema)
        if (role === 'PRICING') {
            // Must strictly follow Category restrictions if any
            if (categoryRestrictedUnits.length > 0) {
                available = available.filter(u => categoryRestrictedUnits.includes(u.code));
            }
            // OBS: We removed schemaRestrictedUnits here because we should respect the SELECTED schema for the item,
            // not force the Category's default schema restrictions if the user explicitly changes the schema.
            // The filtering by 'item.schemaId' (Step 3) handles this correctly.
        } 
        
        // 3. Schema Based Restrictions (For ANY role, based on selected Schema)
        // If the user selected a specific schema for this row (e.g. Stock = Volume), 
        // they should only see units allowed by that schema.
        if (item.schemaId && item.schemaId !== 'general') {
            const selectedSchema = schemas.find(s => s.id === item.schemaId);
            if (selectedSchema && selectedSchema.allowed_units && selectedSchema.allowed_units.length > 0) {
                const schemaAllowed = selectedSchema.allowed_units.map((au:unknown) => au.uom_code);
                available = available.filter(u => schemaAllowed.includes(u.code));
            }
        }

        return available.map(u => ({ value: u.code, label: `${u.label} (${u.code})` }));
    };

    // ... (rest of helper functions: getMeasurement, updateMeasurement, add/remove) ...
    const getMeasurement = (role: string, metric: string = 'DEFAULT') => {
        return value.find(m => m.role === role && m.metric === metric);
    }

    const updateMeasurement = (role: string, metric: string, updates: Partial<MeasurementItem>) => {
        // Mark as touched if user manually updates derived fields
        if (role === 'PRICING') setIsPricingTouched(true);
        if (role === 'LOGISTICS') setIsLogisticsTouched(true);

        const newValue = value.map(m => {
            if (m.role === role && m.metric === metric) {
                return { ...m, ...updates };
            }
            return m;
        });
        onChange(newValue);
    };

    const addLogisticsMeasurement = () => {
        onChange([...value, {
            role: 'LOGISTICS',
            metric: 'WEIGHT', // Default
            schemaId: 'general',
            uomCode: '',
        }]);
    }

    const removeMeasurement = (role: string, metric: string) => {
        onChange(value.filter(m => !(m.role === role && m.metric === metric)));
    }

    const renderMeasurementForm = (role: string, metric: string, label: string) => {
        const item = getMeasurement(role, metric);
        if (!item) return null; 

        const selectedSchema = schemas.find(s => s.id === item.schemaId) || { name: 'Geral', order_sequence: [] };
        const axisCount = item.schemaId === 'general' ? 0 : (selectedSchema.order_sequence?.length || 0);

        const rowUnits = getAvailableUnits(role, item);

        return (
            <div className="space-y-4 border p-4 rounded-md bg-muted/20">
                <div className="flex justify-between items-center">
                    <h4 className="font-medium text-sm text-foreground flex items-center gap-2">
                        {role === 'LOGISTICS' && <Box className="w-4 h-4" />}
                        {label}
                        {role === 'LOGISTICS' && (
                             <Select 
                                value={item.metric} 
                                onValueChange={(v) => updateMeasurement(role, metric, { metric: v as unknown })}
                             >
                                <SelectTrigger className="h-7 text-xs w-[120px] ml-2">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="WEIGHT">Peso</SelectItem>
                                    <SelectItem value="VOLUME">Volume</SelectItem>
                                    <SelectItem value="OTHER">Outro/Caixa</SelectItem>
                                </SelectContent>
                             </Select>
                        )}
                    </h4>
                    {role === 'LOGISTICS' && (
                        <Button variant="ghost" size="icon" onClick={() => removeMeasurement(role, metric)}>
                            <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                    )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                    {/* Schema Selection */}
                    <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Padrão Dimensional</Label>
                        <Select 
                            value={item.schemaId} 
                            onValueChange={(v) => updateMeasurement(role, metric, { schemaId: v, dim1: null, dim2: null, dim3: null, uomCode: '' })}
                        >
                            <SelectTrigger className="h-9 bg-background"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="general">Geral / Unitário</SelectItem>
                                {schemas.map(s => (
                                    <SelectItem key={s.id} value={s.id}>{s.name} ({s.order_sequence?.join(' x ')})</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Unit Selection - DYNAMIC FILTERING */}
                    <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Unidade</Label>
                        <Select 
                            value={item.uomCode} 
                            onValueChange={(v) => updateMeasurement(role, metric, { uomCode: v })}
                        >
                            <SelectTrigger className="h-9 bg-background"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                {rowUnits.map(u => (
                                    <SelectItem key={u.value} value={u.value}>{u.label}</SelectItem>
                                ))}
                                {rowUnits.length === 0 && <span className="p-2 text-xs text-muted-foreground">Nenhuma unidade compatível</span>}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {/* Dimensions Inputs */}
                {axisCount > 0 && (
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t mt-2">
                         {selectedSchema.order_sequence.map((axisName: string, idx: number) => (
                             <div key={idx} className="space-y-1">
                                 <Label className="text-xs capitalize">{axisName}</Label>
                                 <div className="relative">
                                    <Input 
                                        type="number" 
                                        className="h-8 bg-background pr-6"
                                        value={(item as unknown)[`dim${idx+1}`] || ''}
                                        onChange={(e) => updateMeasurement(role, metric, { [`dim${idx+1}`]: Number(e.target.value) })}
                                    />
                                    <span className="absolute right-2 top-2 text-xs text-muted-foreground">mm</span>
                                 </div>
                             </div>
                         ))}
                    </div>
                )}
            </div>
        )
    };

    // --- Validation / Sync Check ---
    // --- Validation / Sync Check ---
    const stock = getMeasurement('STOCK');
    const pricing = getMeasurement('PRICING');
    const logistics = value.filter(m => m.role === 'LOGISTICS');

    // --- Automation Logic (Stock Driven) ---
    // Change: When STOCK Schema changes, suggest PRICING and LOGISTICS
    React.useEffect(() => {
        if (!stock?.schemaId) return;
        
        const selectedSchema = schemas.find(s => s.id === stock.schemaId);
        if (!selectedSchema) return;

        let newValue = [...value];
        let hasChanges = false;

        // 1. Auto PRICING (If not touched)
        // If Pricing doesn't exist or hasn't been touched, set it to match Stock (Simple default)
        // Or if we had a more complex "Default Pricing Strategy" in the schema, we'd use it here.
        // For now, let's assume Pricing defaults to Schema=General/Unitary if Stock is Dimension, 
        // OR Pricing = Stock if Stock is Unitary.
        // BUT, usually Pricing follows Stock unless specified.
        if (!pricing && !isPricingTouched) {
             // Create Pricing defaulting to Stock's schema/uom
             newValue.push({
                role: 'PRICING',
                metric: 'DEFAULT',
                schemaId: stock.schemaId,
                uomCode: stock.uomCode,
                dim1: stock.dim1, dim2:stock.dim2, dim3: stock.dim3
             });
             hasChanges = true;
        } else if (pricing && !isPricingTouched) {
             // Update existing pricing to match stock (Mirroring)
             // Only if we want to enforce mirroring until touched.
             // Let's implement a soft mirror: if stock changes, pricing updates IF pricing was equal to stock previously?
             // Simpler: Just rely on "isPricingTouched".
             
             // Check if we should update pricing
             if (pricing.schemaId !== stock.schemaId || pricing.uomCode !== stock.uomCode) {
                 newValue = newValue.map(m => m.role === 'PRICING' ? { 
                     ...m, 
                     schemaId: stock.schemaId, 
                     uomCode: stock.uomCode,
                     dim1: stock.dim1, dim2: stock.dim2, dim3: stock.dim3 
                    } : m);
                 hasChanges = true;
             }
        }

        // 2. Auto LOGISTICS (Based on Stock Schema's profile)
        if (!isLogisticsTouched) {
            const profile = (selectedSchema.default_logistics_profile as LogisticsProfileItem[]) || [];
            
            // Check if current logistics match the profile
            // Simplification: Re-generate logistics if not touched
            const newLogistics = profile.map(p => ({
                role: 'LOGISTICS',
                metric: p.metric,
                schemaId: p.schemaId || 'general',
                uomCode: p.uomCode || '',
                dim1: null, dim2: null, dim3: null
            })) as MeasurementItem[];

            // Remove old logistics and add new
            const nonLogistics = newValue.filter(m => m.role !== 'LOGISTICS');
            
            // Basic diff check to avoid loop
            const currentLogistics = newValue.filter(m => m.role === 'LOGISTICS');
            const isDiff = JSON.stringify(currentLogistics) !== JSON.stringify(newLogistics);

            if (isDiff) {
                newValue = [...nonLogistics, ...newLogistics];
                hasChanges = true;
            }
        }

        // Dispatch
        if (hasChanges) {
            onChange(newValue);
        }

    }, [stock?.schemaId, stock?.uomCode, schemas, isPricingTouched, isLogisticsTouched]); // Dependencies updated

    
    // Restore Defaults Handlers
    const restorePricingDefaults = () => {
        setIsPricingTouched(false);
        // Effect will pick up in next render because isPricingTouched becomes false
        // But we might need to trigger update if stock hasn't changed.
        if (!stock) return;
        
        // Force update to match stock
        const newValue = value.filter(m => m.role !== 'PRICING');
        newValue.push({
            role: 'PRICING',
            metric: 'DEFAULT',
            schemaId: stock.schemaId,
            uomCode: stock.uomCode,
            dim1: stock.dim1, dim2: stock.dim2, dim3: stock.dim3
        });
        onChange(newValue);
    };

    const restoreLogisticsDefaults = () => {
        setIsLogisticsTouched(false);
        if (!stock?.schemaId) return;
        const selectedSchema = schemas.find(s => s.id === stock.schemaId);
        if(!selectedSchema) return;

        const profile = (selectedSchema.default_logistics_profile as LogisticsProfileItem[]) || [];
        const newValue = value.filter(m => m.role !== 'LOGISTICS');
        profile.forEach(p => {
             newValue.push({
                role: 'LOGISTICS',
                metric: p.metric,
                schemaId: p.schemaId || 'general',
                uomCode: p.uomCode || '',
                dim1: null, dim2: null, dim3: null
            });
        });
        onChange(newValue);
    };

    return (
        <div className="w-full space-y-4">
             <Tabs defaultValue="STOCK" className="w-full">
                <TabsList className="grid w-full grid-cols-3 mb-4">
                    <TabsTrigger value="STOCK" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                        1. Estoque (Principal)
                    </TabsTrigger>
                    <TabsTrigger value="PRICING">
                        2. Venda
                    </TabsTrigger>
                    <TabsTrigger value="LOGISTICS">
                        3. Logística
                    </TabsTrigger>
                </TabsList>

                {/* --- STOCK (ESTOQUE - MANDATORY) --- */}
                <TabsContent value="STOCK" className="space-y-4 animate-in fade-in slide-in-from-top-2">
                     <div className="border rounded-lg p-4 bg-background border-primary/20">
                        <div className="flex items-center gap-2 mb-4">
                            <div className="flex flex-col">
                                <Label className="text-sm font-bold">Definição de Estoque</Label>
                                <span className="text-[10px] text-muted-foreground">Como este produto é armazenado e controlado fisicamente?</span>
                            </div>
                        </div>
                        {renderMeasurementForm('STOCK', 'DEFAULT', 'Controle de Estoque')}
                    </div>
                </TabsContent>

                {/* --- PRICING (VENDA - DERIVED/OPTIONAL) --- */}
                <TabsContent value="PRICING" className="space-y-4 animate-in fade-in slide-in-from-top-2">
                    <div className="border rounded-lg p-4 bg-background">
                         <div className="flex items-center justify-between mb-2">
                            <div className="flex flex-col">
                                <Label className="text-sm font-bold">Unidade de Venda</Label>
                                <span className="text-[10px] text-muted-foreground">Como o cliente compra? (Se vazio, usa Estoque)</span>
                            </div>
                            {isPricingTouched && (
                                <Button variant="ghost" size="sm" className="h-6 text-xs gap-1" onClick={() => restorePricingDefaults()}>
                                    <RotateCcw className="h-3 w-3" /> Restaurar Padrão
                                </Button>
                            )}
                        </div>
                         
                        {pricing ? (
                             renderMeasurementForm('PRICING', 'DEFAULT', 'Venda')
                        ) : (
                             <div className="p-4 text-center text-sm text-muted-foreground border border-dashed rounded bg-muted/10">
                                 <p>Venda igual ao Estoque.</p>
                                 <Button variant="link" onClick={() => {
                                     // Create Pricing Clone
                                     setIsPricingTouched(true);
                                     if(stock) {
                                        onChange([...value, {
                                            role: 'PRICING',
                                            metric: 'DEFAULT',
                                            schemaId: stock.schemaId,
                                            uomCode: stock.uomCode,
                                            dim1: stock.dim1, dim2: stock.dim2, dim3: stock.dim3
                                        }]);
                                     }
                                 }}>Personalizar Venda</Button>
                             </div>
                        )}
                    </div>
                </TabsContent>

                {/* --- LOGISTICS (LOGÍSTICA - AUTOMATED) --- */}
                <TabsContent value="LOGISTICS" className="space-y-4 animate-in fade-in slide-in-from-top-2">
                    <div className={`border rounded-lg p-4 transition-all ${logistics.length > 0 ? 'bg-background' : 'bg-muted/10 border-dashed'}`}>
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex flex-col">
                                <Label className="font-bold flex items-center gap-2">
                                    Perfil Logístico
                                </Label>
                                <span className="text-[10px] text-muted-foreground">Peso e Volume para frete.</span>
                            </div>
                             {isLogisticsTouched && (
                                <Button variant="ghost" size="sm" className="h-6 text-xs gap-1" onClick={() => restoreLogisticsDefaults()}>
                                    <RotateCcw className="h-3 w-3" /> Restaurar Padrão
                                </Button>
                            )}
                        </div>

                        {logistics.length > 0 ? (
                            <div className="space-y-4">
                                {logistics.map((l, idx) => (
                                    <div key={`${l.role}-${l.metric}-${idx}`}>
                                        {renderMeasurementForm('LOGISTICS', l.metric, `Métrica Logística ${idx + 1}`)}
                                    </div>
                                ))}
                                 <Button variant="outline" size="sm" onClick={() => { setIsLogisticsTouched(true); addLogisticsMeasurement(); }} className="w-full border-dashed h-8 gap-1 text-xs">
                                    <Plus className="w-3 h-3" /> Adicionar Métrica Manual
                                </Button>
                            </div>
                        ) : (
                             <div className="text-center p-4">
                                 <p className="text-sm text-muted-foreground mb-2">Nenhuma logística definida automaticamente.</p>
                                 <Button variant="outline" size="sm" onClick={() => { setIsLogisticsTouched(true); addLogisticsMeasurement(); }}>
                                    <Plus className="h-3 w-3 mr-1" /> Configurar Logística
                                 </Button>
                             </div>
                        )}
                    </div>
                </TabsContent>
            </Tabs>
        </div>
    );
};
