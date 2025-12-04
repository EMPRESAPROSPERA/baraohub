import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Input } from '@/core/ui/library/input';
import { Label } from '@/core/ui/library/label';
import { Badge } from '@/core/ui/library/badge';
import { Button } from '@/core/ui/library/button';
import { Checkbox } from '@/core/ui/library/checkbox';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { useDofStockByProduct } from '../../hooks/useDofStockByProduct';
import { AlertCircle, Package } from 'lucide-react';

export interface DofAllocation {
  carga_id: string;
  dof_number: string;
  quantity: number;
  max_quantity: number;
}

interface DofAllocationSelectorProps {
  productId: string;
  companyId: string;
  totalQuantityNeeded: number;
  onAllocationChange: (allocations: DofAllocation[]) => void;
}

export function DofAllocationSelector({
  productId,
  companyId,
  totalQuantityNeeded,
  onAllocationChange,
}: DofAllocationSelectorProps) {
  const { data: availableCargas, isLoading } = useDofStockByProduct(productId, companyId);
  const [allocations, setAllocations] = useState<Map<string, number>>(new Map());
  const [selectedCargas, setSelectedCargas] = useState<Set<string>>(new Set());

  // Calcular totais
  const totalAllocated = Array.from(allocations.values()).reduce((sum, qty) => sum + qty, 0);
  const remainingToAllocate = totalQuantityNeeded - totalAllocated;
  const isValid = totalAllocated === totalQuantityNeeded;

  // Atualizar pai quando allocations mudar
  useEffect(() => {
    const allocationList: DofAllocation[] = Array.from(selectedCargas)
      .filter((cargaId) => {
        const qty = allocations.get(cargaId) || 0;
        return qty > 0;
      })
      .map((cargaId) => {
        const carga = availableCargas?.find((c) => c.dof_lote_id === cargaId);
        return {
          carga_id: cargaId,
          dof_number: carga?.dof_number || '',
          quantity: allocations.get(cargaId) || 0,
          max_quantity: carga?.remaining_quantity || 0,
        };
      });

    onAllocationChange(allocationList);
  }, [allocations, selectedCargas, availableCargas, onAllocationChange]);

  const handleToggleCarga = (cargaId: string, isChecked: boolean) => {
    const newSelected = new Set(selectedCargas);
    
    if (isChecked) {
      newSelected.add(cargaId);
      
      // Sugerir quantidade inicial (mínimo entre disponível e restante necessário)
      const carga = availableCargas?.find((c) => c.dof_lote_id === cargaId);
      if (carga) {
        const suggestedQty = Math.min(carga.remaining_quantity, remainingToAllocate);
        const newAllocations = new Map(allocations);
        newAllocations.set(cargaId, suggestedQty);
        setAllocations(newAllocations);
      }
    } else {
      newSelected.delete(cargaId);
      const newAllocations = new Map(allocations);
      newAllocations.delete(cargaId);
      setAllocations(newAllocations);
    }
    
    setSelectedCargas(newSelected);
  };

  const handleQuantityChange = (cargaId: string, value: string) => {
    const qty = parseInt(value) || 0;
    const carga = availableCargas?.find((c) => c.dof_lote_id === cargaId);
    
    if (carga && qty >= 0 && qty <= carga.remaining_quantity) {
      const newAllocations = new Map(allocations);
      newAllocations.set(cargaId, qty);
      setAllocations(newAllocations);
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Carregando cargas DOF disponíveis...</CardTitle>
        </CardHeader>
      </Card>
    );
  }

  if (!availableCargas || availableCargas.length === 0) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Nenhuma carga DOF disponível para este produto. 
          Verifique se há DOFs cadastrados com estoque disponível.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Package className="h-5 w-5" />
          Seleção Manual de Cargas DOF
        </CardTitle>
        <CardDescription>
          Selecione as cargas DOF específicas e defina a quantidade a sair de cada uma
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Status da alocação */}
        <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
          <div className="space-y-1">
            <p className="text-sm font-medium">
              Total Necessário: <span className="text-lg">{totalQuantityNeeded}</span>
            </p>
            <p className="text-sm text-muted-foreground">
              Alocado: {totalAllocated} | Restante: {remainingToAllocate}
            </p>
          </div>
          {isValid ? (
            <Badge variant="default" className="bg-green-500">
              ✓ Completo
            </Badge>
          ) : remainingToAllocate < 0 ? (
            <Badge variant="destructive">
              Excedeu em {Math.abs(remainingToAllocate)}
            </Badge>
          ) : (
            <Badge variant="secondary">
              Faltam {remainingToAllocate}
            </Badge>
          )}
        </div>

        {/* Lista de cargas disponíveis */}
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {availableCargas.map((carga) => {
            const isSelected = selectedCargas.has(carga.dof_lote_id);
            const allocatedQty = allocations.get(carga.dof_lote_id) || 0;

            return (
              <div
                key={carga.dof_lote_id}
                className={`p-4 border rounded-lg space-y-3 transition-colors ${
                  isSelected ? 'border-primary bg-primary/5' : 'border-border'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <Checkbox
                      id={`carga-${carga.dof_lote_id}`}
                      checked={isSelected}
                      onCheckedChange={(checked) =>
                        handleToggleCarga(carga.dof_lote_id, checked as boolean)
                      }
                    />
                    <div className="space-y-1">
                      <Label
                        htmlFor={`carga-${carga.dof_lote_id}`}
                        className="text-base font-medium cursor-pointer"
                      >
                        DOF: {carga.dof_number}
                      </Label>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Badge
                          variant="outline"
                          style={{ backgroundColor: carga.color_tag }}
                          className="text-white"
                        >
                          {carga.color_tag}
                        </Badge>
                        <span>Entrada: {new Date(carga.first_entry_date).toLocaleDateString('pt-BR')}</span>
                      </div>
                      <p className="text-sm">
                        Disponível: <span className="font-medium">{carga.remaining_quantity}</span> peças
                        {' '}({carga.total_volume_m3.toFixed(3)}m³)
                      </p>
                    </div>
                  </div>
                </div>

                {isSelected && (
                  <div className="pl-10">
                    <Label htmlFor={`qty-${carga.dof_lote_id}`} className="text-sm">
                      Quantidade a sair desta carga
                    </Label>
                    <div className="flex items-center gap-2 mt-1">
                      <Input
                        id={`qty-${carga.dof_lote_id}`}
                        type="number"
                        min="0"
                        max={carga.remaining_quantity}
                        value={allocatedQty}
                        onChange={(e) => handleQuantityChange(carga.dof_lote_id, e.target.value)}
                        className="w-32"
                      />
                      <span className="text-sm text-muted-foreground">
                        / {carga.remaining_quantity} disponíveis
                      </span>
                      {allocatedQty === carga.remaining_quantity && (
                        <Badge variant="secondary" className="ml-auto">
                          Total
                        </Badge>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {!isValid && totalAllocated > 0 && (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {remainingToAllocate > 0
                ? `Você ainda precisa alocar ${remainingToAllocate} peças.`
                : `Você alocou ${Math.abs(remainingToAllocate)} peças a mais que o necessário.`}
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}


