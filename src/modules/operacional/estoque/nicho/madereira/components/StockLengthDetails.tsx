import { useState, useEffect } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { useToast } from "@/core/ui/hooks/useToast";
import { stockRepository } from "../repositories/StockRepository";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Ruler, Package } from "lucide-react";

interface StockLengthDetailsProps {
  productId: string;
  companyId: string;
}

interface LengthBalance {
  length: number;
  quantity: number;
  total_value: number;
}

export const StockLengthDetails = ({ productId, companyId }: StockLengthDetailsProps) => {
  const [data, setData] = useState<LengthBalance[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (productId && companyId) {
      loadData();
    }
  }, [productId, companyId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const balances = await stockRepository.getBalancesByLength(companyId, productId);
      setData(balances);
    } catch (error) {
      console.error('Error loading balances:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="p-4 text-xs text-muted-foreground">Carregando detalhes...</div>;

  if (data.length === 0) {
    return (
        <div className="p-4 text-center text-xs text-muted-foreground flex flex-col items-center gap-2">
            <Package className="h-8 w-8 opacity-20" />
            <span>Nenhum saldo detalhado por comprimento.</span>
        </div>
    );
  }

  const totalQty = data.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <div className="w-[300px] p-2">
      <div className="flex items-center justify-between mb-2 px-2">
        <h4 className="text-xs font-bold uppercase tracking-wider flex items-center gap-2">
            <Ruler className="h-3.5 w-3.5" /> Detalhes por Comprimento
        </h4>
        <span className="text-xs font-bold bg-primary/10 text-primary px-2 py-0.5 rounded-full">
            Total: {totalQty}
        </span>
      </div>
      
      <div className="border rounded-md overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow className="hover:bg-transparent">
                <TableHead className="h-8 text-[10px] font-bold uppercase w-[80px]">Comprimento</TableHead>
                <TableHead className="h-8 text-[10px] font-bold uppercase text-right">Qtd</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((item) => (
                <TableRow key={item.length} className="h-8 hover:bg-muted/20">
                  <TableCell className="p-2 py-1 font-medium text-xs">{item.length.toFixed(2)}m</TableCell>
                  <TableCell className="p-2 py-1 text-right text-xs">{item.quantity}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
      </div>
    </div>
  );
};
