import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { stockRepository } from "../repositories/StockRepository";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/core/ui/library/table";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Badge } from "@/core/ui/library/badge";
import { Switch } from "@/core/ui/library/switch";
import { Label } from "@/core/ui/library/label";
import { ChevronRight, ChevronDown, Package, Search, Ruler, AlertCircle } from "lucide-react";
import { cn } from "@/core/ui/utils";

interface StockProduct {
  id: string;
  name: string;
  sku: string;
  stock_quantity: number;
  unit_of_measure: string;
  category_name?: string;
  // Metadata for expansion
  has_lengths?: boolean;
}

interface StockHierarchyListProps {
  companyId: string;
}

export const StockHierarchyList = ({ companyId }: StockHierarchyListProps) => {
  const [expandedProducts, setExpandedProducts] = useState<Set<string>>(new Set());
  const [showZeroBalances, setShowZeroBalances] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  // Fetch Products (Parent Items)
  const { data: products = [], isLoading } = useQuery({
    queryKey: ['stock-hierarchy-products', companyId, searchTerm],
    queryFn: async () => {
      let query = supabase
        .from(TABLES.CATALOG_ITEMS)
        .select('*')
        .eq('hub_company_id', companyId)
        .order('name');
      
      if (searchTerm) {
        query = query.ilike('name', `%${searchTerm}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as StockProduct[];
    },
    enabled: !!companyId
  });

  const toggleExpand = (productId: string) => {
    const newSet = new Set(expandedProducts);
    if (newSet.has(productId)) {
      newSet.delete(productId);
    } else {
      newSet.add(productId);
    }
    setExpandedProducts(newSet);
  };

  return (
    <div className="space-y-4 w-full">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-background/50 p-4 rounded-lg border w-full">
         <div className="relative w-full sm:w-72">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
                placeholder="Buscar produto..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
            />
         </div>
         <div className="flex items-center space-x-2">
            <Switch 
                id="show-zeros" 
                checked={showZeroBalances}
                onCheckedChange={setShowZeroBalances}
            />
            <Label htmlFor="show-zeros" className="cursor-pointer text-sm font-medium">
                Mostrar itens zerados
            </Label>
         </div>
      </div>

      <div className="rounded-md border bg-card w-full">
        <Table className="w-full">
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              <TableHead className="w-[50px]"></TableHead>
              <TableHead>Produto</TableHead>
              <TableHead>Categoria</TableHead>
              <TableHead className="text-right">Saldo Total</TableHead>
              <TableHead className="w-[100px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
               <TableRow>
                 <TableCell colSpan={5} className="h-24 text-center">
                    Carregando estoque...
                 </TableCell>
               </TableRow>
            ) : products.length === 0 ? (
                <TableRow>
                 <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                    Nenhum produto encontrado.
                 </TableCell>
               </TableRow>
            ) : (
                products.map((product) => (
                    <ProductRow 
                        key={product.id} 
                        product={product} 
                        isExpanded={expandedProducts.has(product.id)}
                        onToggle={() => toggleExpand(product.id)}
                        companyId={companyId}
                        showZeroBalances={showZeroBalances}
                    />
                ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

// Sub-component for Row Logic
interface ProductRowProps {
    product: StockProduct;
    isExpanded: boolean;
    onToggle: () => void;
    companyId: string;
    showZeroBalances: boolean;
}

const ProductRow = ({ product, isExpanded, onToggle, companyId, showZeroBalances }: ProductRowProps) => {
    // Fetch detailed balances only when expanded
    const { data: lengthBalances = [], isLoading: isLoadingDetails } = useQuery({
        queryKey: ['stock-hierarchy-details', product.id, showZeroBalances],
        queryFn: () => stockRepository.getBalancesByLength(companyId, product.id, showZeroBalances),
        enabled: isExpanded
    });

    const hasBalances = lengthBalances.length > 0;

    return (
        <>
            <TableRow className={cn("group transition-colors", isExpanded ? "bg-muted/30 border-b-0" : "hover:bg-muted/10")}>
                <TableCell className="py-2">
                    <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-8 w-8 p-0"
                        onClick={onToggle}
                    >
                        {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    </Button>
                </TableCell>
                <TableCell className="font-medium py-2">
                    <div className="flex flex-col">
                        <span className="text-sm font-semibold text-foreground/90">{product.name}</span>
                        <span className="text-[10px] text-muted-foreground uppercase">{product.sku}</span>
                    </div>
                </TableCell>
                <TableCell className="py-2">
                    <Badge variant="outline" className="text-[10px] font-normal border-primary/20 text-primary bg-primary/5">
                        {product.category_name || 'Geral'}
                    </Badge>
                </TableCell>
                <TableCell className="text-right py-2">
                     <div className="flex flex-col items-end">
                        <span className={cn("font-bold text-sm", product.stock_quantity <= 0 ? "text-destructive" : "text-foreground")}>
                            {product.stock_quantity?.toFixed(2)}
                        </span>
                        <span className="text-[10px] text-muted-foreground">{product.unit_of_measure}</span>
                    </div>
                </TableCell>
                <TableCell className="py-2">
                   {/* Actions placeholder */}
                </TableCell>
            </TableRow>
            
            {isExpanded && (
                <TableRow className="bg-muted/30 hover:bg-muted/30 border-t-0 shadow-inner">
                    <TableCell colSpan={5} className="p-0">
                        <div className="px-12 py-4 space-y-2">
                             <div className="flex items-center gap-2 mb-2 text-xs font-bold text-muted-foreground uppercase tracking-widest">
                                <Ruler className="h-3.5 w-3.5" /> Detalhamento por Comprimento
                             </div>
                             
                             {isLoadingDetails ? (
                                 <div className="text-sm text-muted-foreground py-2 pl-2">Carregando detalhes...</div>
                             ) : !hasBalances ? (
                                 <div className="flex items-center gap-2 text-sm text-muted-foreground py-2 pl-2 italic">
                                     <AlertCircle className="h-4 w-4 opacity-50" />
                                     Nenhum detalhe de comprimento registrado {showZeroBalances ? '' : '(itens zerados ocultos)'}.
                                 </div>
                             ) : (
                                 <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                                     {lengthBalances.map((item) => (
                                         <div 
                                            key={item.length} 
                                            className={cn(
                                                "flex items-center justify-between p-2 rounded-md border text-sm transition-all",
                                                item.quantity === 0 ? "bg-background/40 opacity-70 border-dashed" : "bg-background shadow-sm border-border"
                                            )}
                                         >
                                             <div className="flex items-center gap-2">
                                                 <span className="font-mono font-bold bg-primary/10 text-primary px-1.5 rounded text-xs">
                                                    {item.length.toFixed(2)}m
                                                 </span>
                                             </div>
                                             <div className="flex items-baseline gap-1">
                                                <span className={cn("font-bold", item.quantity === 0 ? "text-muted-foreground" : "text-foreground")}>
                                                    {item.quantity} 
                                                </span>
                                                <span className="text-[10px] text-muted-foreground font-normal">un</span>
                                             </div>
                                         </div>
                                     ))}
                                 </div>
                             )}
                        </div>
                    </TableCell>
                </TableRow>
            )}
        </>
    );
}
