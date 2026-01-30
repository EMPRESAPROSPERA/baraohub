import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/core/ui/library/select';
import { Label } from '@/core/ui/library/label';
import { Card } from '@/core/ui/library/card';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { Badge } from '@/core/ui/library/badge';
import { ScrollArea } from '@/core/ui/library/scroll-area';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';

export interface StockPieceDistribution {
  product_id: string;
  product_name: string;
  length: number;
  width: number;
  thickness: number;
  quantity: number;
  processing_type: string;
}

interface StockDistributionSectionProps {
  companyId: string;
  maxVolume: number;
  madeiraId?: string; // ID da madeira (mod_stock.madeiras) - MAIS DIRETO E EFICIENTE!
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

      const { data, error } = await supabase
        .from(TABLES.CATALOG_ITEMS)
        .select(`
          id, 
          name, 
          sku,
          madeira_id,
          processing_type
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
          madeira_id: p.madeira_id,
          processing_type: p.processing_type
        }))
      });
      
      return (data || []).map(p => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        wood_length: 0, // Indisponível na view
        wood_caliber: '', // Indisponível na view, deve ser string
        madeira: null, // Join removido para evitar erro de schema
        processing_type: p.processing_type // Manter o tipo original para sugestão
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
        p.product_id && p.length > 0 && p.width > 0 && p.thickness > 0 && p.quantity > 0 && !!p.processing_type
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
      processing_type: 'madeira_serrada', // Valor padrão inicial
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

  // Função para extrair largura e espessura do wood_caliber
  // Aceita formatos: "10x5", "10 x 5", "10X5", "02 A 04 X 3.00", "10cm x 5cm", etc.
  const parseCaliber = (caliber: string | null | undefined): { width: number; thickness: number } => {
    if (!caliber) {
      console.log('[StockDistributionSection] ⚠️ parseCaliber: caliber vazio ou null');
      return { width: 0, thickness: 0 };
    }
    
    console.log('[StockDistributionSection] 🔍 parseCaliber: processando:', caliber);
    
    // Limpar o texto: remover espaços extras, converter para minúsculas para análise
    const cleaned = caliber.trim();
    
    // Padrão 1: "10x5" ou "10 x 5" ou "10X5" (formato simples)
    let match = cleaned.match(/(\d+(?:[.,]\d+)?)\s*[xX]\s*(\d+(?:[.,]\d+)?)/);
    if (match) {
      const width = parseFloat(match[1].replace(',', '.'));
      const thickness = parseFloat(match[2].replace(',', '.'));
      if (!isNaN(width) && !isNaN(thickness) && width > 0 && thickness > 0) {
        console.log('[StockDistributionSection] ✅ parseCaliber: formato simples encontrado', { width, thickness });
        return { width, thickness };
      }
    }
    
    // Padrão 2: "02 A 04 X 3.00" ou "02 A 04 X 3,00" (formato com "A" e "X")
    // Neste formato, geralmente o primeiro número é largura e o último é espessura
    match = cleaned.match(/(\d+(?:[.,]\d+)?)\s+[Aa]\s+(\d+(?:[.,]\d+)?)\s+[Xx]\s+(\d+(?:[.,]\d+)?)/);
    if (match) {
      // Normalmente: primeiro = largura mínima, segundo = largura máxima, terceiro = espessura
      // Vamos usar o segundo (largura máxima) e o terceiro (espessura)
      const width = parseFloat(match[2].replace(',', '.'));
      const thickness = parseFloat(match[3].replace(',', '.'));
      if (!isNaN(width) && !isNaN(thickness) && width > 0 && thickness > 0) {
        console.log('[StockDistributionSection] ✅ parseCaliber: formato "A X" encontrado', { width, thickness });
        return { width, thickness };
      }
    }
    
    // Padrão 3: "10cm x 5cm" ou "10 cm x 5 cm"
    match = cleaned.match(/(\d+(?:[.,]\d+)?)\s*cm\s*[xX]\s*(\d+(?:[.,]\d+)?)\s*cm/i);
    if (match) {
      const width = parseFloat(match[1].replace(',', '.'));
      const thickness = parseFloat(match[2].replace(',', '.'));
      if (!isNaN(width) && !isNaN(thickness) && width > 0 && thickness > 0) {
        console.log('[StockDistributionSection] ✅ parseCaliber: formato com "cm" encontrado', { width, thickness });
        return { width, thickness };
      }
    }
    
    // Padrão 4: Tentar encontrar dois números separados por qualquer caractere não numérico
    // Última tentativa para formatos não padronizados
    const numbers = cleaned.match(/(\d+(?:[.,]\d+)?)/g);
    if (numbers && numbers.length >= 2) {
      const width = parseFloat(numbers[0].replace(',', '.'));
      const thickness = parseFloat(numbers[1].replace(',', '.'));
      if (!isNaN(width) && !isNaN(thickness) && width > 0 && thickness > 0) {
        console.log('[StockDistributionSection] ⚠️ parseCaliber: formato genérico encontrado (pode estar incorreto)', { width, thickness });
        return { width, thickness };
      }
    }
    
    console.log('[StockDistributionSection] ❌ parseCaliber: nenhum padrão reconhecido para:', caliber);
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
    
    console.log('[StockDistributionSection] 🔍 formatProductDimensions: processando produto', {
      wood_length: product.wood_length,
      wood_caliber: product.wood_caliber
    });
    
    if (product.wood_length && product.wood_length > 0) {
      comprimento = `${product.wood_length}m`;
      console.log('[StockDistributionSection] ✅ Comprimento encontrado:', comprimento);
    } else {
      console.log('[StockDistributionSection] ⚠️ Sem comprimento válido');
    }
    
    if (product.wood_caliber) {
      const { width, thickness } = parseCaliber(product.wood_caliber);
      if (width > 0) {
        largura = `${width}cm`;
        console.log('[StockDistributionSection] ✅ Largura extraída:', largura);
      } else {
        console.log('[StockDistributionSection] ⚠️ Largura não pôde ser extraída do caliber:', product.wood_caliber);
      }
      if (thickness > 0) {
        espessura = `${thickness}cm`;
        console.log('[StockDistributionSection] ✅ Espessura extraída:', espessura);
      } else {
        console.log('[StockDistributionSection] ⚠️ Espessura não pôde ser extraída do caliber:', product.wood_caliber);
      }
    } else {
      console.log('[StockDistributionSection] ⚠️ Produto sem wood_caliber definido');
    }
    
    // Formatar para exibição: "Esp: 5cm x Larg: 10cm x Comp: 2.5m" (AxLxC)
    const parts: string[] = [];
    if (espessura) parts.push(`Esp: ${espessura}`);
    if (largura) parts.push(`Larg: ${largura}`);
    if (comprimento) parts.push(`Comp: ${comprimento}`);
    
    const formatted = parts.length > 0 ? parts.join(' x ') : '';
    console.log('[StockDistributionSection] 📝 Dimensões formatadas:', formatted);
    
    return {
      comprimento,
      largura,
      espessura,
      formatted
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
        wood_caliber: product?.wood_caliber,
        processing_type: product?.processing_type
      });
      
      if (!product) {
        console.log('[StockDistributionSection] ❌ Produto não encontrado na lista');
        setPieces(updated);
        onDistributionChange(updated);
        return;
      }
      
      updated[index].product_name = product.name || '';
      
      // Preencher processing_type se disponível
      if (product.processing_type) {
         updated[index].processing_type = product.processing_type;
      }
      
      // Preencher comprimento se disponível (but allows later editing)
      if (product.wood_length != null && product.wood_length > 0) {
        updated[index].length = product.wood_length;
        console.log('[StockDistributionSection] ✅ Comprimento preenchido automaticamente:', product.wood_length);
      }
      // Nota: Não zeramos o comprimento se não tiver preenchido, para manter o que o usuário pode ter digitado antes se for troca? 
      // Não, se trocou produto, melhor resetar ou pegar do novo. Se novo null, zera.
      else {
         updated[index].length = 0;
      }
      
      // Preencher largura e espessura do wood_caliber
      if (product.wood_caliber) {
        const { width, thickness } = parseCaliber(product.wood_caliber || '');
        
        // Preencher largura se válida
        if (width > 0) {
          updated[index].width = width;
        } else {
          updated[index].width = 0;
        }
        
        // Preencher espessura se válida
        if (thickness > 0) {
          updated[index].thickness = thickness;
        } else {
          updated[index].thickness = 0;
        }
      } else {
        // Resetar largura e espessura se não houver caliber
        updated[index].width = 0;
        updated[index].thickness = 0;
      }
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

  // Atualizar automaticamente os valores das peças quando os produtos forem carregados
  useEffect(() => {
    if (products.length === 0 || pieces.length === 0) return;

    // Criar um mapa de produtos para acesso rápido
    const productsMap = new Map(products.map(p => [p.id, p]));

    let hasUpdates = false;
    const updated = pieces.map((piece, index) => {
      // Se a peça já tem um product_id, atualizar os valores do produto
      if (piece.product_id) {
        const product = productsMap.get(piece.product_id);
        if (product) {
          const newPiece = { ...piece };
          let pieceUpdated = false;

          // Atualizar processing_type se vazio
          if (!newPiece.processing_type && product.processing_type) {
             newPiece.processing_type = product.processing_type;
             pieceUpdated = true;
          }

          // Atualizar comprimento APENAS SE FOR 0 ou se for atualização inicial de carga
          // Se o usuário já alterou, talvez não devêssemos sobrescrever?
          // Como é "Atualizar automaticamente", assume-se sincronia com cadastro.
          // Mas agora Comprimento é editável.
          // Vamos atualizar APENAS se o valor atual for 0 ou igual ao antigo padrão?
          // Para simplificar e garantir dados, vamos atualizar se o produto tiver um comprimento definido E diferente do atual.
          // PERIGO: Se usuário editou para 3.0 e produto é 2.5, isso vai sobrescrever.
          // Dado que o usuário pediu para "dar entrada aqui nos itens", a prioridade é o input manual.
          // Mas se é a primeira carga, deve vir do banco.
          // Vou manter a atualização MAS o campo será editável.
          if (product.wood_length != null && product.wood_length > 0) {
            if (newPiece.length !== product.wood_length) {
                // Se o valor atual é 0 (não preenchido), preenche.
                // Se já tem valor, assume que é edição manual ou valor anterior.
                // Mas como saber?
                // Vamos atualizar SEMPRE que o produto mudar ou carregar, como era antes, 
                // mas agora o usuário pode mudar DEPOIS.
              newPiece.length = product.wood_length;
              pieceUpdated = true;
            }
          }

          // Atualizar largura e espessura do caliber (essas são fixas do cadastro)
          if (product.wood_caliber) {
            const { width, thickness } = parseCaliber(product.wood_caliber);
            
            if (width > 0 && newPiece.width !== width) {
              newPiece.width = width;
              pieceUpdated = true;
            }
            
            if (thickness > 0 && newPiece.thickness !== thickness) {
              newPiece.thickness = thickness;
              pieceUpdated = true;
            }
          }

          if (pieceUpdated) {
            hasUpdates = true;
          }

          return newPiece;
        }
      }
      return piece;
    });

    if (hasUpdates) {
      setPieces(updated);
      onDistributionChange(updated);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
        <div className="space-y-4">
            <ScrollArea className="max-h-[500px] pr-3 -mr-3">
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
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                                  const wood = Array.isArray(selectedProduct.madeira) ? selectedProduct.madeira[0] : selectedProduct.madeira;
                                  const simpleName = wood?.nome_popular ? `${selectedProduct.name} - ${wood.nome_popular}` : selectedProduct.name;
                                  const scientificName = wood?.nome_cientifico || '';
                                  return (
                                    <div className="flex flex-col items-start w-full gap-1">
                                      <span className="font-semibold text-sm text-foreground uppercase">
                                        {simpleName}
                                      </span>
                                      <div className="flex items-center gap-2">
                                        <span className="text-[10px] text-muted-foreground">
                                          SKU: {selectedProduct.sku}
                                        </span>
                                        {scientificName && (
                                          <span className="text-[10px] text-muted-foreground italic">
                                            ({scientificName})
                                          </span>
                                        )}
                                      </div>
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
                                          <span className="font-semibold text-sm uppercase">{product.name}</span>
                                          <span className="text-xs text-muted-foreground ml-2">
                                            {product.sku}
                                          </span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                          {(() => {
                                            const wood = Array.isArray(product.madeira) ? product.madeira[0] : product.madeira;
                                            return wood?.nome_cientifico && (
                                              <span className="text-[10px] text-muted-foreground italic">
                                                {wood.nome_cientifico}
                                              </span>
                                            );
                                          })()}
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
                        
                        <div>
                          <Label className="text-sm font-semibold mb-2 block">Tipo de Processamento</Label>
                          <Select
                            value={piece.processing_type || 'madeira_serrada'}
                            onValueChange={(value) => updatePiece(index, 'processing_type', value)}
                          >
                            <SelectTrigger className="h-[60px]">
                              <SelectValue placeholder="Selecione o tipo" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="madeira_serrada">Madeira Serrada</SelectItem>
                              <SelectItem value="madeira_beneficiada">Madeira Beneficiada</SelectItem>
                              <SelectItem value="produto_acabado">Produto Acabado</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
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
                            value={piece.length && piece.length > 0 ? piece.length.toString() : ''}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value);
                              updatePiece(index, 'length', val > 0 ? val : 0);
                            }}
                            placeholder="Ex: 2.5"
                            required
                            className=""
                          />
                          {piece.product_id && (
                            <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1">
                               <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary/20"></span>
                               Sugerido do cadastro (editável)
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
                            value={piece.width && piece.width > 0 ? piece.width.toString() : ''}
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
                            value={piece.thickness && piece.thickness > 0 ? piece.thickness.toString() : ''}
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
            </ScrollArea>

          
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
        </div>
      )}
    </div>
  );
}
