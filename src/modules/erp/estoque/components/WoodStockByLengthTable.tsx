import { useState, useEffect } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Input } from "@/core/ui/library/input";
import { Button } from "@/core/ui/library/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/core/ui/library/collapsible";
import { Save, ChevronDown } from "lucide-react";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";

// Tamanhos de 1,0 a 9,0 metros (de 0,5 em 0,5)
const WOOD_LENGTHS = [1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0];

interface WoodStockByLengthTableProps {
  productId: string;
  companyId: string;
  readonly?: boolean;
}

interface StockByLength {
  length: number;
  quantity: number;
}

export const WoodStockByLengthTable = ({ productId, companyId, readonly = false }: WoodStockByLengthTableProps) => {
  const { toast } = useToast();
  const [stockData, setStockData] = useState<StockByLength[]>(
    WOOD_LENGTHS.map(length => ({ length, quantity: 0 }))
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  // Carregar dados existentes
  useEffect(() => {
    if (productId && companyId) {
      loadStockData();
    }
  }, [productId, companyId]);

  const loadStockData = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('mod_estoque_produto_comprimento')
        .select('*')
        .eq('product_id', productId)
        .eq('hub_company_id', companyId);

      if (error) throw error;

      if (data && data.length > 0) {
        const loadedData = WOOD_LENGTHS.map(length => {
          const found = data.find(d => Math.abs(parseFloat(d.length.toString()) - length) < 0.01);
          return {
            length,
            quantity: found ? found.quantity : 0
          };
        });
        setStockData(loadedData);
      }
    } catch (error: any) {
      console.error('Erro ao carregar estoque por tamanho:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar estoque por tamanho",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleQuantityChange = (length: number, value: string) => {
    const quantity = parseInt(value) || 0;
    setStockData(prev =>
      prev.map(item =>
        item.length === length ? { ...item, quantity } : item
      )
    );
  };

  const handleSave = async () => {
    try {
      setSaving(true);

      // Preparar dados para upsert
      const upsertData = stockData.map(item => ({
        product_id: productId,
        hub_company_id: companyId, // ✅ Multi-tenant (sistema novo)
        length: item.length,
        quantity: item.quantity
      }));

      const { error } = await supabase
        .from('mod_estoque_produto_comprimento')
        .upsert(upsertData, {
          onConflict: 'product_id,length'
        });

      if (error) throw error;

      // Atualizar estoque total do produto
      const totalStock = stockData.reduce((sum, item) => sum + item.quantity, 0);
      
      await supabase
        .from('mod_estoque_produto')
        .update({ stock_quantity: totalStock })
        .eq('id', productId);

      toast({
        title: "Sucesso",
        description: "Estoque por tamanho salvo com sucesso!"
      });
    } catch (error: any) {
      console.error('Erro ao salvar estoque:', error);
      toast({
        title: "Erro",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const getTotalStock = () => {
    return stockData.reduce((sum, item) => sum + item.quantity, 0);
  };

  if (loading) {
    return <div className="text-sm text-muted-foreground">Carregando estoque...</div>;
  }

  return (
    <div className="space-y-4">
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <div className="flex items-center justify-between">
          <CollapsibleTrigger className="flex items-center gap-2 hover:opacity-70 transition-opacity">
            <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? 'transform rotate-180' : ''}`} />
            <h4 className="text-sm font-semibold">Estoque por Tamanho (metros)</h4>
          </CollapsibleTrigger>
          <div className="text-sm">
            <span className="text-muted-foreground">Total: </span>
            <span className="font-semibold">{getTotalStock()} peças</span>
          </div>
        </div>

        <CollapsibleContent>
          <div className="border rounded-lg overflow-hidden mt-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[100px]">Tamanho</TableHead>
                  <TableHead className="text-right">Quantidade</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stockData.map((item) => (
                  <TableRow key={item.length}>
                    <TableCell className="font-medium">{item.length.toFixed(1)}m</TableCell>
                    <TableCell className="text-right">
                      {readonly ? (
                        <span className="font-medium">{item.quantity}</span>
                      ) : (
                        <Input
                          type="number"
                          min="0"
                          value={item.quantity}
                          onChange={(e) => handleQuantityChange(item.length, e.target.value)}
                          className="w-24 text-right ml-auto"
                        />
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {!readonly && (
            <Button onClick={handleSave} disabled={saving} className="w-full mt-4">
              <Save className="h-4 w-4 mr-2" />
              {saving ? "Salvando..." : "Salvar Estoque"}
            </Button>
          )}
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
};
