import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/core/ui/library/select';
import { Label } from '@/core/ui/library/label';
import { Card } from '@/core/ui/library/card';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface StockPieceDistribution {
  product_id: string;
  product_name: string;
  length: number;
  width: number;
  thickness: number;
  quantity: number;
}

interface StockDistributionSectionProps {
  companyId: string;
  maxVolume: number;
  speciesId?: string; // ID da espécie selecionada no formulário
  processingType?: string; // Tipo de processamento selecionado
  onDistributionChange: (distribution: StockPieceDistribution[]) => void;
}

export function StockDistributionSection({ 
  companyId, 
  maxVolume,
  speciesId,
  processingType,
  onDistributionChange 
}: StockDistributionSectionProps) {
  const [pieces, setPieces] = useState<StockPieceDistribution[]>([]);

  // Buscar produtos do estoque filtrados por espécie e tipo de processamento
  const { data: products = [] } = useQuery({
    queryKey: ['products-for-distribution', companyId, speciesId, processingType],
    queryFn: async () => {
      if (!speciesId) {
        // Se não houver espécie selecionada, não retornar produtos
        return [];
      }

      // Primeiro, buscar o nome popular da espécie selecionada no DOF
      const { data: speciesData, error: speciesError } = await supabase
        .from('mod_estoque_especies_catalogo')
        .select('popular_name')
        .eq('id', speciesId)
        .single();

      if (speciesError || !speciesData) {
        console.error('Erro ao buscar espécie:', speciesError);
        return [];
      }

      const speciesPopularName = speciesData.popular_name;

      // Buscar produtos que:
      // 1. São da mesma espécie (nome popular)
      // 2. Opcionalmente do tipo de processamento selecionado (se houver)
      // 3. São madeiras nativas
      let query = supabase
        .from('mod_estoque_produto')
        .select(`
          id, 
          name, 
          sku,
          processing_type,
          madeira:madeira_id(
            id,
            nome_popular,
            tipo_origem
          )
        `)
        .eq('hub_company_id', companyId)
        .eq('is_active', true)
        .not('madeira_id', 'is', null); // Apenas produtos com madeira vinculada

      // Aplicar filtro de processing_type apenas se estiver selecionado E houver produtos com esse campo preenchido
      if (processingType) {
        query = query.eq('processing_type', processingType);
      }

      query = query.order('name');

      const { data, error } = await query;

      if (error) throw error;
      
      // Filtrar apenas madeiras nativas da espécie selecionada (por nome popular)
      const filtered = (data || []).filter(p => {
        const madeiraData = Array.isArray(p.madeira) ? p.madeira[0] : p.madeira;
        // Verificar se é nativa E se o nome popular coincide com a espécie do DOF
        return madeiraData?.tipo_origem === 'nativa' && 
               madeiraData?.nome_popular?.toLowerCase() === speciesPopularName.toLowerCase();
      });
      
      return filtered.map(p => ({
        id: p.id,
        name: p.name,
        sku: p.sku
      }));
    },
    enabled: !!companyId && !!speciesId,
  });

  // Calcular volume total das peças
  const calculateTotalVolume = (pieces: StockPieceDistribution[]): number => {
    return pieces.reduce((sum, piece) => {
      const lengthM = piece.length;
      const widthM = piece.width / 100; // cm para metros
      const thicknessM = piece.thickness / 100; // cm para metros
      const volume = lengthM * widthM * thicknessM * piece.quantity;
      return sum + volume;
    }, 0);
  };

  const totalVolume = calculateTotalVolume(pieces);
  const volumeExceeded = totalVolume > maxVolume;

  const addPiece = () => {
    const newPiece: StockPieceDistribution = {
      product_id: '',
      product_name: '',
      length: 0,
      width: 0,
      thickness: 0,
      quantity: 0,
    };
    const updated = [...pieces, newPiece];
    setPieces(updated);
    onDistributionChange(updated);
  };

  const removePiece = (index: number) => {
    const updated = pieces.filter((_, i) => i !== index);
    setPieces(updated);
    onDistributionChange(updated);
  };

  const updatePiece = (index: number, field: keyof StockPieceDistribution, value: any) => {
    const updated = [...pieces];
    updated[index] = { ...updated[index], [field]: value };
    
    // Se mudou o produto, atualizar o nome
    if (field === 'product_id') {
      const product = products.find(p => p.id === value);
      updated[index].product_name = product?.name || '';
    }
    
    setPieces(updated);
    onDistributionChange(updated);
  };

  // Verificar se espécie foi selecionada (tipo de processamento é opcional)
  const hasRequiredFilters = !!speciesId;

  return (
    <div className="space-y-4 p-4 border rounded-lg">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-sm">Distribuição em Estoque (Opcional)</h3>
          <p className="text-xs text-muted-foreground mt-1">
            {hasRequiredFilters 
              ? `Vincule esta carga aos produtos em estoque e especifique as dimensões das peças${processingType ? '' : ' (filtrando por espécie selecionada)'}`
              : '⚠️ Selecione primeiro a espécie acima para adicionar produtos ao estoque'
            }
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addPiece}
          disabled={!hasRequiredFilters}
        >
          <Plus className="h-4 w-4 mr-2" />
          Adicionar Produto
        </Button>
      </div>

      {pieces.length > 0 && (
        <>
          <div className="space-y-3">
            {pieces.map((piece, index) => (
              <Card key={index} className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Produto {index + 1}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removePiece(index)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <Label>Produto do Estoque</Label>
                    <Select
                      value={piece.product_id}
                      onValueChange={(value) => updatePiece(index, 'product_id', value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o produto" />
                      </SelectTrigger>
                      <SelectContent>
                        {products.map((product) => (
                          <SelectItem key={product.id} value={product.id}>
                            {product.name} ({product.sku})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Quantidade (peças)</Label>
                    <Input
                      type="number"
                      min="0"
                      value={piece.quantity || ''}
                      onChange={(e) => updatePiece(index, 'quantity', parseInt(e.target.value) || 0)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label>Comprimento (m)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={piece.length || ''}
                      onChange={(e) => updatePiece(index, 'length', parseFloat(e.target.value) || 0)}
                    />
                  </div>

                  <div>
                    <Label>Largura (cm)</Label>
                    <Input
                      type="number"
                      step="0.1"
                      min="0"
                      value={piece.width || ''}
                      onChange={(e) => updatePiece(index, 'width', parseFloat(e.target.value) || 0)}
                    />
                  </div>

                  <div>
                    <Label>Espessura (cm)</Label>
                    <Input
                      type="number"
                      step="0.1"
                      min="0"
                      value={piece.thickness || ''}
                      onChange={(e) => updatePiece(index, 'thickness', parseFloat(e.target.value) || 0)}
                    />
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <Alert variant={volumeExceeded ? 'destructive' : 'default'}>
            <AlertDescription>
              <div className="flex items-center justify-between">
                <span>Volume total das peças: <strong>{totalVolume.toFixed(3)} m³</strong></span>
                <span>Volume máximo disponível: <strong>{maxVolume.toFixed(3)} m³</strong></span>
              </div>
              {volumeExceeded && (
                <p className="mt-2 text-sm">
                  ⚠️ O volume total das peças excede o volume do DOF!
                </p>
              )}
            </AlertDescription>
          </Alert>
        </>
      )}
    </div>
  );
}
