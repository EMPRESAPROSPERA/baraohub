import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Badge } from "@/core/ui/library/badge";
import { AlertCircle, Package, Plus, Search } from "lucide-react";
import { useCurrentCompany } from "@/core/hooks/useCurrentCompany";
import { useCompanyProducts } from "@/modules/operacional/estoque/nicho/madereira/hooks/useCompanyProducts";
import { formatCurrency } from "@/modules/plataforma/home/_base/utils/formatters";
import { ScrollArea } from "@/core/ui/library/scroll-area";

interface StockProductSearchProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectProduct: (product: unknown, quantity: number) => void;
}

export const StockProductSearch = ({ open, onOpenChange, onSelectProduct }: StockProductSearchProps) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<unknown>(null);
  const [quantity, setQuantity] = useState(1);

  const { data: companyData } = useCurrentCompany();
  const { data: products = [], isLoading } = useCompanyProducts(companyData?.companyId || null);

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (p.sku && p.sku.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleSelectProduct = () => {
    if (selectedProduct && quantity > 0) {
      onSelectProduct(selectedProduct, quantity);
      setSelectedProduct(null);
      setQuantity(1);
      setSearchTerm("");
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5 text-blue-600" />
            Buscar Produto de Estoque
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Busca */}
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome ou SKU..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          {/* Lista de Produtos */}
          <ScrollArea className="h-[400px] pr-4">
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">
                Carregando produtos...
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <AlertCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                Nenhum produto encontrado
              </div>
            ) : (
              <div className="space-y-2">
                {filteredProducts.map((product) => (
                  <div
                    key={product.id}
                    className="p-4 border rounded-lg border-border hover:border-blue-300 hover:bg-accent transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="font-semibold">{product.name}</div>
                        {product.sku && (
                          <div className="text-sm text-muted-foreground">SKU: {product.sku}</div>
                        )}
                        {product.furniture_type && (
                          <div className="text-sm text-muted-foreground mt-1">
                            {product.furniture_type} • {product.dimensions || 'N/A'}
                          </div>
                        )}
                        {(product.wood_essence || product.wood_caliber || product.wood_length || product.essence || product.gauge || product.size) && (
                          <div className="text-xs text-muted-foreground">
                             {(product.wood_essence || product.essence) && `Essência: ${product.wood_essence || product.essence} • `}
                             {(product.wood_caliber || product.gauge) && `Bitola: ${product.wood_caliber || product.gauge} • `}
                             {(product.wood_length || product.size) && `Tam: ${product.wood_length || product.size}`}
                          </div>
                        )}
                      </div>
                      <div className="text-right ml-4 flex flex-col items-end gap-2">
                        <div className="font-bold text-blue-600 dark:text-blue-400">
                          {formatCurrency(product.price || 0)}
                        </div>
                        <Badge variant={product.stock_quantity > 0 ? "default" : "destructive"}>
                          Estoque: {product.stock_quantity || 0}
                        </Badge>
                        <Button
                          onClick={() => {
                            onSelectProduct(product, 1);
                            setSearchTerm("");
                            onOpenChange(false);
                          }}
                          disabled={product.stock_quantity === 0}
                          className="bg-green-600 hover:bg-green-700 text-white gap-1 h-9 px-4"
                          size="sm"
                        >
                          <Plus className="h-4 w-4" />
                          Adicionar ao Orçamento
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

        </div>
      </DialogContent>
    </Dialog>
  );
};

