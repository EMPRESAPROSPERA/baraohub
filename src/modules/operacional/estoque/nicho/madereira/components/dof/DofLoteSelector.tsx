import { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/core/ui/library/dialog';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Badge } from '@/core/ui/library/badge';
import { Checkbox } from '@/core/ui/library/checkbox';
import { AlertCircle, CheckCircle2, Search } from 'lucide-react';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { COLOR_TAGS } from '../../types/dof.types';

interface DofAllocation {
  carga_id: string;
  dof_lote_id: string;
  dof_number: string;
  color_tag: string;
  material?: string | null;
  available_quantity: number;
  available_volume_m3: number;
  allocated_quantity: number;
  allocated_volume_m3: number;
  length?: number | null;
  width?: number | null;
  thickness?: number | null;
  entry_date: string;
}

interface DofLoteSelectorProps {
  productId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (allocations: DofAllocation[]) => void;
  requiredQuantity?: number;
  unit?: string;
  existingDofLoteId?: string; // DOF já selecionado (para edição)
  existingQuantity?: number; // Quantidade já alocada (para edição)
  selectedLength?: number | null; // Comprimento escolhido no orçamento (m)
  selectedWidth?: number | null; // Largura da seção (cm)
  selectedThickness?: number | null; // Espessura da seção (cm)
}


type DbRecord = Record<string, unknown>;
type ChainableQuery = {
  select: (columns: string) => ChainableQuery;
  eq: (column: string, value: unknown) => ChainableQuery;
  gt: (column: string, value: unknown) => ChainableQuery;
  in: (column: string, values: unknown[]) => ChainableQuery;
  order: (column: string, options?: { ascending?: boolean }) => ChainableQuery;
  maybeSingle: () => Promise<{ data: DbRecord | null; error: unknown }>;
  then: Promise<{ data: DbRecord[] | null; error: unknown }>['then'];
};
type SchemaClient = {
  from: (table: string) => ChainableQuery;
};

function parseWoodNameFallback(name?: string | null) {
  const raw = String(name || '').trim();
  const match = raw.match(/^(.*?)\s+(\d+(?:[,.]\d+)?)\s*a\s*(\d+(?:[,.]\d+)?)\s*cm\s*x\s*(\d+(?:[,.]\d+)?)\s*m/i);
  if (!match) return {};
  const material = match[1].replace(/[-–]+$/g, '').trim();
  return {
    material: material || undefined,
    width: Number(match[2].replace(',', '.')) || undefined,
    thickness: Number(match[3].replace(',', '.')) || undefined,
    length: Number(match[4].replace(',', '.')) || undefined,
  };
}

function firstNumber(...values: unknown[]) {
  for (const value of values) {
    const parsed = Number(value);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return undefined;
}

function asRows(value: unknown): DbRecord[] {
  return Array.isArray(value) ? value as DbRecord[] : [];
}

function textField(record: DbRecord | null | undefined, field: string): string | undefined {
  const value = record?.[field];
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

export function DofLoteSelector({
  productId,
  open,
  onOpenChange,
  onSelect,
  requiredQuantity = 0,
  unit: _unit = 'un',
  existingDofLoteId,
  existingQuantity,
  selectedLength,
  selectedWidth,
  selectedThickness,
}: DofLoteSelectorProps) {

  const [search, setSearch] = useState('');
  const [allocations, setAllocations] = useState<Record<string, number>>({});
  const [fifoAllocations, setFifoAllocations] = useState<DofAllocation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { data: companyData } = useCompanyScope();
  const hubCompanyId = companyData?.companyId;

  // Buscar alocação FIFO quando abrir o modal
  useEffect(() => {
    if (open && productId && hubCompanyId && requiredQuantity > 0) {
      loadFifoAllocation();
    }
  }, [open, productId, hubCompanyId, requiredQuantity, selectedLength, selectedWidth, selectedThickness]);

  const loadFifoAllocation = async () => {
    setIsLoading(true);
    try {
      const { data: cargaRows, error } = await supabase
        .from(TABLES.DOF_CARGAS_ERP)
        .select('id, dof_lote_id, product_id, quantity, remaining_quantity, volume_m3, length, width, thickness, entry_date')
        .eq('product_id', productId)
        .eq('hub_company_id', hubCompanyId)
        .gt('remaining_quantity', 0)
        .order('entry_date', { ascending: true });

      if (error) {
        console.error('Erro ao buscar cargas DOF:', error);
        return;
      }

      if (cargaRows && cargaRows.length > 0) {
        const modStock = supabase.schema('mod_stock' as never) as unknown as SchemaClient;
        const { data: productData } = await supabase
          .from(TABLES.CATALOG_ITEMS_PHYSICAL)
          .select('*')
          .eq('id', productId)
          .eq('hub_company_id', hubCompanyId)
          .maybeSingle();
        const productRecord = productData as DbRecord | null;
        const { data: measurementData } = await modStock
          .from('catalog_item_measurements')
          .select('role, metric, uom_code, dim_1, dim_2, dim_3')
          .eq('catalog_item_id', productId);
        const measurementRows = asRows(measurementData);
        const stockMeasurement = measurementRows.find((row) => row.role === 'STOCK')
          || measurementRows.find((row) => row.metric === 'volume')
          || measurementRows[0];
        const { data: variationData } = await modStock
          .from('product_variations')
          .select('id, width, thickness, species_id')
          .eq('product_id', productId)
          .eq('hub_company_id', hubCompanyId)
          .order('created_at', { ascending: true });

        const variationRows = asRows(variationData);
        const variationIds = variationRows.map((row) => row.id).filter(Boolean);
        const { data: variationLengthRows } = variationIds.length > 0
          ? await modStock
            .from('product_variation_lengths')
            .select('variation_id, length')
            .in('variation_id', variationIds)
            .order('length', { ascending: true })
          : { data: [] };
        const variationLengths = asRows(variationLengthRows);

        const variationWithLength = variationRows.find((variation) =>
          variationLengths.some((lengthRow) => lengthRow.variation_id === variation.id)
        ) || variationRows[0];
        const variationLength = variationLengths.find((lengthRow) =>
          lengthRow.variation_id === variationWithLength?.id
        );

        let variationSpeciesName: string | null = null;
        if (variationWithLength?.species_id) {
          const { data: speciesData } = await modStock
            .from('species_catalog')
            .select('popular_name, scientific_name')
            .eq('id', variationWithLength.species_id)
            .maybeSingle();
          variationSpeciesName = textField(speciesData, 'popular_name') || textField(speciesData, 'scientific_name') || null;
        }

        const parsedProduct = parseWoodNameFallback(textField(productRecord, 'name'));
        const productMaterial =
          textField(productRecord, 'essence_name') ||
          textField(productRecord, 'material') ||
          variationSpeciesName ||
          parsedProduct.material ||
          textField(productRecord, 'name') ||
          null;
        // Prioridade: medidas escolhidas no orçamento (saldo por comprimento do
        // estoque) → cadastro do produto → medições → variações → nome.
        const productLength = firstNumber(selectedLength, productRecord?.length, stockMeasurement?.dim_3, variationLength?.length, parsedProduct.length);
        const productWidth = firstNumber(selectedWidth, productRecord?.width, stockMeasurement?.dim_1, variationWithLength?.width, parsedProduct.width);
        const productThickness = firstNumber(
          selectedThickness,
          productRecord?.thickness ??
          productRecord?.height ??
          undefined,
          stockMeasurement?.dim_2,
          variationWithLength?.thickness,
          parsedProduct.thickness
        );


        const loteIds = [...new Set(cargaRows.map((row: DbRecord) => row.dof_lote_id).filter(Boolean))];
        const { data: lotesData } = await supabase
          .from(TABLES.DOF_LOTES)
          .select('id, dof_number, color_tag')
          .in('id', loteIds);
        const lotesById = new Map(asRows(lotesData).map((lote) => [lote.id, lote]));

        let remainingToAllocate = Math.max(0, Number(requiredQuantity) || 0);
        const validAllocations = (cargaRows as DbRecord[]).map((carga) => {
          const lote = lotesById.get(carga.dof_lote_id);
          const totalPieces = Number(carga.quantity) || 0;
          const availablePieces = Number(carga.remaining_quantity) || 0;
          const totalVolume = Number(carga.volume_m3) || 0;
          const availableVolume = totalPieces > 0
            ? totalVolume * (availablePieces / totalPieces)
            : totalVolume;
          const suggestedPieces = remainingToAllocate > 0
            ? Math.min(availablePieces, remainingToAllocate)
            : 0;
          remainingToAllocate -= suggestedPieces;

          return {
            carga_id: carga.id,
            dof_lote_id: carga.dof_lote_id,
            dof_number: textField(lote, 'dof_number') || 'DOF sem número',
            color_tag: textField(lote, 'color_tag') || 'sem-cor',
            material: productMaterial,
            available_quantity: availablePieces,
            available_volume_m3: availableVolume,
            allocated_quantity: suggestedPieces,
            allocated_volume_m3: totalPieces > 0
              ? totalVolume * (suggestedPieces / totalPieces)
              : 0,
            length: carga.length != null ? Number(carga.length) : (productLength ?? null),
            width: carga.width != null ? Number(carga.width) : (productWidth ?? null),
            thickness: carga.thickness != null ? Number(carga.thickness) : (productThickness ?? null),
            entry_date: String(carga.entry_date || ''),
          } satisfies DofAllocation;
        });

        setFifoAllocations(validAllocations);

        // Se está editando e já tem DOF selecionado, usar esse
        if (existingDofLoteId && existingQuantity) {
          const existingAlloc = validAllocations.find(
            (a) => a.dof_lote_id === existingDofLoteId
          );
          if (existingAlloc) {
            setAllocations({
              [existingDofLoteId]: existingQuantity,
            });
          } else {
            // Se DOF não está na lista FIFO, adicionar manualmente
            // Buscar dados do lote
            const { data: loteData } = await supabase
              .from(TABLES.DOF_LOTES)
              .select('dof_number, color_tag')
              .eq('id', existingDofLoteId)
              .single();

            if (loteData) {
              // Buscar carga relacionada
              const { data: cargaData } = await supabase
                .from(TABLES.DOF_CARGAS_ERP)
                .select('id, remaining_quantity, entry_date')
                .eq('dof_lote_id', existingDofLoteId)
                .eq('product_id', productId)
                .gt('remaining_quantity', 0)
                .order('entry_date', { ascending: true })
                .limit(1)
                .single();

              if (cargaData) {
                const manualAlloc: DofAllocation = {
                  carga_id: cargaData.id,
                  dof_lote_id: existingDofLoteId,
                  dof_number: loteData.dof_number,
                  color_tag: loteData.color_tag,
                  material: productMaterial,
                  available_quantity: cargaData.remaining_quantity,
                  available_volume_m3: 0,
                  allocated_quantity: existingQuantity,
                  allocated_volume_m3: 0,
                  entry_date: cargaData.entry_date,
                };
                setFifoAllocations([...validAllocations, manualAlloc]);
                setAllocations({
                  [manualAlloc.carga_id]: existingQuantity,
                });
              }
            }
          }
        } else {
          // Pré-selecionar todas as alocações FIFO
          const initialAllocations: Record<string, number> = {};
          validAllocations.forEach((alloc) => {
            if (alloc.allocated_quantity > 0) {
              initialAllocations[alloc.carga_id] = alloc.allocated_quantity;
            }
          });
          setAllocations(initialAllocations);
        }
      }
    } catch (error) {
      console.error('Erro ao buscar alocação FIFO:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredAllocations = fifoAllocations.filter((alloc) => {
    const searchLower = search.toLowerCase();
    return (
      alloc.dof_number.toLowerCase().includes(searchLower) ||
      alloc.color_tag.toLowerCase().includes(searchLower)
    );
  });

  const getColorHex = (colorTag: string) => {
    return COLOR_TAGS.find((c) => c.value === colorTag)?.color || '#6b7280';
  };

  const getAllocatedVolume = (alloc: DofAllocation, pieces: number) => {
    if (alloc.available_quantity <= 0) return 0;
    return alloc.available_volume_m3 * (pieces / alloc.available_quantity);
  };

  const toggleAllocation = (cargaId: string, availableQty: number) => {
    setAllocations((prev) => {
      const newAllocations = { ...prev };
      if (newAllocations[cargaId]) {
        // Desmarcar
        delete newAllocations[cargaId];
      } else {
        // Marcar com quantidade disponível ou quantidade necessária restante
        const totalAllocated = Object.values(newAllocations).reduce((sum, qty) => sum + qty, 0);
        const remaining = requiredQuantity - totalAllocated;
        newAllocations[cargaId] = Math.min(availableQty, remaining > 0 ? remaining : availableQty);
      }
      return newAllocations;
    });
  };

  const updateQuantity = (cargaId: string, quantity: number, maxQuantity: number) => {
    setAllocations((prev) => {
      const newAllocations = { ...prev };
      const qty = Math.max(0, Math.min(quantity, maxQuantity));
      if (qty > 0) {
        newAllocations[cargaId] = qty;
      } else {
        delete newAllocations[cargaId];
      }
      return newAllocations;
    });
  };

  const handleConfirm = () => {
    // Converter allocations para formato esperado
    const selectedAllocations: DofAllocation[] = Object.entries(allocations)
      .map(([cargaId, quantity]) => {
        const alloc = fifoAllocations.find((a) => a.carga_id === cargaId);
        if (alloc) {
          return {
            ...alloc,
            allocated_quantity: quantity,
            allocated_volume_m3: getAllocatedVolume(alloc, quantity),
          };
        }
        return null;
      })
      .filter((a): a is DofAllocation => a !== null);

    onSelect(selectedAllocations);
    onOpenChange(false);
  };

  const totalAllocated = Object.values(allocations).reduce((sum, qty) => sum + qty, 0);
  const totalAllocatedVolume = Object.entries(allocations).reduce((sum, [cargaId, qty]) => {
    const alloc = fifoAllocations.find((a) => a.carga_id === cargaId);
    return sum + (alloc ? getAllocatedVolume(alloc, qty) : 0);
  }, 0);
  const remaining = requiredQuantity - totalAllocated;
  const hasInsufficientStock = fifoAllocations.some(
    (a) => a.dof_number === 'INSUFICIENTE'
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Selecionar Lotes DOF (Múltipla Escolha)</DialogTitle>
          <DialogDescription>
            Selecione os lotes DOF e ajuste as quantidades. A seleção FIFO já vem pré-selecionada.
            {requiredQuantity > 0 && (
              <span className="block mt-1 font-medium text-foreground">
                Quantidade necessária: {requiredQuantity.toFixed(0)} peça(s)
                {totalAllocated > 0 && (
                  <span className={remaining === 0 ? 'text-green-600' : 'text-orange-600'}>
                    {' '}
                    | Alocada: {totalAllocated.toFixed(0)} peça(s) / {totalAllocatedVolume.toFixed(3)} m³
                    {remaining !== 0 && ` | Restante: ${remaining.toFixed(0)} peça(s)`}
                  </span>
                )}
              </span>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por nº DOF, cor ou espécie..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        {hasInsufficientStock && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Quantidade insuficiente em cargas DOF disponíveis. Alguns lotes podem não ter saldo
              suficiente.
            </AlertDescription>
          </Alert>
        )}

        <div className="flex-1 overflow-y-auto space-y-2">
          {isLoading && (
            <div className="text-center py-8 text-muted-foreground">
              Carregando alocação FIFO...
            </div>
          )}

          {!isLoading && filteredAllocations.length === 0 && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Nenhuma carga DOF disponível encontrada para este produto.
                <br />
                Registre uma nova carga na tela de Estoque.
              </AlertDescription>
            </Alert>
          )}

          {filteredAllocations.map((alloc) => {
            const isSelected = !!allocations[alloc.carga_id];
            const allocatedQty = allocations[alloc.carga_id] || 0;
            const isFifoRecommended = fifoAllocations.some(
              (a) => a.carga_id === alloc.carga_id && a.allocated_quantity > 0
            );

            return (
              <div
                key={alloc.dof_lote_id}
                className={`
                  w-full p-4 border rounded-lg transition-colors
                  ${isSelected ? 'border-primary bg-accent' : 'border-border'}
                  ${isFifoRecommended ? 'ring-2 ring-primary/20' : ''}
                `}
              >
                <div className="flex items-start gap-4">
                  <div className="pt-1">
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => toggleAllocation(alloc.carga_id, alloc.available_quantity)}
                    />
                  </div>

                  <div className="flex-1 space-y-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-6 h-6 rounded-full border-2"
                        style={{ backgroundColor: getColorHex(alloc.color_tag) }}
                      />
                      <div>
                        <div className="font-mono font-semibold flex items-center gap-2">
                          {alloc.dof_number}
                          {isFifoRecommended && (
                            <Badge variant="default" className="text-xs">
                              FIFO
                            </Badge>
                          )}
                        </div>
                        <div className="text-sm text-muted-foreground capitalize">
                          {alloc.color_tag}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm text-muted-foreground">Disponível</label>
                        <div className="font-medium">
                          {alloc.available_quantity.toFixed(0)} peças / {alloc.available_volume_m3.toFixed(3)} m³
                        </div>
                      </div>
                      <div>
                        <label className="text-sm text-muted-foreground">Data Entrada</label>
                        <div className="font-medium">
                          {new Date(alloc.entry_date).toLocaleDateString('pt-BR')}
                        </div>
                      </div>
                    </div>

                    <div className="text-sm text-muted-foreground">
                      {alloc.material && <span className="block">Material: {alloc.material}</span>}
                      Medidas: C {alloc.length ?? '-'} m | L {alloc.width ?? '-'} cm | A {alloc.thickness ?? '-'} cm
                    </div>

                    {isSelected && (
                      <div className="flex items-center gap-2 pt-2 border-t">
                        <label className="text-sm font-medium whitespace-nowrap">
                          Peças a usar:
                        </label>
                        <Input
                          type="number"
                          min="0"
                          max={alloc.available_quantity}
                          step="1"
                          value={allocatedQty || ''}
                          onChange={(e) =>
                            updateQuantity(
                              alloc.carga_id,
                              parseFloat(e.target.value) || 0,
                              alloc.available_quantity
                            )
                          }
                          className="w-32"
                        />
                        <span className="text-sm text-muted-foreground">
                          peças / {getAllocatedVolume(alloc, allocatedQty).toFixed(3)} m³
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex justify-between items-center pt-4 border-t">
          <div className="text-sm text-muted-foreground">
            {Object.keys(allocations).length} lote(s) selecionado(s)
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button
              onClick={handleConfirm}
              disabled={totalAllocated <= 0 || (remaining > 0 && remaining > 0.01)}
            >
              <CheckCircle2 className="h-4 w-4 mr-2" />
              Confirmar ({totalAllocated.toFixed(0)} peças / {totalAllocatedVolume.toFixed(3)} m³)
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
