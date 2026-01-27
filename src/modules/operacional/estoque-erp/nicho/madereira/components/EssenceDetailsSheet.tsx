import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/core/ui/library/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Package, Ruler, Box, AlertTriangle } from "lucide-react";

interface Product {
  id: string;
  sku: string;
  name: string;
  currentStock: number;
  unit_of_measure: string;
  // Dimensions
  woodCaliber?: number;    // Espessura (Bitola)
  woodWidth?: number;      // Largura
  wood_length?: number;     // Comprimento
}

interface EssenceDetailsSheetProps {
  isOpen: boolean;
  onClose: () => void;
  essenceName: string;
  scientificName?: string;
  products: Product[];
  onEditProduct: (product: Product) => void;
}

export function EssenceDetailsSheet({
  isOpen,
  onClose,
  essenceName,
  scientificName,
  products,
  onEditProduct
}: EssenceDetailsSheetProps) {

  // Calculate stats for this specific essence view
  const totalVolume = products.reduce((acc, p) => {
    // Basic calculation approximation if not available directly
    // volume = (T * W * L * Qty) / 1000000 if dimensions in cm/m mixed
    // reusing the volume logic would be ideal, but for now displaying count is safer
    return acc; 
  }, 0);

  const totalPieces = products.reduce((acc, p) => acc + (p.currentStock || 0), 0);

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent className="w-full sm:max-w-2xl flex flex-col h-full bg-background border-l shadow-2xl">
        <SheetHeader className="pb-4 border-b">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
               <Package className="h-6 w-6 text-primary" />
            </div>
            <div>
               <SheetTitle className="text-xl font-bold text-foreground">{essenceName}</SheetTitle>
               {scientificName && (
                 <SheetDescription className="text-sm italic text-muted-foreground">{scientificName}</SheetDescription>
               )}
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4 mt-4">
             <div className="bg-muted/30 p-3 rounded-lg border border-border/50">
                <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Total Peças</span>
                <p className="text-2xl font-bold mt-1 text-foreground">{totalPieces}</p>
             </div>
             <div className="bg-muted/30 p-3 rounded-lg border border-border/50">
                <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Produtos (Lotes)</span>
                <p className="text-2xl font-bold mt-1 text-foreground">{products.length}</p>
             </div>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-hidden mt-6 relative">
             <div className="absolute inset-0 flex flex-col">
                <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                   <Box className="h-4 w-4 text-primary" />
                   Lotes Disponíveis em Estoque
                </h3>
                
                <div className="border rounded-md flex-1 overflow-hidden bg-background">
                  <ScrollArea className="h-full">
                    <Table>
                      <TableHeader className="bg-muted/40 sticky top-0 z-10">
                        <TableRow>
                          <TableHead className="w-[100px]">SKU</TableHead>
                          <TableHead>Dimensões (Esp x Larg x Comp)</TableHead>
                          <TableHead className="text-right">Estoque</TableHead>
                          <TableHead className="w-[80px]"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {products.length === 0 ? (
                           <TableRow>
                              <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                                 Nenhum lote encontrado para esta essência.
                              </TableCell>
                           </TableRow>
                        ) : (
                           products.map((product) => (
                             <TableRow key={product.id} className="hover:bg-muted/20">
                               <TableCell className="font-medium text-xs font-mono">{product.sku || 'N/A'}</TableCell>
                               <TableCell>
                                 <div className="flex flex-col">
                                    <span className="text-sm font-medium">{product.name}</span>
                                    <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                                       <Ruler className="h-3 w-3" />
                                       {product.woodCaliber ? `${product.woodCaliber}cm` : '-'} x {product.woodWidth ? `${product.woodWidth}cm` : '-'} x {product.wood_length ? `${product.wood_length}m` : '-'}
                                    </div>
                                 </div>
                               </TableCell>
                               <TableCell className="text-right">
                                  <div className="flex flex-col items-end">
                                     <span className={product.currentStock <= 0 ? "text-destructive font-bold" : "font-semibold"}>
                                       {product.currentStock}
                                     </span>
                                     <span className="text-[10px] text-muted-foreground uppercase">{product.unit_of_measure || 'un'}</span>
                                  </div>
                               </TableCell>
                               <TableCell>
                                 <Button 
                                   variant="ghost" 
                                   size="sm" 
                                   onClick={() => onEditProduct(product)}
                                   className="text-primary hover:text-primary hover:bg-primary/10 h-7 text-xs"
                                 >
                                   Detalhes
                                 </Button>
                               </TableCell>
                             </TableRow>
                           ))
                        )}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                </div>
             </div>
        </div>
        
        <div className="mt-4 pt-4 border-t flex justify-end">
           <Button variant="outline" onClick={onClose}>Fechar</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
