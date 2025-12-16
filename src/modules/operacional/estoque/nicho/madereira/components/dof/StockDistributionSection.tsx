import { useEffect, useState } from 'react';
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
  onValidationChange?: (isValid: boolean) => void; // Callback para informar se a distribuição está válida
}

export function StockDistributionSection({ 
  companyId, 
  maxVolume,
  madeiraId,
  onDistributionChange,
  onValidationChange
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
  
  // Calcular margem de tolerância de 10% (para cima e para baixo)
  const tolerance = 0.1; // 10%
  const minVolume = maxVolume * (1 - tolerance); // 90% do volume máximo
  const maxVolumeWithTolerance = maxVolume * (1 + tolerance); // 110% do volume máximo
  
  // Verificar se está dentro da margem de tolerância
  const isWithinTolerance = totalVolume >= minVolume && totalVolume <= maxVolumeWithTolerance;
  const isBelowMinimum = totalVolume < minVolume;
  const isAboveMaximum = totalVolume > maxVolumeWithTolerance;
  
  // Notificar o componente pai sobre o status de validação
  useEffect(() => {
    if (onValidationChange) {
      const allPiecesValid = pieces.length > 0 && pieces.every(p => 
        p.product_id && p.length > 0 && p.width > 0 && p.thickness > 0 && p.quantity > 0
      );
      onValidationChange(isWithinTolerance && allPiecesValid);
    }
  }, [isWithinTolerance, pieces, onValidationChange, maxVolume, totalVolume]);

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

  // Função para formatar as dimensões do produto para exibição
  const formatProductDimensions = (product: { wood_length?: number | null; wood_caliber?: string | null }): { 
    comprimento: string; 
    largura: string; 
    espessura: string; 
    formatted: string;
  } => {
    let comprimento = '';
    let largura = '';
    let espessura = '';
    
    if (product.wood_length && product.wood_length > 0) {
      comprimento = `${product.wood_length}m`;
    }
    
    if (product.wood_caliber) {
      const { width, thickness } = parseCaliber(product.wood_caliber);
      if (width > 0) {
        largura = `${width}cm`;
      }
      if (thickness > 0) {
        espessura = `${thickness}cm`;
      }
    }
    
    // Formatar para exibição: "Comp: 2.5m | Larg: 10cm | Esp: 5cm"
    const parts: string[] = [];
    if (comprimento) parts.push(`Comp: ${comprimento}`);
    if (largura) parts.push(`Larg: ${largura}`);
    if (espessura) parts.push(`Esp: ${espessura}`);
    
    return {
      comprimento,
      largura,
      espessura,
      formatted: parts.length > 0 ? parts.join(' | ') : ''
    };
  };

  const updatePiece = (index: number, field: keyof StockPieceDistribution, value: string | number) => {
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
        <Alert variant="default">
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
              <Card key={index} className="p-4 space-y-4 border-2">
                <div className="flex items-center justify-between pb-2 border-b">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">Produto {index + 1}</span>
                    {piece.product_id && (
                      <Badge variant="secondary" className="text-xs">
                        Vinculado
                      </Badge>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removePiece(index)}
                    className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                <div className="space-y-4">
                  <div>
                    <Label className="text-sm font-semibold mb-2 block">Produto do Estoque</Label>
                    <Select
                      value={piece.product_id}
                      onValueChange={(value) => updatePiece(index, 'product_id', value)}
                    >
                      <SelectTrigger className="h-auto min-h-[60px] py-2.5">
                        {piece.product_id ? (() => {
                          const selectedProduct = products.find(p => p.id === piece.product_id);
                          if (selectedProduct) {
                            const dimensions = formatProductDimensions(selectedProduct);
                            return (
                              <div className="flex flex-col items-start w-full gap-1">
                                <span className="font-semibold text-sm text-foreground">
                                  {selectedProduct.name}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  SKU: {selectedProduct.sku}
                                </span>
                                {dimensions.formatted && (
                                  <span className="text-xs font-medium text-primary mt-1">
                                    {dimensions.formatted}
                                  </span>
                                )}
                              </div>
                            );
                          }
                          return <SelectValue placeholder="Selecione o produto" />;
                        })() : (
                          <SelectValue placeholder="Selecione o produto" />
                        )}
                      </SelectTrigger>
                      <SelectContent className="max-h-[300px]">
                        {products.length > 0 ? (
                          products.map((product) => {
                            const dimensions = formatProductDimensions(product);
                            return (
                              <SelectItem key={product.id} value={product.id} className="py-3">
                                <div className="flex flex-col w-full gap-1">
                                  <div className="flex items-center justify-between">
                                    <span className="font-semibold text-sm">{product.name}</span>
                                    <span className="text-xs text-muted-foreground ml-2">
                                      {product.sku}
                                    </span>
                                  </div>
                                  {dimensions.formatted && (
                                    <span className="text-xs text-muted-foreground mt-1 font-medium">
                                      {dimensions.formatted}
                                    </span>
                                  )}
                                </div>
                              </SelectItem>
                            );
                          })
                        ) : (
                          <SelectItem value="no-products" disabled>
                            Nenhum produto encontrado para esta espécie
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <Label className="text-sm font-medium flex items-center gap-1">
                        Comprimento (m) <span className="text-destructive">*</span>
                      </Label>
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
                        disabled={!!piece.product_id}
                        className={piece.product_id ? 'bg-muted/50 cursor-not-allowed text-muted-foreground' : ''}
                      />
                      {piece.product_id && (
                        <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1">
                          <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary"></span>
                          Do produto cadastrado
                        </p>
                      )}
                    </div>

                    <div>
                      <Label className="text-sm font-medium flex items-center gap-1">
                        Largura (cm) <span className="text-destructive">*</span>
                      </Label>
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
                        disabled={!!piece.product_id}
                        className={piece.product_id ? 'bg-muted/50 cursor-not-allowed text-muted-foreground' : ''}
                      />
                      {piece.product_id && (
                        <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1">
                          <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary"></span>
                          Do produto cadastrado
                        </p>
                      )}
                    </div>

                    <div>
                      <Label className="text-sm font-medium flex items-center gap-1">
                        Espessura (cm) <span className="text-destructive">*</span>
                      </Label>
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
                        disabled={!!piece.product_id}
                        className={piece.product_id ? 'bg-muted/50 cursor-not-allowed text-muted-foreground' : ''}
                      />
                      {piece.product_id && (
                        <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1">
                          <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary"></span>
                          Do produto cadastrado
                        </p>
                      )}
                    </div>

                    <div>
                      <Label className="text-sm font-medium">Quantidade (peças)</Label>
                      <Input
                        type="number"
                        min="0"
                        value={piece.quantity || ''}
                        onChange={(e) => updatePiece(index, 'quantity', parseInt(e.target.value) || 0)}
                        className="font-medium"
                      />
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <Alert variant={
            isAboveMaximum ? 'destructive' : 
            isBelowMinimum ? 'default' : 
            isWithinTolerance ? 'default' : 'default'
          }>
            <AlertDescription>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span>Volume total das peças: <strong>{totalVolume.toFixed(3)} m³</strong></span>
                  <span>Volume do DOF: <strong>{maxVolume.toFixed(3)} m³</strong></span>
                </div>
                <div className="text-xs text-muted-foreground">
                  Margem de tolerância: <strong>{minVolume.toFixed(3)} m³</strong> a <strong>{maxVolumeWithTolerance.toFixed(3)} m³</strong> (±10%)
                </div>
                {isWithinTolerance ? (
                  <p className="mt-2 text-sm text-green-600 dark:text-green-400">
                    ✅ Volume dentro da margem de tolerância permitida
                  </p>
                ) : isBelowMinimum ? (
                  <p className="mt-2 text-sm text-amber-600 dark:text-amber-400">
                    ⚠️ Volume abaixo do mínimo permitido ({minVolume.toFixed(3)} m³). Faltam <strong>{(minVolume - totalVolume).toFixed(3)} m³</strong>
                  </p>
                ) : isAboveMaximum ? (
                  <p className="mt-2 text-sm text-destructive">
                    ❌ Volume excede o máximo permitido ({maxVolumeWithTolerance.toFixed(3)} m³). Excesso de <strong>{(totalVolume - maxVolumeWithTolerance).toFixed(3)} m³</strong>
                  </p>
                ) : null}
              </div>
            </AlertDescription>
          </Alert>
        </>
      )}
    </div>
  );
}
