import { useEffect, useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Input } from "@/core/ui/library/input";
import { Button } from "@/core/ui/library/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/core/ui/library/collapsible";
import { ChevronDown, Save } from "lucide-react";
import { useToast } from "@/core/ui/hooks/useToast";
import { stockRepository } from "@/modules/operacional/estoque/nicho/madereira/repositories/StockRepository";
import { useWoodStockByLength } from "@/modules/comercial/crm/nicho/madereira/comercial/shared/hooks/useWoodStockByLength";
import { useAuth } from "@/core/systems/auth/hooks/useAuth";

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
  const { user } = useAuth();
  
  // Use new hook for fetching
  const { data: serverStockData, isLoading: loading, refetch } = useWoodStockByLength(productId, companyId);
  
  const [stockData, setStockData] = useState<StockByLength[]>(
    WOOD_LENGTHS.map(length => ({ length, quantity: 0 }))
  );
  
  const [saving, setSaving] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  // Sync local state with server data
  useEffect(() => {
    if (serverStockData) {
      const mergedData = WOOD_LENGTHS.map(length => {
        const found = serverStockData.find(d => Math.abs(d.length - length) < 0.01);
        return {
          length,
          quantity: found ? found.quantity : 0
        };
      });
      setStockData(mergedData);
    }
  }, [serverStockData]);

  const handleQuantityChange = (length: number, value: string) => {
    const quantity = parseInt(value) || 0;
    setStockData(prev =>
      prev.map(item =>
        item.length === length ? { ...item, quantity } : item
      )
    );
  };

  const handleSave = async () => {
    if (!user?.id) {
       toast({ title: "Erro", description: "Usuário não identificado", variant: "destructive" });
       return;
    }

    try {
      setSaving(true);
      
      // Calculate deltas and create movements
      let updatesCount = 0;
      
      for (const item of stockData) {
          const currentServerItem = serverStockData?.find(d => Math.abs(d.length - item.length) < 0.01);
          const currentQty = currentServerItem ? currentServerItem.quantity : 0;
          const diff = item.quantity - currentQty;
          
          if (diff !== 0) {
              const type = diff > 0 ? 'entrada' : 'saida';
              const reason = diff > 0 ? 'Ajuste de Estoque (Entrada Manual)' : 'Ajuste de Estoque (Saída Manual)';
              
              await stockRepository.createMovement(companyId, user.id, {
                  product_id: productId,
                  movement_type: type,
                  quantity: Math.abs(diff),
                  length: item.length,
                  reason: reason
              });
              updatesCount++;
          }
      }

      if (updatesCount > 0) {
        toast({
            title: "Sucesso",
            description: `${updatesCount} ajustes de estoque realizados.`
        });
        refetch(); // Refresh data
      } else {
        toast({
            title: "Info",
            description: "Nenhuma alteração detectada."
        });
      }

    } catch (error: unknown) {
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
