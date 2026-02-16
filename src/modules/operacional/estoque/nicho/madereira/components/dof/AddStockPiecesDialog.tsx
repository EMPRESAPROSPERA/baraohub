import { useState, useMemo } from 'react';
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
import { Textarea } from '@/core/ui/library/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/core/ui/library/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/core/ui/library/table';
import { Card, CardContent } from '@/core/ui/library/card';
import { ScrollArea } from '@/core/ui/library/scroll-area';
import { Plus, Trash2, Package } from 'lucide-react';
import { useCompanyProducts } from '@/modules/operacional/catalogo/nicho/madereira/hooks/useCompanyProducts';
import { useProductVariations } from '@/modules/operacional/catalogo/nicho/madereira/hooks/useProductVariations';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useAddStockPieces } from '../../hooks/useAddStockPieces';
import type { DofLote, StockPiece } from '../../types/dof.types';
import { COLOR_TAGS } from '../../types/dof.types';

interface AddStockPiecesDialogProps {
  lote: DofLote;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddStockPiecesDialog({ lote, open, onOpenChange }: AddStockPiecesDialogProps) {
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;
  const { data: products } = useCompanyProducts(companyId || null);
  const addPieces = useAddStockPieces();

  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [selectedVariationId, setSelectedVariationId] = useState<string>('none');
  
  const { variations } = useProductVariations(selectedProductId);

  // Update pieces when variation changes
  const handleVariationChange = (variationId: string) => {
    setSelectedVariationId(variationId);
    if (variationId && variationId !== 'none') {
      const variation = variations.find(v => v.id === variationId);
      if (variation) {
        setPieces(pieces.map(p => ({
          ...p,
          width: variation.width,
          thickness: variation.thickness
        })));
      }
    }
  };

  const [pieces, setPieces] = useState<StockPiece[]>([
    { product_id: '', length: 0, width: 0, thickness: 0, quantity: 1, unit: 'un' },
  ]);
  const [notes, setNotes] = useState('');

  // Filtrar produtos pela essência do lote DOF
  const eligibleProducts = useMemo(() => {
    if (!products || !lote.wood_species) return [];
    return products.filter(
      (p) => p.wood_essence?.toLowerCase() === lote.wood_species?.toLowerCase()
    );
  }, [products, lote.wood_species]);

  // Calcular volume total em m³
  const totalVolume = useMemo(() => {
    return pieces.reduce((sum, piece) => {
      const lengthM = piece.length || 0;
      const widthM = (piece.width || 0) / 100;
      const thicknessM = (piece.thickness || 0) / 100;
      const volume = lengthM * widthM * thicknessM * piece.quantity;
      return sum + volume;
    }, 0);
  }, [pieces]);

  const totalPieces = useMemo(() => {
    return pieces.reduce((sum, p) => sum + (p.quantity || 0), 0);
  }, [pieces]);

  const canSubmit = 
    selectedProductId && 
    pieces.length > 0 && 
    pieces.every(p => p.length > 0 && p.quantity > 0) &&
    totalVolume <= lote.current_quantity;

  const addPiece = () => {
    let width = 0;
    let thickness = 0;

    if (selectedVariationId && selectedVariationId !== 'none') {
      const variation = variations?.find(v => v.id === selectedVariationId);
      if (variation) {
        width = variation.width;
        thickness = variation.thickness;
      }
    }

    setPieces([
      ...pieces,
      { product_id: '', length: 0, width, thickness, quantity: 1, unit: 'un' },
    ]);
  };

  const removePiece = (index: number) => {
    setPieces(pieces.filter((_, i) => i !== index));
  };

  const updatePiece = (index: number, field: keyof StockPiece, value: any) => {
    const updated = [...pieces];
    updated[index] = { ...updated[index], [field]: value };
    setPieces(updated);
  };

  const handleSubmit = async () => {
    if (!canSubmit) return;

    try {
      await addPieces.mutateAsync({
        dof_lote_id: lote.id,
        product_id: selectedProductId,
        pieces: pieces.map(p => ({
          ...p,
          product_id: selectedProductId,
        })),
        notes,
      });

      onOpenChange(false);
      // Reset form
      setSelectedProductId('');
      setPieces([{ product_id: '', length: 0, width: 0, thickness: 0, quantity: 1, unit: 'un' }]);
      setNotes('');
    } catch (error) {
      // Error handled by mutation
    }
  };

  const getColorHex = (colorTag: string) => {
    return COLOR_TAGS.find(c => c.value === colorTag)?.color || '#6b7280';
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[95vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="p-6 pb-0">
          <DialogTitle className="flex items-center gap-3">
            <div
              className="w-8 h-8 rounded-full border-2"
              style={{ backgroundColor: getColorHex(lote.color_tag) }}
            />
            <div>
              <div>Lançar Peças no Estoque</div>
              <div className="text-sm font-normal text-muted-foreground">
                Lote DOF: {lote.dof_number} • {lote.wood_species}
              </div>
            </div>
          </DialogTitle>
          <DialogDescription>
            Adicione as peças cortadas deste lote DOF ao estoque de produtos
          </DialogDescription>
          </DialogHeader>

        <ScrollArea className="flex-1 px-6 pb-6 mt-6">
          <div className="space-y-6 pr-4">
          {/* Seletor de Produto */}
          <div className="space-y-2">
            <Label htmlFor="product">Produto Destino *</Label>
            <Select value={selectedProductId} onValueChange={setSelectedProductId}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o produto" />
              </SelectTrigger>
              <SelectContent>
                {eligibleProducts.length === 0 ? (
                  <div className="p-2 text-sm text-muted-foreground">
                    Nenhum produto encontrado com a essência "{lote.wood_species}"
                  </div>
                ) : (
                  eligibleProducts.map((product) => (
                    <SelectItem key={product.id} value={product.id}>
                      {product.name} ({product.sku || 'Sem SKU'})
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            {eligibleProducts.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Apenas produtos com essência "{lote.wood_species}" podem receber peças deste lote
              </p>
            )}
          </div>

          {/* Seletor de Variação (Bitola) */}
            {selectedProductId && variations && variations.length > 0 && (
                <div className="space-y-2">
                    <Label htmlFor="variation">Bitola (Opcional)</Label>
                    <Select value={selectedVariationId} onValueChange={handleVariationChange}>
                        <SelectTrigger>
                            <SelectValue placeholder="Selecione a bitola para padronizar" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="none">Nenhuma / Personalizado</SelectItem>
                            {variations.map((variation) => (
                                <SelectItem key={variation.id} value={variation.id}>
                                    {variation.thickness} x {variation.width} cm
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                        Selecionar uma bitola preencherá automaticamente largura e espessura das novas peças.
                    </p>
                </div>
            )}


          {/* Tabela de Peças */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Peças *</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addPiece}
              >
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Peça
              </Button>
            </div>
            
            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Comprimento (m)</TableHead>
                    <TableHead>Largura (cm)</TableHead>
                    <TableHead>Espessura (cm)</TableHead>
                    <TableHead>Quantidade</TableHead>
                    <TableHead>Volume (m³)</TableHead>
                    <TableHead className="w-[50px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pieces.map((piece, index) => {
                    const lengthM = piece.length || 0;
                    const widthM = (piece.width || 0) / 100;
                    const thicknessM = (piece.thickness || 0) / 100;
                    const volume = lengthM * widthM * thicknessM * piece.quantity;

                    return (
                      <TableRow key={index}>
                        <TableCell>
                          <Input
                            type="number"
                            step="0.01"
                            min="0"
                            value={piece.length || ''}
                            onChange={(e) => updatePiece(index, 'length', parseFloat(e.target.value) || 0)}
                            placeholder="0.00"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            step="0.1"
                            min="0"
                            value={piece.width || ''}
                            onChange={(e) => updatePiece(index, 'width', parseFloat(e.target.value) || 0)}
                            placeholder="0.0"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            step="0.1"
                            min="0"
                            value={piece.thickness || ''}
                            onChange={(e) => updatePiece(index, 'thickness', parseFloat(e.target.value) || 0)}
                            placeholder="0.0"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            min="1"
                            value={piece.quantity || ''}
                            onChange={(e) => updatePiece(index, 'quantity', parseInt(e.target.value) || 1)}
                          />
                        </TableCell>
                        <TableCell>
                          <span className="font-mono text-sm">
                            {volume.toFixed(4)}
                          </span>
                        </TableCell>
                        <TableCell>
                          {pieces.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => removePiece(index)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* Card de Resumo */}
          <Card>
            <CardContent className="pt-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <div className="text-sm text-muted-foreground">Total de Peças</div>
                  <div className="text-2xl font-bold">{totalPieces}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Volume Total</div>
                  <div className="text-2xl font-bold">{totalVolume.toFixed(3)} m³</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Disponível no DOF</div>
                  <div className="text-2xl font-bold">{lote.current_quantity.toFixed(3)} m³</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Após Lançamento</div>
                  <div className={`text-2xl font-bold ${totalVolume > lote.current_quantity ? 'text-destructive' : ''}`}>
                    {Math.max(0, lote.current_quantity - totalVolume).toFixed(3)} m³
                  </div>
                </div>
              </div>
              {totalVolume > lote.current_quantity && (
                <div className="mt-4 p-3 bg-destructive/10 text-destructive text-sm rounded-lg">
                  ⚠️ Volume total excede o disponível no lote DOF
                </div>
              )}
            </CardContent>
          </Card>

          {/* Observações */}
          <div className="space-y-2">
            <Label htmlFor="notes">Observações</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Informações adicionais sobre este lançamento..."
              rows={3}
            />
          </div>

          {/* Botões */}
          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={addPieces.isPending}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!canSubmit || addPieces.isPending}
            >
              <Package className="h-4 w-4 mr-2" />
              {addPieces.isPending ? 'Lançando...' : 'Confirmar Lançamento'}
            </Button>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

