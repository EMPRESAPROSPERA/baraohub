import { useState, useEffect } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/core/ui/library/select';
import { Label } from '@/core/ui/library/label';
import { Card } from '@/core/ui/library/card';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { Badge } from '@/core/ui/library/badge';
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
  madeiraId?: string; // ID da madeira (mod_estoque_produto_madeira) - MAIS DIRETO E EFICIENTE!
  onDistributionChange: (distribution: StockPieceDistribution[]) => void;
}

export function StockDistributionSection({ 
  companyId, 
  maxVolume,
  madeiraId,
  onDistributionChange 
}: StockDistributionSectionProps) {
  const [pieces, setPieces] = useState<StockPieceDistribution[]>([]);

  // Buscar produtos do estoque filtrados diretamente por madeira_id
  const { data: products = [], isLoading: isLoadingProducts, error: productsError } = useQuery({
    queryKey: ['products-for-distribution', companyId, madeiraId],
    queryFn: async () => {
      if (!madeiraId) {
        console.log('[StockDistributionSection] ⚠️ Sem madeiraId, não buscando produtos');
        return [];
      }

      console.log('[StockDistributionSection] 🔍 Buscando produtos para madeira:', {
        madeiraId,
        companyId
      });

      // Buscar produtos diretamente por madeira_id - SIMPLES E DIRETO!
      const { data, error } = await supabase
        .from('mod_estoque_produto')
        .select(`
          id, 
          name, 
          sku,
          wood_length,
          wood_caliber,
          madeira:madeira_id(nome_popular, nome_cientifico)
        `)
        .eq('hub_company_id', companyId)
        .eq('is_active', true)
        .eq('madeira_id', madeiraId) // Filtro direto por ID!
        .order('name');

      if (error) {
        console.error('[StockDistributionSection] ❌ Erro ao buscar produtos:', error);
        throw error;
      }
      
      console.log('[StockDistributionSection] ✅ Produtos encontrados:', {
        madeiraId,
        quantidade: data?.length || 0,
        produtos: data?.map(p => ({ 
          id: p.id, 
          name: p.name, 
          sku: p.sku,
          wood_length: p.wood_length,
          wood_caliber: p.wood_caliber,
          madeira: p.madeira
        }))
      });
      
      return (data || []).map(p => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        wood_length: p.wood_length ?? null,
        wood_caliber: p.wood_caliber ?? null
      }));
    },
    enabled: !!companyId && !!madeiraId,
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

  // Função para extrair largura e espessura do wood_caliber (formato: "10x5" = 10cm x 5cm)
  const parseCaliber = (caliber: string | null | undefined): { width: number; thickness: number } => {
    if (!caliber) return { width: 0, thickness: 0 };
    
    // Formato esperado: "10x5" ou "10 x 5" ou "10X5"
    const match = caliber.match(/(\d+(?:[.,]\d+)?)\s*[xX]\s*(\d+(?:[.,]\d+)?)/);
    if (match) {
      const width = parseFloat(match[1].replace(',', '.'));
      const thickness = parseFloat(match[2].replace(',', '.'));
      return { width: isNaN(width) ? 0 : width, thickness: isNaN(thickness) ? 0 : thickness };
    }
    
    return { width: 0, thickness: 0 };
  };

  const updatePiece = (index: number, field: keyof StockPieceDistribution, value: any) => {
    const updated = [...pieces];
    updated[index] = { ...updated[index], [field]: value };
    
    // Se mudou o produto, atualizar o nome e preencher dimensões automaticamente
    if (field === 'product_id') {
      const product = products.find(p => p.id === value);
      console.log('[StockDistributionSection] 🔍 Produto selecionado:', {
        productId: value,
        product,
        wood_length: product?.wood_length,
        wood_caliber: product?.wood_caliber
      });
      
      updated[index].product_name = product?.name || '';
      
      // Preencher comprimento APENAS se disponível E maior que zero
      // Isso evita preencher com 0, que causaria erro na validação
      if (product?.wood_length && product.wood_length > 0) {
        updated[index].length = product.wood_length;
        console.log('[StockDistributionSection] ✅ Comprimento preenchido automaticamente:', product.wood_length);
      } else {
        // Se não tiver comprimento, manter o valor atual ou deixar vazio
        // Não definir como 0 para evitar erro de validação
        if (!updated[index].length || updated[index].length === 0) {
          updated[index].length = 0; // Será tratado como vazio no input
        }
        console.log('[StockDistributionSection] ⚠️ Produto sem comprimento definido, usuário deve preencher manualmente');
      }
      
      // Preencher largura e espessura do wood_caliber APENAS se válidos
      if (product?.wood_caliber) {
        const { width, thickness } = parseCaliber(product.wood_caliber);
        console.log('[StockDistributionSection] 🔍 Parsing caliber:', {
          caliber: product.wood_caliber,
          width,
          thickness
        });
        
        // Preencher apenas se os valores forem válidos (> 0)
        if (width > 0) {
          updated[index].width = width;
          console.log('[StockDistributionSection] ✅ Largura preenchida automaticamente:', width);
        } else {
          // Manter valor atual se não houver largura válida
          if (!updated[index].width || updated[index].width === 0) {
            updated[index].width = 0; // Será tratado como vazio no input
          }
        }
        
        if (thickness > 0) {
          updated[index].thickness = thickness;
          console.log('[StockDistributionSection] ✅ Espessura preenchida automaticamente:', thickness);
        } else {
          // Manter valor atual se não houver espessura válida
          if (!updated[index].thickness || updated[index].thickness === 0) {
            updated[index].thickness = 0; // Será tratado como vazio no input
          }
        }
      } else {
        console.log('[StockDistributionSection] ⚠️ Produto sem caliber definido');
      }
      
      console.log('[StockDistributionSection] 📝 Peça atualizada:', updated[index]);
    }
    
    setPieces(updated);
    onDistributionChange(updated);
  };

  // Verificar se madeira foi selecionada
  const hasRequiredFilters = !!madeiraId;

  // Debug: Log quando produtos mudarem
  useEffect(() => {
    console.log('[StockDistributionSection] 📦 Produtos atualizados:', {
      quantidade: products.length,
      produtos: products.map(p => ({
        id: p.id,
        name: p.name,
        wood_length: p.wood_length,
        wood_caliber: p.wood_caliber
      }))
    });
  }, [products]);

  return (
    <div className="space-y-4 p-4 border rounded-lg">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-sm">Distribuição em Estoque</h3>
            {hasRequiredFilters && !isLoadingProducts && (
              <Badge variant="secondary" className="text-xs font-medium">
                {products.length} {products.length === 1 ? 'produto encontrado' : 'produtos encontrados'}
              </Badge>
            )}
          </div>
              <p className="text-xs text-muted-foreground mt-1">
                {hasRequiredFilters
                  ? 'Vincule esta carga aos produtos em estoque e especifique as dimensões das peças'
                  : '⚠️ Selecione primeiro a espécie/madeira acima para adicionar produtos ao estoque'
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

      {/* Mensagem de erro ou aviso quando não há produtos */}
      {hasRequiredFilters && !isLoadingProducts && products.length === 0 && (
        <Alert variant="warning">
          <AlertDescription>
            <p className="text-sm">
              ⚠️ <strong>Nenhum produto encontrado</strong> para a espécie selecionada.
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Verifique se há produtos cadastrados com esta essência e que sejam <strong>madeiras nativas</strong>.
              Os produtos devem ter a <strong>essência (madeira)</strong> vinculada e o nome popular deve corresponder exatamente à espécie selecionada no DOF.
            </p>
            {productsError && (
              <p className="text-xs text-destructive mt-1">
                Erro: {productsError.message}
              </p>
            )}
          </AlertDescription>
        </Alert>
      )}

      {isLoadingProducts && hasRequiredFilters && (
        <Alert>
          <AlertDescription>
            <p className="text-sm">Carregando produtos...</p>
          </AlertDescription>
        </Alert>
      )}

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
                        {products.length > 0 ? (
                          products.map((product) => (
                            <SelectItem key={product.id} value={product.id}>
                              {product.name} ({product.sku})
                            </SelectItem>
                          ))
                        ) : (
                          <SelectItem value="no-products" disabled>
                            Nenhum produto encontrado para esta espécie
                          </SelectItem>
                        )}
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
                    <Label>Comprimento (m) *</Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={piece.length && piece.length > 0 ? piece.length : ''}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        updatePiece(index, 'length', val > 0 ? val : 0);
                      }}
                      placeholder="Ex: 2.5"
                      required
                    />
                    {(!piece.length || piece.length === 0) && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {piece.product_id 
                          ? '⚠️ Produto selecionado não tem comprimento cadastrado. Preencha manualmente.'
                          : 'Selecione um produto ou preencha manualmente'}
                      </p>
                    )}
                  </div>

                  <div>
                    <Label>Largura (cm) *</Label>
                    <Input
                      type="number"
                      step="0.1"
                      min="0.1"
                      value={piece.width && piece.width > 0 ? piece.width : ''}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        updatePiece(index, 'width', val > 0 ? val : 0);
                      }}
                      placeholder="Ex: 10"
                      required
                    />
                    {(!piece.width || piece.width === 0) && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {piece.product_id 
                          ? '⚠️ Produto selecionado não tem largura cadastrada. Preencha manualmente.'
                          : 'Selecione um produto ou preencha manualmente'}
                      </p>
                    )}
                  </div>

                  <div>
                    <Label>Espessura (cm) *</Label>
                    <Input
                      type="number"
                      step="0.1"
                      min="0.1"
                      value={piece.thickness && piece.thickness > 0 ? piece.thickness : ''}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        updatePiece(index, 'thickness', val > 0 ? val : 0);
                      }}
                      placeholder="Ex: 5"
                      required
                    />
                    {(!piece.thickness || piece.thickness === 0) && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {piece.product_id 
                          ? '⚠️ Produto selecionado não tem espessura cadastrada. Preencha manualmente.'
                          : 'Selecione um produto ou preencha manualmente'}
                      </p>
                    )}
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
