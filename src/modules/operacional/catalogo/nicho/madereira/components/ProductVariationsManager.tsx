import { useState, useMemo, useEffect } from "react";
import { Plus, Trash2, Check, X, AlertCircle, RefreshCw, Save, Search, ChevronRight, Package, Box } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useProductVariations } from "../hooks/useProductVariations";
import { useStandardDimensions } from "../hooks/useStandardDimensions";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Badge } from "@/core/ui/library/badge";
import { Switch } from "@/core/ui/library/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/core/ui/library/card";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Checkbox } from "@/core/ui/library/checkbox";
import { Separator } from "@/core/ui/library/separator";
import { toast } from "@/core/ui/library/use-toast";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { cn } from "@/core/ui/utils";

interface ProductVariationsManagerProps {
  productId: string;
}

export const ProductVariationsManager = ({ productId }: ProductVariationsManagerProps) => {
  const {
    variations,
    isLoading,
    createVariation,
    deleteVariation,
    updateVariation
  } = useProductVariations(productId);

  const { standardDimensions } = useStandardDimensions();

  // --- 1. FETCH SPECIES ---
  const { data: speciesList = [] } = useQuery({
      queryKey: ['species_list_manager'],
      queryFn: async () => {
          const { data, error } = await supabase
              .from(TABLES.SPECIES_CATALOG)
              .select('id, popular_name')
              .eq('trabalhamos_com', true)
              .order('popular_name');
          if (error) throw error;
          return data;
      }
  });

  // --- 2. STATE ---
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSpeciesId, setSelectedSpeciesId] = useState<string | null>(null);
  
  // Configuration State for Selected Species
  const [prices, setPrices] = useState({ cost: "", sale: "" });
  const [selectedDimensionIds, setSelectedDimensionIds] = useState<string[]>([]);
  
  // Custom Dimension State
  const [customWidth, setCustomWidth] = useState("");
  const [customThickness, setCustomThickness] = useState("");

  // --- 3. FILTERED LIST ---
  const filteredSpecies = useMemo(() => {
    return speciesList.filter(s => 
      s.popular_name?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [speciesList, searchTerm]);

  const selectedSpecies = useMemo(() => 
    speciesList.find(s => s.id === selectedSpeciesId), 
  [speciesList, selectedSpeciesId]);

  // Variations for CURRENTLY selected species
  const currentSpeciesVariations = useMemo(() => 
    variations.filter(v => v.species_id === selectedSpeciesId),
  [variations, selectedSpeciesId]);

  // --- 4. HANDLERS ---

  const handleSelectSpecies = (id: string) => {
    setSelectedSpeciesId(id);
    // Optional: Reset prices or try to load from existing variation average?
    // For now, keep blank to force explicit entry, or maybe auto-fill from one of the existing variations if any?
    const existing = variations.find(v => v.species_id === id);
    if (existing) {
        setPrices({
            cost: existing.cost_price?.toString() || "",
            sale: existing.sale_price?.toString() || ""
        });
    } else {
        setPrices({ cost: "", sale: "" });
    }
  };

  const handleToggleDimension = (id: string) => {
      setSelectedDimensionIds(prev => 
          prev.includes(id) ? prev.filter(d => d !== id) : [...prev, id]
      );
  };

  const handleGenerateVariations = async () => {
      if (!selectedSpeciesId) return;
      if (selectedDimensionIds.length === 0) {
          toast({ title: "Selecione pelo menos uma bitola", variant: "destructive" });
          return;
      }

      const cost = parseFloat(prices.cost) || 0;
      const sale = parseFloat(prices.sale) || 0;

      let createdCount = 0;
      let updatedCount = 0;

      const targetDimensions = standardDimensions.filter(d => selectedDimensionIds.includes(d.id));

      for (const dim of targetDimensions) {
           // Check if variation exists
           const existing = variations.find(v => 
               v.species_id === selectedSpeciesId && 
               Math.abs(v.width - dim.width) < 0.01 && 
               Math.abs(v.thickness - dim.thickness) < 0.01
           );

           if (existing) {
               // Update Price? Only if different?
               // Let's update price to match current input
               if (existing.sale_price !== sale || existing.cost_price !== cost) {
                   await updateVariation.mutateAsync({
                       id: existing.id,
                       updates: {
                           cost_price: cost,
                           sale_price: sale
                       }
                   });
                   updatedCount++;
               }
           } else {
               // Create
               await createVariation.mutateAsync({
                   product_id: productId,
                   species_id: selectedSpeciesId,
                   width: dim.width,
                   thickness: dim.thickness,
                   cost_price: cost,
                   sale_price: sale,
                   allow_dynamic_lengths: true
               });
               createdCount++;
           }
      }

      toast({ 
          title: "Processo Concluído", 
          description: `Geradas: ${createdCount} | Atualizadas: ${updatedCount}` 
      });
  };

  const handleAddCustomDimension = async () => {
    if (!selectedSpeciesId) return;
    if (!customWidth || !customThickness) return;

    const width = parseFloat(customWidth);
    const thickness = parseFloat(customThickness);
    const cost = parseFloat(prices.cost) || 0;
    const sale = parseFloat(prices.sale) || 0;

    const existing = variations.find(v => 
        v.species_id === selectedSpeciesId && 
        Math.abs(v.width - width) < 0.01 && 
        Math.abs(v.thickness - thickness) < 0.01
    );

    if (existing) {
        toast({ title: "Esta variação já existe.", variant: "default", className: "bg-yellow-100 text-yellow-900 border-yellow-200" });
        return;
    }

    await createVariation.mutateAsync({
        product_id: productId,
        species_id: selectedSpeciesId,
        width,
        thickness,
        cost_price: cost,
        sale_price: sale,
        allow_dynamic_lengths: true
    });

    setCustomWidth("");
    setCustomThickness("");
    toast({ title: "Variação personalizada criada!" });
  };

  const formatCurrency = (val: number | null | undefined) => {
      if (val === null || val === undefined) return "-";
      return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  if (isLoading) return <div className="p-8 text-center"><RefreshCw className="animate-spin h-8 w-8 mx-auto opacity-50"/></div>;

  return (
    <div className="h-[600px] border rounded-lg overflow-hidden flex flex-col md:flex-row bg-background shadow-sm">
      
      {/* --- LEFT COLUMN: MASTER LIST (30-40%) --- */}
      <div className="w-full md:w-[320px] flex flex-col border-r bg-muted/10">
          <div className="p-3 border-b bg-background">
              <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input 
                      placeholder="Buscar essência..." 
                      className="pl-8 h-9 bg-muted/30" 
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                  />
              </div>
          </div>
          
          <ScrollArea className="flex-1">
              <div className="p-2 space-y-1">
                  {filteredSpecies.map(species => {
                      const isSelected = selectedSpeciesId === species.id;
                      const hasVariations = variations.some(v => v.species_id === species.id);
                      
                      return (
                          <button
                              key={species.id}
                              onClick={() => handleSelectSpecies(species.id)}
                              className={cn(
                                  "w-full text-left px-3 py-2.5 rounded-md text-sm transition-all flex items-center justify-between group",
                                  isSelected 
                                      ? "bg-primary text-primary-foreground shadow-sm font-medium" 
                                      : "hover:bg-muted text-muted-foreground hover:text-foreground"
                              )}
                          >
                              <span className="truncate">{species.popular_name}</span>
                              {hasVariations && (
                                  <Badge variant={isSelected ? "secondary" : "outline"} className="text-[10px] h-5 px-1.5 ml-2">
                                      {variations.filter(v => v.species_id === species.id).length}
                                  </Badge>
                              )}
                          </button>
                      );
                  })}
                  {filteredSpecies.length === 0 && (
                      <div className="text-center py-8 text-muted-foreground text-xs">
                          Nenhuma essência encontrada.
                      </div>
                  )}
              </div>
          </ScrollArea>
      </div>

      {/* --- RIGHT COLUMN: DETAIL/CONFIG (Rest) --- */}
      <div className="flex-1 flex flex-col h-full bg-background relative overflow-hidden">
          {selectedSpecies ? (
              <div className="flex flex-col h-full">
                  
                  {/* HEADER */}
                  <div className="p-4 border-b flex items-center justify-between bg-card">
                      <div>
                          <h3 className="text-lg font-bold flex items-center gap-2">
                              <Package className="h-5 w-5 text-amber-600" />
                              {selectedSpecies.popular_name}
                          </h3>
                          <p className="text-sm text-muted-foreground">Configurar preços e bitolas para esta essência</p>
                      </div>
                  </div>

                  <ScrollArea className="flex-1">
                      <div className="p-4 space-y-4">
                          
                          {/* 1. PRICING INPUTS */}
                          <div className="grid grid-cols-2 gap-4 max-w-lg">
                              <div className="space-y-2">
                                  <Label className="text-xs font-semibold uppercase text-muted-foreground">Preço de Custo (m³ ou un)</Label>
                                  <div className="relative">
                                      <span className="absolute left-3 top-2.5 text-muted-foreground text-sm">R$</span>
                                      <Input 
                                          className="pl-9" 
                                          type="number" 
                                          placeholder="0.00"
                                          value={prices.cost}
                                          onChange={e => setPrices(prev => ({ ...prev, cost: e.target.value }))}
                                      />
                                  </div>
                              </div>
                              <div className="space-y-2">
                                  <Label className="text-xs font-semibold uppercase text-muted-foreground">Preço de Venda (m³ ou un)</Label>
                                  <div className="relative">
                                      <span className="absolute left-3 top-2.5 text-muted-foreground text-sm">R$</span>
                                      <Input 
                                          className="pl-9 font-bold text-green-700" 
                                          type="number" 
                                          placeholder="0.00"
                                          value={prices.sale}
                                          onChange={e => setPrices(prev => ({ ...prev, sale: e.target.value }))}
                                      />
                                  </div>
                              </div>
                          </div>

                          <Separator className="my-1" />

                          {/* 2. DIMENSIONS GRID */}
                          <div className="space-y-3">
                              <div className="flex items-center justify-between">
                                  <Label className="text-sm font-semibold">Bitolas Disponíveis (Padrões)</Label>
                                  <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    className="h-6 text-xs"
                                    onClick={() => setSelectedDimensionIds(standardDimensions.map(d => d.id))}
                                  >
                                    Selecionar Todas
                                  </Button>
                              </div>
                              
                              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                                  {standardDimensions.map(dim => {
                                      const isSelected = selectedDimensionIds.includes(dim.id);
                                      const existsInDb = currentSpeciesVariations.some(v => 
                                          Math.abs(v.width - dim.width) < 0.01 && 
                                          Math.abs(v.thickness - dim.thickness) < 0.01
                                      );

                                      return (
                                          <div 
                                              key={dim.id} 
                                              onClick={() => handleToggleDimension(dim.id)}
                                              className={cn(
                                                  "cursor-pointer border rounded-md p-2 flex items-center gap-2 transition-all relative overflow-hidden",
                                                  isSelected ? "border-primary bg-primary/5 shadow-sm" : "hover:bg-muted/50 border-border",
                                                  existsInDb && !isSelected && "bg-green-50/50 border-green-200" // Hint that it exists
                                              )}
                                          >
                                              <div className={cn(
                                                  "w-4 h-4 rounded border flex items-center justify-center transition-colors",
                                                  isSelected ? "bg-primary border-primary" : "border-muted-foreground"
                                              )}>
                                                  {isSelected && <Check className="h-3 w-3 text-white" />}
                                              </div>
                                              <div className="flex flex-col leading-none">
                                                  <span className={cn("text-xs font-medium", isSelected && "text-primary")}>
                                                      {dim.label || `${dim.thickness} x ${dim.width}`}
                                                  </span>
                                                  <span className="text-[10px] text-muted-foreground">cm</span>
                                              </div>
                                              {existsInDb && (
                                                  <div className="absolute top-0 right-0 p-1">
                                                      <div className="w-1.5 h-1.5 rounded-full bg-green-500" title="Já cadastrado" />
                                                  </div>
                                              )}
                                          </div>
                                      );
                                  })}
                              </div>

                              {/* Custom Dimension Input */}
                              <div className="pt-2 flex items-center gap-2">
                                  <div className="text-xs font-medium text-muted-foreground">Personalizado:</div>
                                  <Input 
                                      placeholder="0.0" className="h-7 w-16 text-center text-xs" 
                                      value={customThickness} onChange={e => setCustomThickness(e.target.value)} type="number"
                                  />
                                  <span className="text-muted-foreground">x</span>
                                  <Input 
                                      placeholder="0.0" className="h-7 w-16 text-center text-xs" 
                                      value={customWidth} onChange={e => setCustomWidth(e.target.value)} type="number"
                                  />
                                  <span className="text-xs text-muted-foreground">cm</span>
                                  <Button size="sm" variant="outline" className="h-7 ml-2" onClick={handleAddCustomDimension}>
                                      <Plus className="h-3 w-3 mr-1" /> Add
                                  </Button>
                              </div>
                          </div>

                          {/* ACTION BUTTON */}
                          <Button 
                              className="w-full h-11 text-base shadow-md" 
                              onClick={handleGenerateVariations}
                          >
                              <RefreshCw className="h-4 w-4 mr-2" />
                              Atualizar Variações
                          </Button>

                          <Separator className="my-1" />

                          {/* 3. EXISTING VARIATIONS LIST (CONTEXTUAL) */}
                          <div className="space-y-3">
                               <h4 className="text-sm font-semibold flex items-center justify-between">
                                   Variações Ativas
                                   <Badge variant="secondary">{currentSpeciesVariations.length}</Badge>
                               </h4>

                               {currentSpeciesVariations.length === 0 ? (
                                   <div className="text-center py-6 text-muted-foreground text-sm border border-dashed rounded-md">
                                       Nenhuma variação cadastrada para esta essência ainda.
                                   </div>
                               ) : (
                                   <div className="rounded-md border divide-y">
                                       {currentSpeciesVariations.map(variation => (
                                           <div key={variation.id} className="p-3 flex items-center justify-between bg-card hover:bg-muted/20 transition-colors">
                                               <div className="flex items-center gap-3">
                                                   <div className="font-mono text-sm font-bold bg-muted px-2 py-1 rounded">
                                                       {variation.thickness} x {variation.width}
                                                   </div>
                                                   <div className="flex flex-col leading-none gap-1">
                                                       <span className="text-xs text-muted-foreground">Preço Venda</span>
                                                       <span className="text-sm font-bold text-green-700">{formatCurrency(variation.sale_price)}</span>
                                                   </div>
                                               </div>
                                               <Button 
                                                   variant="ghost" 
                                                   size="icon" 
                                                   className="h-8 w-8 text-muted-foreground hover:text-red-500"
                                                   onClick={() => deleteVariation.mutate(variation.id)}
                                               >
                                                   <Trash2 className="h-4 w-4" />
                                               </Button>
                                           </div>
                                       ))}
                                   </div>
                               )}
                          </div>

                      </div>
                  </ScrollArea>
              </div>
          ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-muted-foreground bg-muted/5">
                  <div className="w-16 h-16 bg-muted/20 rounded-full flex items-center justify-center mb-4">
                       <Box className="h-8 w-8 opacity-20" />
                  </div>
                  <h3 className="text-lg font-medium text-foreground">Aguardando Seleção</h3>
                  <p className="max-w-xs text-center text-sm mt-2">
                      Selecione uma essência na lista à esquerda para configurar preços e bitolas.
                  </p>
              </div>
          )}
      </div>
    </div>
  );
};
