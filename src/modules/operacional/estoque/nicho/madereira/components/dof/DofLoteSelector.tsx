import { useState } from 'react';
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
import { Search, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import type { DofLote } from '../../types/dof.types';
import { useActiveDofLotesByProduct } from '../../hooks/useDofLotes';
import { COLOR_TAGS } from '../../types/dof.types';

interface DofLoteSelectorProps {
  productId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (lote: DofLote) => void;
  requiredQuantity?: number;
  unit?: string;
}

export function DofLoteSelector({
  productId,
  open,
  onOpenChange,
  onSelect,
  requiredQuantity,
  unit,
}: DofLoteSelectorProps) {
  const [search, setSearch] = useState('');
  const { data: lotes, isLoading } = useActiveDofLotesByProduct(productId);

  const filteredLotes = lotes?.filter((lote) => {
    const searchLower = search.toLowerCase();
    return (
      lote.dof_number.toLowerCase().includes(searchLower) ||
      lote.color_tag.toLowerCase().includes(searchLower) ||
      lote.wood_species?.toLowerCase().includes(searchLower)
    );
  });

  const getColorHex = (colorTag: string) => {
    return COLOR_TAGS.find(c => c.value === colorTag)?.color || '#6b7280';
  };

  const handleSelect = (lote: DofLote) => {
    if (requiredQuantity && lote.current_quantity < requiredQuantity) {
      return; // Não permite selecionar se não tiver saldo suficiente
    }
    onSelect(lote);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Selecionar Lote DOF</DialogTitle>
          <DialogDescription>
            Escolha de qual lote DOF sairá a madeira para este item
            {requiredQuantity && unit && (
              <span className="block mt-1 font-medium text-foreground">
                Quantidade necessária: {requiredQuantity.toFixed(2)} {unit}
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

        <div className="flex-1 overflow-y-auto space-y-2">
          {isLoading && (
            <div className="text-center py-8 text-muted-foreground">
              Carregando lotes...
            </div>
          )}

          {!isLoading && filteredLotes?.length === 0 && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Nenhum lote DOF ativo encontrado para este produto.
                <br />
                Registre uma nova carga na tela de Estoque.
              </AlertDescription>
            </Alert>
          )}

          {filteredLotes?.map((lote) => {
            const hasEnoughStock = !requiredQuantity || lote.current_quantity >= requiredQuantity;
            
            return (
              <button
                key={lote.id}
                onClick={() => handleSelect(lote)}
                disabled={!hasEnoughStock}
                className={`
                  w-full p-4 border rounded-lg text-left transition-colors
                  ${hasEnoughStock
                    ? 'hover:border-primary hover:bg-accent cursor-pointer'
                    : 'opacity-50 cursor-not-allowed border-dashed'
                  }
                `}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-6 h-6 rounded-full border-2"
                        style={{ backgroundColor: getColorHex(lote.color_tag) }}
                      />
                      <div>
                        <div className="font-mono font-semibold">{lote.dof_number}</div>
                        <div className="text-sm text-muted-foreground capitalize">
                          {lote.color_tag}
                        </div>
                      </div>
                    </div>

                    {lote.wood_species && (
                      <div className="text-sm">
                        <span className="text-muted-foreground">Espécie:</span>{' '}
                        <span className="font-medium">{lote.wood_species}</span>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <Badge variant="outline">
                        Saldo: {lote.current_quantity.toFixed(2)} {lote.unit}
                      </Badge>
                      {!hasEnoughStock && (
                        <Badge variant="destructive">Saldo Insuficiente</Badge>
                      )}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-sm text-muted-foreground">Data Entrada</div>
                    <div className="font-medium">
                      {new Date(lote.entry_date).toLocaleDateString('pt-BR')}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex justify-end pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
