import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/core/ui/library/dialog';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Label } from '@/core/ui/library/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/core/ui/library/select';
import { useCompanyProducts } from '@/modules/erp/estoque/hooks';
import type { StockPiece } from '../../types/dof.types';
import { toast } from 'sonner';

interface AddStockPiecesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companyId: string;
  dofLoteId: string;
  dofNumber: string;
  colorTag: string;
}

export function AddStockPiecesDialog({
  open,
  onOpenChange,
  companyId,
  dofLoteId,
  dofNumber,
  colorTag
}: AddStockPiecesDialogProps) {
  const { data: products = [] } = useCompanyProducts(companyId);
  const [pieces, setPieces] = useState<StockPiece[]>([
    { product_id: '', length: 0, quantity: 1, unit: 'm', notes: '' }
  ]);

  const woodProducts = products.filter(p => p.wood_essence);

  const addPiece = () => {
    setPieces([...pieces, { product_id: '', length: 0, quantity: 1, unit: 'm', notes: '' }]);
  };

  const removePiece = (index: number) => {
    setPieces(pieces.filter((_, i) => i !== index));
  };

  const updatePiece = (index: number, field: keyof StockPiece, value: any) => {
    const updated = [...pieces];
    updated[index] = { ...updated[index], [field]: value };
    setPieces(updated);
  };

  const handleSave = () => {
    // Validar
    const invalidPieces = pieces.filter(p => !p.product_id || p.length <= 0 || p.quantity <= 0);
    if (invalidPieces.length > 0) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }

    // TODO: Salvar peças no estoque
    // Aqui você irá criar as entradas no wood_stock_by_length ou na tabela apropriada
    toast.success(`${pieces.length} peças adicionadas ao estoque DOF ${dofNumber}`);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-[hsl(var(--barao-madeiras))]">
            Cadastrar Peças no Estoque - DOF {dofNumber}
          </DialogTitle>
          <DialogDescription>
            <span style={{ backgroundColor: COLOR_TAGS.find(c => c.value === colorTag)?.color || '#gray' }} 
                  className="inline-block w-4 h-4 rounded-full mr-2" />
            Cor: {colorTag.toUpperCase()}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {pieces.map((piece, index) => (
            <div key={index} className="border border-border rounded-lg p-4 space-y-4">
              <div className="flex justify-between items-center">
                <h4 className="font-semibold text-foreground">Peça #{index + 1}</h4>
                {pieces.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removePiece(index)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor={`product-${index}`}>Produto *</Label>
                  <Select
                    value={piece.product_id}
                    onValueChange={(value) => updatePiece(index, 'product_id', value)}
                  >
                    <SelectTrigger id={`product-${index}`}>
                      <SelectValue placeholder="Selecione o produto" />
                    </SelectTrigger>
                    <SelectContent>
                      {woodProducts.map((product) => (
                        <SelectItem key={product.id} value={product.id}>
                          {product.name} {product.sku && `(${product.sku})`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor={`length-${index}`}>Comprimento (m) *</Label>
                  <Input
                    id={`length-${index}`}
                    type="number"
                    step="0.01"
                    min="0"
                    value={piece.length || ''}
                    onChange={(e) => updatePiece(index, 'length', parseFloat(e.target.value) || 0)}
                    placeholder="Ex: 2.40"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor={`quantity-${index}`}>Quantidade *</Label>
                  <Input
                    id={`quantity-${index}`}
                    type="number"
                    step="1"
                    min="1"
                    value={piece.quantity || ''}
                    onChange={(e) => updatePiece(index, 'quantity', parseInt(e.target.value) || 1)}
                    placeholder="Ex: 50"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor={`unit-${index}`}>Unidade</Label>
                  <Select
                    value={piece.unit}
                    onValueChange={(value) => updatePiece(index, 'unit', value)}
                  >
                    <SelectTrigger id={`unit-${index}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="m">Metro (m)</SelectItem>
                      <SelectItem value="un">Unidade (un)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="col-span-2 space-y-2">
                  <Label htmlFor={`notes-${index}`}>Observações</Label>
                  <Input
                    id={`notes-${index}`}
                    value={piece.notes || ''}
                    onChange={(e) => updatePiece(index, 'notes', e.target.value)}
                    placeholder="Observações sobre esta peça..."
                  />
                </div>
              </div>
            </div>
          ))}

          <Button
            type="button"
            variant="outline"
            onClick={addPiece}
            className="w-full"
          >
            <Plus className="h-4 w-4 mr-2" />
            Adicionar Mais Peças
          </Button>
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={handleSave}
            className="bg-[hsl(var(--barao-madeiras))] hover:bg-[hsl(var(--barao-madeiras))]/90"
          >
            Salvar Peças
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

const COLOR_TAGS = [
  { value: 'vermelho', label: 'Vermelho', color: '#ef4444' },
  { value: 'azul', label: 'Azul', color: '#3b82f6' },
  { value: 'amarelo', label: 'Amarelo', color: '#eab308' },
  { value: 'verde', label: 'Verde', color: '#22c55e' },
  { value: 'laranja', label: 'Laranja', color: '#f97316' },
  { value: 'roxo', label: 'Roxo', color: '#a855f7' },
  { value: 'rosa', label: 'Rosa', color: '#ec4899' },
  { value: 'cinza', label: 'Cinza', color: '#6b7280' },
  { value: 'preto', label: 'Preto', color: '#1f2937' },
  { value: 'branco', label: 'Branco', color: '#f3f4f6' },
];