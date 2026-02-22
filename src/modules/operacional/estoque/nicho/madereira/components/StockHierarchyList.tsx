import { useState } from "react";
import { useStock } from "../hooks/useStock";
import { useCatalogItems } from "@/modules/operacional/catalogo/nicho/madereira/hooks/useCatalogItems";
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
import { AlertCircle, ChevronDown, ChevronRight, Package, Ruler, Search } from "lucide-react";
import { cn } from "@/core/ui/utils";

interface StockProduct {
  id: string;
  name: string;
  sku: string;
  stock_quantity: number;
  unit_of_measure: string;
  category_name?: string;
  has_lengths?: boolean;
  variations?: Array<{
    id: string;
    width: number;
    thickness: number;
    sale_price?: number;
    cost_price?: number;
  }>;
}

interface StockHierarchyListProps {
  companyId: string;
}

export const StockHierarchyList = ({ companyId }: StockHierarchyListProps) => {
  const [expandedProducts, setExpandedProducts] = useState<Set<string>>(new Set());
  const [showZeroBalances, setShowZeroBalances] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const { data: catalogData, isLoading } = useCatalogItems(companyId, { 
    search: searchTerm,
    pageSize: 100 // High enough for list view
  });

  const products = (catalogData?.items || []).map((item: unknown) => ({
    ...item,
    stock_quantity: item.current_quantity || 0,
    category_name: item.category_name,
    variations: item.variations || [] // Capturar variações do backend
  })) as StockProduct[];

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
    const { useBalancesByProduct } = useStock(companyId);
    
    const { data: lengthBalances = [], isLoading: isLoadingDetails } = useBalancesByProduct(
        isExpanded ? product.id : null
    );

    // Frontend filtering for zero balances if needed (though backend could do it)
    const filteredBalances = showZeroBalances 
      ? lengthBalances 
      : lengthBalances.filter(b => b.quantity > 0);

    const hasBalances = filteredBalances.length > 0;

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
                        <div className="px-12 py-4 space-y-4">
                             {/* Variações/Bitolas */}
                             {product.variations && product.variations.length > 0 && (
                               <div className="space-y-2">
                                 <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground uppercase tracking-widest">
                                   <Package className="h-3.5 w-3.5" /> Bitolas Cadastradas
                                 </div>
                                 <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2">
                                   {product.variations.map((variation) => (
                                     <div
                                       key={variation.id}
                                       className="flex flex-col gap-1 p-2.5 rounded-lg border bg-primary/5 border-primary/20"
                                     >
                                       <div className="font-bold text-sm text-primary">
                                         {variation.thickness}mm × {variation.width}mm
                                       </div>
                                       {variation.sale_price && (
                                         <div className="text-[10px] text-muted-foreground">
                                           Venda: R$ {Number(variation.sale_price).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                         </div>
                                       )}
                                     </div>
                                   ))}
                                 </div>
                               </div>
                             )}

                             {/* Detalhamento por Comprimento */}
                             <div className="border-t pt-4">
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
                                     {filteredBalances.map((item) => (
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
                        </div>
                    </TableCell>
                </TableRow>
            )}
        </>
    );
}
