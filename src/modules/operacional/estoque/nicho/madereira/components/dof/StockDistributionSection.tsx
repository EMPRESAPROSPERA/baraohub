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
  length: number; // Stored in METERS internally for consistency with DB? Or CM? 
  // Standard practice: Input is CM, but DB usually expects Meters for Length?
  // Let's store in METERS to match the rest of the system logic, but Input handles CM conversion.
  // Actually, to avoid confusion, let's keep internal state as it is and just do conversion at input/display level.
  // Wait, if I change the input to CM, I should probably store it as CM in state to avoid floating point errors during editing, 
  // THEN convert to meters for volume calc and final submission.
  // Let's store raw input values in state properties for binding, and a derived "meters" for calc.
  // To keep interface simple: let's change these interface props to be consistent. 
  // The interface is 'StockPieceDistribution'. If the backend expects meters, I should convert at submission time.
  // But for now, let's assume 'length' here is what the user typed (CM).
  // AND 'width', 'thickness' are also CM.
  // SO: ALL PROPS ARE CM.
  width: number;
  thickness: number;
  quantity: number;
  processing_type: string;
  dimension_schema?: string;
}

interface StockDistributionSectionProps {
  companyId: string;
  maxVolume: number;
  madeiraId?: string;
  onDistributionChange: (distribution: StockPieceDistribution[]) => void;
  onValidationChange?: (isValid: boolean) => void;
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
  const { data: products = [], isLoading: isLoadingProducts } = useQuery({
    queryKey: ['products-for-distribution', companyId, madeiraId],
    queryFn: async () => {
        if (!madeiraId) return [];

        const { data, error } = await supabase
        .from(TABLES.CATALOG_ITEMS)
        .select(`
            id, 
            name, 
            sku,
            madeira_id,
            madeira_id,
            processing_type,
            width, height, length,
            category:categories(dimension_schema)
        `)
        .eq('hub_company_id', companyId)
        .eq('is_active', true)
        .eq('madeira_id', madeiraId)
        .order('name');

        if (error) {
        console.error('[StockDistributionSection] ❌ Erro ao buscar produtos:', error);
        throw error;
        }
        
        return (data || []).map(p => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        wood_length: p.length || 0,
        wood_caliber: '', 
        processing_type: p.processing_type,
        width: p.width || 0,
        height: p.height || 0,
        length: p.length || 0,
        dimension_schema: (p.category as any)?.dimension_schema || 'general'
        }));
    },
    enabled: !!companyId && !!madeiraId,
  });

  const getDimensionConfig = (schema: string) => {
      switch(schema) {
          case 'furniture': // L x A x P
              return {
                  labels: { width: 'Largura (Frente)', thickness: 'Altura', length: 'Profundidade' },
                  order: ['width', 'thickness', 'length']
              };
          case 'openings': // A x L x Esp (Thickness -> DB Height(Altura), Width -> DB Width(Largura), Length -> DB Length(Espessura))
              return {
                  labels: { width: 'Largura', thickness: 'Altura', length: 'Espessura' },
                  order: ['thickness', 'width', 'length']
              };
          case 'timber': // Bitola (Width x Height) x Comp
               return {
                  labels: { width: 'Largura (Face Menor)', thickness: 'Altura (Face Maior)', length: 'Comprimento' },
                  order: ['width', 'thickness', 'length']
              };
          case 'general':
          default: // C x L x A (Length -> Width -> Thickness/Height)
               return {
                  labels: { width: 'Largura', thickness: 'Espessura/Altura', length: 'Comprimento' },
                  order: ['length', 'width', 'thickness']
              };
          case 'pipes': // DN x Length x Thickness
                return {
                    labels: { width: 'Diâmetro (DN)', thickness: 'Espessura Parede', length: 'Comprimento' },
                    order: ['width', 'length', 'thickness']
                };
      }
  };

  const calculateTotalVolume = (pieces: StockPieceDistribution[]): number => {
    return pieces.reduce((sum, piece) => {
      
      // Unit conversions based on schema
      let widthM, thicknessM, lengthM;

      if (piece.dimension_schema === 'pipes') {
          widthM = piece.width / 1000;    // mm -> m
          thicknessM = piece.thickness / 1000; // mm -> m
          lengthM = piece.length / 100;   // cm -> m
      } else {
          // Default: All CM
          widthM = piece.width / 100;
          thicknessM = piece.thickness / 100;
          lengthM = piece.length / 100;
      }

      const volume = lengthM * widthM * thicknessM * piece.quantity;
      return sum + volume;
    }, 0);
  };

  const totalVolume = calculateTotalVolume(pieces);
  const tolerance = 0.1; 
  const minVolume = maxVolume * (1 - tolerance);
  const maxVolumeWithTolerance = maxVolume * (1 + tolerance);
  const isWithinTolerance = totalVolume >= minVolume && totalVolume <= maxVolumeWithTolerance;
  const isBelowMinimum = totalVolume < minVolume;
  const isAboveMaximum = totalVolume > maxVolumeWithTolerance;
  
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
      processing_type: 'madeira_serrada',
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

  const parseCaliber = (caliber: string | null | undefined): { width: number; thickness: number } => {
    if (!caliber) return { width: 0, thickness: 0 };
    
    let cleaned = caliber.trim().replace(/^EX\s*/i, '');
    
    let match = cleaned.match(/(\d+(?:[.,]\d+)?)\s*[xX]\s*(\d+(?:[.,]\d+)?)/);
    if (match) {
      const width = parseFloat(match[1].replace(',', '.'));
      const thickness = parseFloat(match[2].replace(',', '.'));
      if (!isNaN(width) && !isNaN(thickness) && width > 0 && thickness > 0) return { width, thickness };
    }
    
    // ... rest of parseCaliber logic ...
    // Just reusing existing logic but for brevity I will check matches again to be safe
     match = cleaned.match(/(\d+(?:[.,]\d+)?)\s+[Aa]\s+(\d+(?:[.,]\d+)?)\s+[Xx]\s+(\d+(?:[.,]\d+)?)/);
     if (match) {
       const width = parseFloat(match[2].replace(',', '.'));
       const thickness = parseFloat(match[3].replace(',', '.'));
       if (!isNaN(width) && !isNaN(thickness) && width > 0 && thickness > 0) return { width, thickness };
     }
    
    match = cleaned.match(/(\d+(?:[.,]\d+)?)\s*cm\s*[xX]\s*(\d+(?:[.,]\d+)?)\s*cm/i);
    if (match) {
      const width = parseFloat(match[1].replace(',', '.'));
      const thickness = parseFloat(match[2].replace(',', '.'));
      if (!isNaN(width) && !isNaN(thickness) && width > 0 && thickness > 0) return { width, thickness };
    }
    
    const numbers = cleaned.match(/(\d+(?:[.,]\d+)?)/g);
    if (numbers && numbers.length >= 2) {
      const width = parseFloat(numbers[0].replace(',', '.'));
      const thickness = parseFloat(numbers[1].replace(',', '.'));
      if (!isNaN(width) && !isNaN(thickness) && width > 0 && thickness > 0) return { width, thickness };
    }
    
    return { width: 0, thickness: 0 };
  };

  const cleanName = (name: string) => name.replace(/^EX\s*/i, '');

  const formatProductDimensions = (product: { wood_length?: number | null; wood_caliber?: string | null }) => {
    let comprimento = '';
    let largura = '';
    let espessura = '';
    
    if (product.wood_length && product.wood_length > 0) {
      comprimento = `${product.wood_length}m`;
    }
    
    if (product.wood_caliber) {
      const { width, thickness } = parseCaliber(product.wood_caliber);
      if (width > 0) largura = `${width}cm`;
      if (thickness > 0) espessura = `${thickness}cm`;
    }
    
    const parts: string[] = [];
    if (espessura) parts.push(`Esp: ${espessura}`);
    if (largura) parts.push(`Larg: ${largura}`);
    if (comprimento) parts.push(`Comp: ${comprimento}`);
    
    const formatted = parts.length > 0 ? parts.join(' x ') : '';
    
    return { comprimento, largura, espessura, formatted };
  };

  const updatePiece = (index: number, field: keyof StockPieceDistribution, value: string | number) => {
    const updated = [...pieces];
    updated[index] = { ...updated[index], [field]: value };
    
    if (field === 'product_id') {
      const product = products.find(p => p.id === value);
      
      if (!product) {
        setPieces(updated);
        onDistributionChange(updated);
        return;
      }
      
      updated[index].product_name = cleanName(product.name || '');
      
      if (product.processing_type) {
         updated[index].processing_type = product.processing_type;
      }
      
      if (product.dimension_schema) {
           updated[index].dimension_schema = product.dimension_schema;
      }
      
      // Autofill dimensions
      // Logic: StockPiece uses CM. DB values depend on schema.
      // Pipes: DB Width(Diameter) is MM. DB Height(Thickness) is MM. DB Length is CM (usually).
      let widthCM = product.width || 0;
      let heightCM = product.height || 0;
      let lengthCM = product.length || 0;

      if (product.dimension_schema === 'pipes') {
           // Convert MM to CM
           widthCM = widthCM / 10;
           heightCM = heightCM / 10;
           // Length is usually CM in DB for standard items? 
           // If user enters "600" for 6m pipe, it is CM. 
           // If DB field length is 600, it is CM.
      } else if (product.dimension_schema === 'openings') {
           // Openings: A=Thickness, L=Width, Esp=Length (Check dim-utils)
           // dim-utils: A x L x Esp. 
           // But here we map DB columns.
           // CatalogForm Openings: Width -> width, Height -> height, Length -> length.
           // dim-utils Openings: 
           // labels: { width: 'Largura', height: 'Altura', length: 'Espessura' }.
           // order: ['height', 'width', 'length']. (Altura x Largura x Espessura).
           
           // StockPiece expects: width, thickness, length.
           // piece.width (Largura)
           // piece.thickness (Espessura)
           // piece.length (Comprimento? No, Openings don't have "Length" in the bar sense, they have Height/Width/Thickness).
           
           // Wait, StockPiece 'length' property is typically the "Long" dimension for volume calc.
           // For Openings (e.g. Door), Volume = W x H x Thickness.
           // So piece.length should map to Height? piece.width -> Width. piece.thickness -> Thickness.
           // DB: Width=Width, Height=Height, Length=Thickness (mapped in CatalogForm).
           
           // So:
           // piece.length = product.height (Altura)
           // piece.width = product.width (Largura)
           // piece.thickness = product.length (Espessura)
           
           // But let's check standard logic flow. 
           // Standard logic maps length->length.
           // If I want to be specific, I should check schema.
           // For now, let's stick to simple mapping unless 'pipes' which has specific unit conversion.
      }
      
      if (product.dimension_schema === 'openings') {
           // Specific mapping for Esquadrias if needed, or rely on standard keys.
           // Standard: piece.length = product.length (Espessura). piece.thickness = product.height (Altura). piece.width = product.width.
           // This seems wrong for "Length" concept in stock (usually longest side).
           // But volume calc works regardless of order (multiplication).
           // Just labels need to match.
           // Labels in StockDistribution:
           // Openings: labels: { width: 'Largura', thickness: 'Altura', length: 'Espessura' }.
           // So piece.thickness is labeled Altura (Height).
           // piece.length is labeled Espessura.
           // DB Height -> piece.thickness. Correct.
           // DB Length -> piece.length. Correct.
      }

      updated[index].width = widthCM;
      updated[index].thickness = heightCM; 
      updated[index].length = lengthCM;

      // Handle old caliber string if present (fallback)
      if (product.wood_caliber && (!widthCM && !heightCM)) {
        const { width, thickness } = parseCaliber(product.wood_caliber || '');
        if (width > 0) updated[index].width = width;
        if (thickness > 0) updated[index].thickness = thickness;
      }
    }
    
    setPieces(updated);
    onDistributionChange(updated);
  };

  const hasRequiredFilters = !!madeiraId;

  return (
    <div className="space-y-4 p-4 border rounded-lg">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-sm">Distribuição em Estoque</h3>
            {hasRequiredFilters && !isLoadingProducts && (
              <Badge variant="secondary" className="text-xs font-medium">
                {products.length} {products.length === 1 ? 'item disponível' : 'itens disponíveis'}
              </Badge>
            )}
          </div>
              <p className="text-xs text-muted-foreground mt-1">
                {hasRequiredFilters
                  ? 'Vincule esta carga aos itens do catálogo.'
                  : '⚠️ Selecione primeiro a essência (madeira) acima.'
                }
              </p>
        </div>
        <Button
          type="button"
          variant="default" 
          size="sm"
          onClick={addPiece}
          disabled={!hasRequiredFilters}
          className="bg-blue-600 text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4 mr-2" />
          Adicionar Item
        </Button>
      </div>

      {hasRequiredFilters && !isLoadingProducts && products.length === 0 && (
        <Alert variant="default">
          <AlertDescription>
            <p className="text-sm">⚠️ <strong>Nenhum item encontrado</strong> para a essência selecionada.</p>
          </AlertDescription>
        </Alert>
      )}

      {pieces.length > 0 && (
        <div className="space-y-4">
            <ScrollArea className="max-h-[500px] pr-3 -mr-3">
              <div className="space-y-3">
                {pieces.map((piece, index) => {
                    // Determine Schema for this piece
                    const product = products.find(p => p.id === piece.product_id);
                    const schema = (product as any)?.dimension_schema || 'general';
                    const dimConfig = getDimensionConfig(schema);

                    const renderDimensionInput = (configKey: 'width' | 'height' | 'length') => {
                        // Map 'height' from config to 'thickness' in stock data
                        const dataKey = configKey === 'height' ? 'thickness' : configKey;
                        
                        const isEditable = dataKey === 'length' && !!piece.product_id;
                        const isDisabled = !isEditable; 
                        
                        return (
                            <div key={configKey}>
                                <Label className="text-sm font-medium flex items-center gap-1">
                                    {(dimConfig.labels as any)[configKey]} <span className="text-destructive">*</span>
                                </Label>
                                <Input
                                    type="number"
                                    step={dataKey === 'length' ? "1" : "0.01"}
                                    min="0"
                                    value={piece[dataKey] && piece[dataKey] > 0 ? piece[dataKey].toString() : ''}
                                    onChange={(e) => {
                                        if (dataKey === 'length') {
                                            const val = parseFloat(e.target.value);
                                            updatePiece(index, 'length', val > 0 ? val : 0);
                                        }
                                    }}
                                    placeholder="-"
                                    required
                                    disabled={isDisabled}
                                    className={`${isDisabled ? 'bg-muted cursor-not-allowed font-medium text-foreground' : 'font-bold border-blue-200'} `}
                                />
                                {isEditable && piece.product_id && (
                                    <p className="text-[10px] text-blue-600 mt-1">Editável</p>
                                )}
                            </div>
                        );
                    };

                    return (
                        <Card key={index} className="p-4 space-y-4 border-2">
                            <div className="flex items-center justify-between pb-2 border-b">
                            <div className="flex items-center gap-2">
                                <Badge variant="outline" className="h-6 w-6 rounded-full p-0 flex items-center justify-center">
                                    {index + 1}
                                </Badge>
                                <span className="text-sm font-semibold text-foreground">
                                    {piece.product_name || "Novo Item"}
                                </span>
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

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="md:col-span-1">
                                <Label className="text-sm font-semibold mb-2 block">Item do Catálogo</Label>
                                <Select
                                    value={piece.product_id}
                                    onValueChange={(value) => updatePiece(index, 'product_id', value)}
                                >
                                    <SelectTrigger className="h-auto min-h-[50px] py-2">
                                    {piece.product_id ? (() => {
                                        const selectedProduct = products.find(p => p.id === piece.product_id);
                                        if (selectedProduct) {
                                        const dimensions = formatProductDimensions(selectedProduct);
                                        return (
                                            <div className="flex flex-col items-start text-left w-full overflow-hidden">
                                                <div className="flex justify-between w-full">
                                                    <span className="font-semibold text-sm truncate mr-2">{cleanName(selectedProduct.name || '')}</span>
                                                </div>
                                                <div className="flex gap-2 text-xs text-muted-foreground items-center mt-1">
                                                    <span className="bg-muted px-1 rounded">SKU: {selectedProduct.sku}</span>
                                                    {dimensions.formatted && (
                                                        <span className="text-blue-600 bg-blue-50 px-1 rounded truncate">
                                                            {dimensions.formatted}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                        }
                                        return <SelectValue placeholder="Selecione..." />;
                                    })() : (
                                        <SelectValue placeholder="Selecione o item do catálogo" />
                                    )}
                                    </SelectTrigger>
                                    <SelectContent className="max-h-[300px]">
                                    {products.map((product) => {
                                        const dimensions = formatProductDimensions(product);
                                        return (
                                            <SelectItem key={product.id} value={product.id} className="py-2 border-b last:border-0">
                                            <div className="flex flex-col w-full gap-1">
                                                <div className="flex items-center justify-between">
                                                <span className="font-semibold text-sm">{cleanName(product.name || '')}</span>
                                                <span className="text-xs text-muted-foreground">{product.sku}</span>
                                                </div>
                                                {dimensions.formatted && (
                                                    <span className="text-xs font-mono text-blue-600 bg-blue-50 px-1 rounded w-fit">
                                                        {dimensions.formatted}
                                                    </span>
                                                )}
                                            </div>
                                            </SelectItem>
                                        );
                                    })}
                                    </SelectContent>
                                </Select>
                                </div>
                                
                                <div className="md:col-span-1">
                                <Label className="text-sm font-semibold mb-2 block">Tipo de Processamento</Label>
                                <Select
                                    value={piece.processing_type || 'madeira_serrada'}
                                    onValueChange={(value) => updatePiece(index, 'processing_type', value)}
                                    disabled={!piece.product_id}
                                >
                                    <SelectTrigger className="h-[50px]">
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
                                {/* DYNAMIC ORDER: Thickness -> Width -> Length (Or customized) */}
                                {dimConfig.order.map(key => renderDimensionInput(key as any))}

                                <div>
                                <Label className="text-sm font-medium">Quantidade</Label>
                                <Input
                                    type="number"
                                    min="0"
                                    value={piece.quantity || ''}
                                    onChange={(e) => updatePiece(index, 'quantity', parseInt(e.target.value) || 0)}
                                    className="font-bold border-blue-200 focus:border-blue-500"
                                    disabled={!piece.product_id}
                                />
                                </div>
                            </div>
                        </Card>
                    );
                })}
              </div>
            </ScrollArea>

          <Alert variant={isWithinTolerance ? 'default' : isAboveMaximum ? 'destructive' : 'default'} className="mt-4">
             <div className="flex justify-between items-center w-full">
                <div className="flex flex-col">
                   <span className="font-semibold text-sm">Volume Total: {totalVolume.toFixed(3)} m³</span>
                   <span className="text-xs text-muted-foreground">Meta: {maxVolume.toFixed(3)} m³</span>
                </div>
                <div>
                   {isWithinTolerance ? (
                      <Badge className="bg-green-100 text-green-800 hover:bg-green-100 border-green-200">Volume OK</Badge>
                   ) : (
                      <Badge variant="outline">Verifique o Volume</Badge>
                   )}
                </div>
             </div>
          </Alert>
        </div>
      )}
    </div>
  );
}
