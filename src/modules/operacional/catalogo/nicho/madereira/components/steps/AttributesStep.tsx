import React, { useEffect, useMemo, useState } from "react";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { cn } from "@/core/ui/utils";
import { Box, Check, Info, Plus, RefreshCw, Search, Trash2, Trees } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useProductVariations } from "../../hooks/useProductVariations";
import { useStandardDimensions } from "../../hooks/useStandardDimensions";
import { useBaseMaterialId } from "../../hooks/useBaseMaterialId";
import { toast } from "@/core/ui/library/use-toast";
import { MasterDetailLayout } from "@/core/ui/Layout/MasterDetailLayout";
import { Switch } from "@/core/ui/library/switch";
import { Separator } from "@/core/ui/library/separator";
import { Popover, PopoverContent, PopoverTrigger } from "@/core/ui/library/popover";
import { SegmentedControl } from "@/core/ui/library/segmented-control";
import { UnitaryInputWidget } from "../form/widgets/UnitaryInputWidget";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { StepProps } from "@/core/registry/ModuleRegistry";

// Story 1.3 — AttributesStep consolidado com StepProps canônica
// Absorveu DetailsStep.tsx (condicional is_wood) e Step2_Attributes.tsx (wood species/bitolas)

// Interface for Species
interface Species {
    id: string;
    name: string;
    popular_name: string;
    mostrar_no_dof: boolean;
    trabalhamos_com: boolean;
    scientific_name?: string;
    base_material_id?: string;
}

type Unit = 'mm' | 'cm' | 'm';

export const AttributesStep = ({ data, onChange }: StepProps) => {
    // Get Company Context
    const { data: companyData } = useCompanyScope();
    const currentCompanyId = companyData?.companyId;

    // Conditional: Wood vs Unitary
    const isWood = data.is_wood || data.requires_dof;

    // If not wood, delegate to UnitaryInputWidget
    if (!isWood) {
        return (
            <div className="h-full overflow-y-auto p-4 md:p-6 animate-in slide-in-from-right duration-300">
                <UnitaryInputWidget 
                    data={data} 
                    onChange={onChange} 
                />
            </div>
        );
    }

    // --- Wood-specific (Step2_Attributes logic) ---
    return <WoodAttributesPanel data={data} onChange={onChange} currentCompanyId={currentCompanyId} />;
};

// Extracted to avoid hooks-after-early-return lint issue
const WoodAttributesPanel = ({ data, currentCompanyId }: StepProps & { currentCompanyId: string | null | undefined }) => {
    const [dofFilterActive, setDofFilterActive] = useState(() => !!(data.dof_required || data.requires_dof));
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedSpeciesId, setSelectedSpeciesId] = useState<string | null>(() => data.species_id || data.madeira_id || null);
    const [prices, setPrices] = useState({ cost: "", sale: "" });
    const [dimensionsBySpecies, setDimensionsBySpecies] = useState<Record<string, string[]>>({});
    const [lengthsBySpecies, setLengthsBySpecies] = useState<Record<string, number[]>>({});
    const [newLength, setNewLength] = useState("");

    // Units State - Default to 'cm' as it's the more common viewing unit
    const [activeUnit, setActiveUnit] = useState<Unit>('cm');

    // State for new bitola creation
    const [newBitola, setNewBitola] = useState({ thickness: "", width: "" });
    const [isAddingBitola, setIsAddingBitola] = useState(false);

    /**
     * Get selected dimensions for current species
     * Returns empty array if species has no selections
     */
    const getSelectedDimensions = (speciesId: string | null): string[] => {
      if (!speciesId) return [];
      return dimensionsBySpecies[speciesId] ?? [];
    };

    /**
     * Update dimensions for a specific species
     * Creates entry if species not yet in record
     */
    const setSelectedDimensionsForSpecies = (speciesId: string, dimensionIds: string[]) => {
      setDimensionsBySpecies(prev => ({
        ...prev,
        [speciesId]: dimensionIds
      }));
    };

    const addLengthForSpecies = () => {
        if (!selectedSpeciesId) return;
        const parsed = Number(newLength.replace(',', '.'));
        if (!Number.isFinite(parsed) || parsed <= 0) {
            toast({ title: "Erro", description: "Informe um comprimento válido em metros.", variant: "destructive" });
            return;
        }
        setLengthsBySpecies(prev => {
            const current = prev[selectedSpeciesId] ?? [];
            if (current.some(length => Math.abs(length - parsed) < 0.001)) return prev;
            return {
                ...prev,
                [selectedSpeciesId]: [...current, parsed].sort((a, b) => a - b)
            };
        });
        setNewLength("");
    };

    const removeLengthForSpecies = (lengthToRemove: number) => {
        if (!selectedSpeciesId) return;
        setLengthsBySpecies(prev => ({
            ...prev,
            [selectedSpeciesId]: (prev[selectedSpeciesId] ?? []).filter(length => Math.abs(length - lengthToRemove) >= 0.001)
        }));
    };

    /**
     * Get current species dimensions from state
     * Used to replace selectedDimensionIds wherever it was used
     */
    const currentSelectedDimensions = getSelectedDimensions(selectedSpeciesId);
    const currentSelectedLengths = selectedSpeciesId ? (lengthsBySpecies[selectedSpeciesId] ?? []) : [];

    const productId = data.id;

    useEffect(() => {
        setDofFilterActive(!!(data.dof_required || data.requires_dof));
        setSelectedSpeciesId(data.species_id || data.madeira_id || null);
        setSearchTerm("");
    }, [data.id, data.dof_required, data.requires_dof, data.species_id, data.madeira_id]);

    // Unit conversion helpers (Internal storage is now always MM)
    const displayValue = (mmValueStr: unknown) => {
        const mmValue = Number(mmValueStr) || 0;
        let value: number;
        
        if (activeUnit === 'cm') value = mmValue / 10;
        else if (activeUnit === 'm') value = mmValue / 1000;
        else value = mmValue;

        const formatter = new Intl.NumberFormat('pt-BR', {
            minimumFractionDigits: 0,
            maximumFractionDigits: 10,
            useGrouping: false
        });

        return formatter.format(value);
    };

    const parseToMm = (val: string) => {
        const num = parseFloat(val) || 0;
        if (activeUnit === 'cm') return num * 10;
        if (activeUnit === 'm') return num * 1000;
        return num;
    };

    // Fast lookup for 'MADEIRA' base material
    const { data: baseMaterialId, isLoading: isLoadingMaterial } = useBaseMaterialId('MADEIRA', currentCompanyId);

    // Fetch Species List
    const { data: allSpecies = [] } = useQuery({
        queryKey: ['step2_species', currentCompanyId, baseMaterialId],
        queryFn: async () => {
            if (!currentCompanyId || !baseMaterialId) return [];
            const { data, error } = await supabase
                .from(TABLES.SPECIES_CATALOG)
                .select('*')
                .eq('hub_company_id', currentCompanyId)
                .eq('base_material_id', baseMaterialId)
                .order('popular_name');
            if (error) throw error;
            
            return data.map((d: unknown) => ({
                ...d,
                name: d.popular_name,
                trabalhamos_com: d.trabalhamos_com ?? true
            })) as Species[];
        },
        enabled: !!currentCompanyId && !!baseMaterialId
    });

    const { variations, createVariation, deleteVariation, addLength } = useProductVariations(productId || '00000000-0000-0000-0000-000000000000');
    const { standardDimensions, createDimension } = useStandardDimensions(currentCompanyId);

    const filteredSpecies = useMemo(() => {
        return allSpecies.filter(s => {
            const matchesSearch = s.popular_name?.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesDof = dofFilterActive ? s.mostrar_no_dof : !s.mostrar_no_dof;
            return matchesSearch && matchesDof;
        });
    }, [allSpecies, searchTerm, dofFilterActive]);

    const selectedSpecies = allSpecies.find(s => s.id === selectedSpeciesId);
    const currentSpeciesVariations = variations.filter(v => v.species_id === selectedSpeciesId);

    // Grouping dimensions by thickness for better UI
    const groupedDimensions = useMemo(() => {
        const groups: { [key: number]: unknown[] } = {};
        standardDimensions.forEach(dim => {
            if (!groups[dim.thickness]) groups[dim.thickness] = [];
            groups[dim.thickness].push(dim);
        });
        return Object.entries(groups)
            .sort(([a], [b]) => parseFloat(a) - parseFloat(b))
            .map(([thickness, dims]) => ({
                thickness: parseFloat(thickness),
                dims: dims.sort((a, b) => a.width - b.width)
            }));
    }, [standardDimensions]);

    const handleAddBitola = async () => {
        const thickness = parseToMm(newBitola.thickness);
        const width = parseToMm(newBitola.width);

        if (!thickness || !width) {
            toast({ title: "Erro", description: "Informe valores válidos.", variant: "destructive" });
            return;
        }

        const exists = standardDimensions.some(d => Math.abs(d.thickness - thickness) < 0.1 && Math.abs(d.width - width) < 0.1);
        if (exists) {
            toast({ title: "Aviso", description: "Esta bitola já existe no sistema." });
            return;
        }

        try {
            const result = await createDimension.mutateAsync({ thickness, width });
            if (selectedSpeciesId) {
                setSelectedDimensionsForSpecies(selectedSpeciesId, [...currentSelectedDimensions, result.id]);
            }
            setNewBitola({ thickness: "", width: "" });
            setIsAddingBitola(false);
            toast({ title: "Sucesso", description: `Nova bitola cadastrada (${thickness}x${width}mm) e selecionada.` });
        } catch {
            toast({ title: "Erro", description: "Falha ao cadastrar bitola.", variant: "destructive" });
        }
    };

    const handleGenerateVariations = async () => {
        if (!selectedSpeciesId || !productId) return;
        const cost = parseFloat(prices.cost) || 0;
        const sale = parseFloat(prices.sale) || 0;
        const targetDims = standardDimensions.filter(d => currentSelectedDimensions.includes(d.id));

        let created = 0;
        let lengthsCreated = 0;
        for (const dim of targetDims) {
            const exists = variations.find(v => v.species_id === selectedSpeciesId && Math.abs(v.width - dim.width) < 0.1 && Math.abs(v.thickness - dim.thickness) < 0.1);
            let variation = exists;
            if (!exists) {
                variation = await createVariation.mutateAsync({
                    species_id: selectedSpeciesId,
                    width: dim.width,
                    thickness: dim.thickness,
                    cost_price: cost, sale_price: sale,
                    allow_dynamic_lengths: true
                });
                created++;
            }
            if (variation?.id) {
                for (const length of currentSelectedLengths) {
                    try {
                        await addLength.mutateAsync({
                            variation_id: variation.id,
                            product_id: productId,
                            length
                        });
                        lengthsCreated++;
                    } catch (error) {
                        const message = error instanceof Error ? error.message : String(error);
                        if (!message.includes('duplicate key') && !message.includes('23505')) {
                            throw error;
                        }
                    }
                }
            }
        }
        toast({ title: "Variações geradas", description: `${created} novas variações criadas. ${lengthsCreated} comprimentos vinculados.` });
    };

    const formatCurrency = (val: unknown) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);

    if (isLoadingMaterial) {
        return <div className="p-8 text-center text-muted-foreground animate-pulse text-sm">Carregando definições de essência...</div>;
    }

    if (!baseMaterialId) {
        return (
            <div className="p-8 text-center text-sm">
                <div className="inline-flex items-center justify-center p-3 bg-red-50 text-red-600 rounded-full mb-3">
                    <Box className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-lg mb-1">Material Base não encontrado</h3>
                <p className="text-muted-foreground">O sistema não conseguiu localizar a definição do material "MADEIRA".<br/>Contate o suporte técnico para corrigir o cadastro base.</p>
            </div>
        );
    }

    return (
        <MasterDetailLayout
            className="flex-1 bg-background/50 overflow-hidden"
            variant="fused"
            sidebarSize="sm"
            leftPanel={
                <>
                    <div className="flex items-center justify-between py-2 px-4 border-b bg-muted/40 shadow-sm h-10 shrink-0">
                        <h3 className="font-bold flex items-center gap-2 text-sm text-muted-foreground">
                            <Trees className="h-4 w-4" />Essências
                        </h3>
                        <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1.5 bg-background/80 px-2 py-1 rounded-full border border-border/40 shadow-sm transition-all hover:border-primary/30 h-7 group/sw">
                                <Label 
                                    htmlFor="dof-mode" 
                                    className={cn(
                                        "text-[9px] font-black cursor-pointer transition-colors uppercase tracking-widest flex items-center h-full pt-[0.5px]", 
                                        dofFilterActive ? "text-primary" : "text-muted-foreground/60 group-hover/sw:text-muted-foreground"
                                    )}
                                >
                                    {dofFilterActive ? "Com DOF" : "Sem DOF"}
                                </Label>
                                <Switch 
                                    id="dof-mode" 
                                    className="scale-[0.65] origin-center -mr-1" 
                                    checked={dofFilterActive} 
                                    onCheckedChange={setDofFilterActive} 
                                />
                            </div>
                        </div>
                    </div>
                    <div className="p-3 bg-background border-b shrink-0">
                        <div className="relative">
                            <Search className="absolute left-2 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                            <Input placeholder="Filtrar essências..." className="h-9 pl-8 text-xs" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                        </div>
                    </div>
                    <ScrollArea className="flex-1 p-2.5 space-y-2">
                        {filteredSpecies.map(s => (
                            <MasterDetailLayout.Item 
                                key={s.id}
                                title={s.popular_name}
                                selected={selectedSpeciesId === s.id}
                                indicatorColor={variations.some(v => v.species_id === s.id) ? "bg-green-500" : undefined}
                                onClick={() => { setSelectedSpeciesId(selectedSpeciesId === s.id ? null : s.id); }}
                            />
                        ))}
                    </ScrollArea>
                </>
            }
            stagingArea={{
                title: selectedSpecies ? selectedSpecies.popular_name : "Configuração",
                showEmptyState: !selectedSpecies,
                emptyMessage: "Selecione uma essência para começar",
                badge: selectedSpecies?.mostrar_no_dof && (
                    <Badge variant="outline" className="h-5 text-[9px] uppercase font-bold text-amber-600 bg-amber-50 border-amber-200">Exige DOF</Badge>
                ),
                titleAction: selectedSpecies && (
                    <Button 
                        size="sm" 
                        variant="ghost" 
                        className="h-7 px-2 text-[10px] font-bold text-primary gap-1.5 hover:bg-primary/5 active:scale-95 transition-all"
                        onClick={(e) => {
                            e.stopPropagation();
                            handleGenerateVariations();
                        }}
                    >
                        <RefreshCw className="h-3 w-3" />
                        Gerar Variações
                    </Button>
                ),
                content: (
                    <div className="space-y-6">
                        {/* Seção de Precificação em Lote */}
                        <div className="space-y-3 bg-muted/20 p-4 rounded-xl border border-border/50">
                            <h4 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                                Precificação Base (Lote por m³)
                            </h4>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <Label className="text-[10px] font-bold text-muted-foreground uppercase">Custo Base</Label>
                                    <div className="relative">
                                        <div className="absolute left-3 top-2.5 text-xs text-muted-foreground font-medium">R$</div>
                                        <Input 
                                            type="number" 
                                            className="h-9 pl-8 text-xs font-mono font-bold [&::-webkit-inner-spin-button]:hidden appearance-none bg-background" 
                                            value={prices.cost}
                                            onChange={e => setPrices(p => ({...p, cost: e.target.value}))}
                                            placeholder="0.00"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-[10px] font-bold text-green-700 uppercase">Venda Base</Label>
                                    <div className="relative">
                                        <div className="absolute left-3 top-2.5 text-xs text-green-700/70 font-medium">R$</div>
                                        <Input 
                                            type="number" 
                                            className="h-9 pl-8 text-xs font-mono font-bold text-green-700 border-green-200 focus-visible:ring-green-500 [&::-webkit-inner-spin-button]:hidden appearance-none bg-green-50/50 dark:bg-green-950/20" 
                                            value={prices.sale}
                                            onChange={e => setPrices(p => ({...p, sale: e.target.value}))}
                                            placeholder="0.00"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <h4 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                                    <Box className="h-3 w-3" /> Selecionar Bitolas Disponíveis
                                </h4>
                                <div className="flex items-center gap-2">
                                     {/* Unit Selector */}
                                     <SegmentedControl 
                                        className="h-7 p-0.5"
                                        options={[
                                            { value: 'mm', label: 'MM' },
                                            { value: 'cm', label: 'CM' },
                                            { value: 'm', label: 'M' }
                                        ]}
                                        value={activeUnit}
                                        onChange={(v: unknown) => setActiveUnit(v)}
                                     />

                                     <Separator orientation="vertical" className="h-3" />

                                     <Popover open={isAddingBitola} onOpenChange={setIsAddingBitola}>
                                        <PopoverTrigger asChild>
                                            <Button variant="outline" size="sm" className="h-7 gap-1 px-2 text-[10px] bg-primary/5 border-primary/20 hover:bg-primary/10">
                                                <Plus className="h-3.5 w-3.5" /> Nova Bitola
                                            </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-56 p-3" align="end">
                                            <div className="space-y-3">
                                                <div className="flex flex-col gap-1.5">
                                                    <Label className="text-[10px] uppercase font-bold text-muted-foreground">Espessura ({activeUnit})</Label>
                                                    <Input 
                                                        type="number" 
                                                        step="0.1" 
                                                        className="h-8 text-xs" 
                                                        value={newBitola.thickness} 
                                                        onChange={e => setNewBitola(p => ({...p, thickness: e.target.value}))}
                                                        placeholder={`Ex: ${activeUnit === 'mm' ? '25' : activeUnit === 'm' ? '0.025' : '2.5'}`}
                                                    />
                                                </div>
                                                <div className="flex flex-col gap-1.5">
                                                    <Label className="text-[10px] uppercase font-bold text-muted-foreground">Largura ({activeUnit})</Label>
                                                    <Input 
                                                        type="number" 
                                                        step="0.1" 
                                                        className="h-8 text-xs" 
                                                        value={newBitola.width} 
                                                        onChange={e => setNewBitola(p => ({...p, width: e.target.value}))}
                                                        placeholder={`Ex: ${activeUnit === 'mm' ? '150' : activeUnit === 'm' ? '0.15' : '15'}`}
                                                    />
                                                </div>
                                                <Button size="sm" className="w-full h-8 text-xs font-bold" onClick={handleAddBitola}>
                                                    Cadastrar em {activeUnit.toUpperCase()}
                                                </Button>
                                            </div>
                                        </PopoverContent>
                                     </Popover>
                                     
                                     <Separator orientation="vertical" className="h-3 mx-1" />

                                     <Button variant="ghost" size="sm" className="h-7 px-2 text-[10px]" onClick={() => {
                                         if (!selectedSpeciesId) return;
                                         setSelectedDimensionsForSpecies(selectedSpeciesId, standardDimensions.map(d => d.id));
                                     }}>Todas</Button>
                                     <div className="text-[9px] text-muted-foreground font-mono bg-muted/30 px-2 py-0.5 h-7 flex items-center rounded-md border border-border/20">{currentSelectedDimensions.length} selecionadas</div>
                                </div>
                            </div>

                            <div className="rounded-xl border border-border/50 bg-muted/10 p-3 space-y-2">
                                <div className="flex items-center justify-between gap-3">
                                    <div>
                                        <h4 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                                            Comprimentos disponíveis
                                        </h4>
                                        <p className="text-[10px] text-muted-foreground">
                                            Informe os comprimentos comerciais em metros, por exemplo 2,20 m.
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Input
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            className="h-8 w-24 text-xs"
                                            value={newLength}
                                            onChange={e => setNewLength(e.target.value)}
                                            onKeyDown={e => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    addLengthForSpecies();
                                                }
                                            }}
                                            placeholder="2.20"
                                        />
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="h-8 px-2 text-[10px]"
                                            onClick={addLengthForSpecies}
                                            disabled={!selectedSpeciesId}
                                        >
                                            <Plus className="h-3 w-3 mr-1" /> Adicionar
                                        </Button>
                                    </div>
                                </div>
                                <div className="flex flex-wrap gap-2 min-h-6">
                                    {currentSelectedLengths.map(length => (
                                        <Badge key={length} variant="secondary" className="h-6 gap-1 text-[10px] font-bold">
                                            {length.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m
                                            <button
                                                type="button"
                                                className="ml-1 text-muted-foreground hover:text-destructive"
                                                onClick={() => removeLengthForSpecies(length)}
                                                aria-label={`Remover comprimento ${length}`}
                                            >
                                                ×
                                            </button>
                                        </Badge>
                                    ))}
                                    {currentSelectedLengths.length === 0 && (
                                        <span className="text-[10px] italic text-muted-foreground">Nenhum comprimento selecionado.</span>
                                    )}
                                </div>
                            </div>
                            
                            <div className="space-y-5">
                                {groupedDimensions.map(group => (
                                    <div key={group.thickness} className="space-y-2 animate-in fade-in slide-in-from-left-2 duration-300">
                                        <div className="flex items-center gap-2">
                                            <div className="px-1.5 py-0.5 bg-primary/10 rounded text-primary text-[10px] font-black tracking-tighter border border-primary/20">
                                                {displayValue(group.thickness)} <span className="text-[7px] font-bold opacity-70 uppercase tracking-tighter">{activeUnit}</span>
                                            </div>
                                            <div className="h-px flex-1 bg-gradient-to-r from-border/60 to-transparent" />
                                        </div>
                                        
                                        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2">
                                            {group.dims.map(dim => {
                                                const isSel = currentSelectedDimensions.includes(dim.id);
                                                const active = currentSpeciesVariations.some(v => Math.abs(v.width - dim.width) < 0.1 && Math.abs(v.thickness - dim.thickness) < 0.1);
                                                return (
                                                    <div
                                                        key={dim.id}
                                                        onClick={() => {
                                                            if (!selectedSpeciesId) return;
                                                            setSelectedDimensionsForSpecies(
                                                                selectedSpeciesId,
                                                                currentSelectedDimensions.includes(dim.id)
                                                                    ? currentSelectedDimensions.filter(x => x !== dim.id)
                                                                    : [...currentSelectedDimensions, dim.id]
                                                            );
                                                        }}
                                                        className={cn(
                                                            "group cursor-pointer border rounded-lg p-2 relative transition-all duration-200 overflow-hidden flex flex-col items-center justify-center min-h-[44px]",
                                                            isSel 
                                                                ? "border-primary bg-primary/5 shadow-sm ring-1 ring-primary/30" 
                                                                : "bg-background border-border/60 hover:border-primary/40 hover:bg-muted/30",
                                                            active && !isSel && "bg-green-50/20 border-green-200/50"
                                                        )}
                                                    >
                                                        {isSel && <div className="absolute top-0.5 right-0.5 animate-in zoom-in"><Check className="h-2.5 w-2.5 text-primary stroke-[3]" /></div>}
                                                        {active && <div className="absolute bottom-0.5 right-1 w-1 h-1 bg-green-500 rounded-full" />}

                                                        <div className={cn("text-[10px] font-bold tracking-tight", isSel ? "text-primary" : "text-foreground/90")}>
                                                            {displayValue(dim.thickness)} × {displayValue(dim.width)} <span className="text-[8px] font-medium opacity-40 lowercase">{activeUnit}</span>
                                                        </div>
                                                        
                                                        {active && (
                                                            <div className="text-[7px] font-bold text-green-600/70 truncate w-full text-center uppercase tracking-tighter mt-0.5">
                                                                ✓ Ativo
                                                            </div>
                                                        )}
                                                        {!active && dim.label && (
                                                            <div className="text-[7px] font-bold text-muted-foreground/60 truncate w-full text-center uppercase tracking-tighter mt-0.5">
                                                                {dim.label}
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))}
                            </div>

                             <div className="flex flex-col gap-2 mt-4">
                                <Button
                                    className="w-full h-10 gap-2 shadow-md shadow-primary/10 font-bold text-[10px] uppercase tracking-widest rounded-lg transition-all active:scale-[0.98]"
                                    onClick={handleGenerateVariations}
                                    disabled={currentSelectedDimensions.length === 0}
                                >
                                    <RefreshCw className="h-3 w-3" />
                                    Gerar {currentSelectedDimensions.length} {currentSelectedDimensions.length === 1 ? 'Variação' : 'Variações'}
                                </Button>
                            </div>
                        </div>
                    </div>
                )
            }}
            rightPanelTitle={`Variações Ativas (${currentSpeciesVariations.length})`}
            rightPanel={
                <div className="grid grid-cols-2 gap-3 p-4 auto-rows-max overflow-y-auto">
                    {currentSpeciesVariations.map((v) => (
                        <div key={v.id} className="bg-background border border-border/60 rounded-lg p-3 hover:bg-muted/10 group relative transition-colors">
                            <div className="space-y-2">
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <div className="font-bold text-xs">{displayValue(v.thickness)} × {displayValue(v.width)} {activeUnit}</div>
                                        <div className="text-[9px] text-muted-foreground mt-1">
                                            <div className="text-green-700 font-bold">V: {formatCurrency(v.sale_price)}</div>
                                            <div className="text-muted-foreground">C: {formatCurrency(v.cost_price)}</div>
                                        </div>
                                        {Array.isArray(v.lengths) && v.lengths.length > 0 && (
                                            <div className="mt-2 flex flex-wrap gap-1">
                                                {v.lengths.map((lengthRow) => (
                                                    <Badge key={lengthRow.id} variant="outline" className="h-5 px-1.5 text-[8px]">
                                                        {Number(lengthRow.length).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m
                                                    </Badge>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="opacity-0 group-hover:opacity-100 h-6 w-6 text-red-500 shrink-0"
                                        onClick={() => deleteVariation.mutate(v.id)}
                                    >
                                        <Trash2 className="h-3 w-3" />
                                    </Button>
                                </div>
                            </div>
                        </div>
                    ))}
                    {currentSpeciesVariations.length === 0 && (
                        <div className="col-span-2 flex flex-col items-center justify-center p-8 text-center text-muted-foreground/40 text-[10px] min-h-[150px]">
                            <Box className="h-8 w-8 mb-1 opacity-20" />
                            <p className="uppercase tracking-widest font-bold">Nenhuma variação gerada.</p>
                        </div>
                    )}
                </div>
            }
            rightPanelFooter={
                <div className="flex items-center gap-2 text-primary">
                    <Info className="h-3 w-3" />
                    <span className="text-[10px] font-medium italic">Unidade base no banco: MM. Exibição atual: {activeUnit.toUpperCase()}.</span>
                </div>
            }
        />
    );
};
