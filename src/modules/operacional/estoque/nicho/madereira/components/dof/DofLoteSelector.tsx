import { useState, useEffect } from 'react';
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
import { Search, AlertCircle, CheckCircle2 } from 'lucide-react';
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
  available_quantity: number;
  allocated_quantity: number;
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
}

export function DofLoteSelector({
  productId,
  open,
  onOpenChange,
  onSelect,
  requiredQuantity = 0,
  unit = 'un',
  existingDofLoteId,
  existingQuantity,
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
  }, [open, productId, hubCompanyId, requiredQuantity]);

  const loadFifoAllocation = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.rpc('fn_calculate_dof_allocation_fifo', {
        p_product_id: productId,
        p_quantity_needed: requiredQuantity,
        p_hub_company_id: hubCompanyId,
      });

      if (error) {
        console.error('Erro ao calcular alocação FIFO:', error);
        return;
      }

      if (data && data.length > 0) {
        // Filtrar apenas alocações válidas (não INSUFICIENTE)
        const validAllocations = data.filter(
          (a: DofAllocation) => a.dof_number !== 'INSUFICIENTE'
        ) as DofAllocation[];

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
                  available_quantity: cargaData.remaining_quantity,
                  allocated_quantity: existingQuantity,
                  entry_date: cargaData.entry_date,
                };
                setFifoAllocations([...validAllocations, manualAlloc]);
                setAllocations({
                  [existingDofLoteId]: existingQuantity,
                });
              }
            }
          }
        } else {
          // Pré-selecionar todas as alocações FIFO
          const initialAllocations: Record<string, number> = {};
          validAllocations.forEach((alloc) => {
            initialAllocations[alloc.dof_lote_id] = alloc.allocated_quantity;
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

  const toggleAllocation = (dofLoteId: string, availableQty: number) => {
    setAllocations((prev) => {
      const newAllocations = { ...prev };
      if (newAllocations[dofLoteId]) {
        // Desmarcar
        delete newAllocations[dofLoteId];
      } else {
        // Marcar com quantidade disponível ou quantidade necessária restante
        const totalAllocated = Object.values(newAllocations).reduce((sum, qty) => sum + qty, 0);
        const remaining = requiredQuantity - totalAllocated;
        newAllocations[dofLoteId] = Math.min(availableQty, remaining > 0 ? remaining : availableQty);
      }
      return newAllocations;
    });
  };

  const updateQuantity = (dofLoteId: string, quantity: number, maxQuantity: number) => {
    setAllocations((prev) => {
      const newAllocations = { ...prev };
      const qty = Math.max(0, Math.min(quantity, maxQuantity));
      if (qty > 0) {
        newAllocations[dofLoteId] = qty;
      } else {
        delete newAllocations[dofLoteId];
      }
      return newAllocations;
    });
  };

  const handleConfirm = () => {
    // Converter allocations para formato esperado
    const selectedAllocations: DofAllocation[] = Object.entries(allocations)
      .map(([dofLoteId, quantity]) => {
        const alloc = fifoAllocations.find((a) => a.dof_lote_id === dofLoteId);
        if (alloc) {
          return {
            ...alloc,
            allocated_quantity: quantity,
          };
        }
        return null;
      })
      .filter((a): a is DofAllocation => a !== null);

    onSelect(selectedAllocations);
    onOpenChange(false);
  };

  const totalAllocated = Object.values(allocations).reduce((sum, qty) => sum + qty, 0);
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
                Quantidade necessária: {requiredQuantity.toFixed(2)} {unit}
                {totalAllocated > 0 && (
                  <span className={remaining === 0 ? 'text-green-600' : 'text-orange-600'}>
                    {' '}
                    | Alocada: {totalAllocated.toFixed(2)} {unit}
                    {remaining !== 0 && ` | Restante: ${remaining.toFixed(2)} ${unit}`}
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
            const isSelected = !!allocations[alloc.dof_lote_id];
            const allocatedQty = allocations[alloc.dof_lote_id] || 0;
            const isFifoRecommended = fifoAllocations.some(
              (a) => a.dof_lote_id === alloc.dof_lote_id && a.allocated_quantity > 0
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
                      onCheckedChange={() => toggleAllocation(alloc.dof_lote_id, alloc.available_quantity)}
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
                          {alloc.available_quantity.toFixed(2)} {unit}
                        </div>
                      </div>
                      <div>
                        <label className="text-sm text-muted-foreground">Data Entrada</label>
                        <div className="font-medium">
                          {new Date(alloc.entry_date).toLocaleDateString('pt-BR')}
                        </div>
                      </div>
                    </div>

                    {isSelected && (
                      <div className="flex items-center gap-2 pt-2 border-t">
                        <label className="text-sm font-medium whitespace-nowrap">
                          Quantidade a usar:
                        </label>
                        <Input
                          type="number"
                          min="0"
                          max={alloc.available_quantity}
                          step="0.01"
                          value={allocatedQty || ''}
                          onChange={(e) =>
                            updateQuantity(
                              alloc.dof_lote_id,
                              parseFloat(e.target.value) || 0,
                              alloc.available_quantity
                            )
                          }
                          className="w-32"
                        />
                        <span className="text-sm text-muted-foreground">{unit}</span>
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
              Confirmar ({totalAllocated.toFixed(2)} {unit})
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
