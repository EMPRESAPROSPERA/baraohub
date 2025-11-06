import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Search, Package, AlertCircle } from "lucide-react";
import { useCurrentCompany } from "@/hooks/useCurrentCompany";
import { useCompanyProducts } from "@/hooks/useCompanyProducts";
import { formatCurrency } from "@/modules/dashboard/utils/formatters";
import { ScrollArea } from "@/components/ui/scroll-area";

interface StockProductSearchProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectProduct: (product: any, quantity: number) => void;
}

export const StockProductSearch = ({ open, onOpenChange, onSelectProduct }: StockProductSearchProps) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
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
                    onClick={() => setSelectedProduct(product)}
                    className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                      selectedProduct?.id === product.id
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-950'
                        : 'border-border hover:border-blue-300 hover:bg-accent'
                    }`}
                  >
                    <div className="flex items-start justify-between">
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
                      </div>
                      <div className="text-right ml-4">
                        <div className="font-bold text-blue-600 dark:text-blue-400">
                          {formatCurrency(product.price || 0)}
                        </div>
                        <Badge variant={product.stock_quantity > 0 ? "default" : "destructive"} className="mt-1">
                          Estoque: {product.stock_quantity || 0}
                        </Badge>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          {/* Quantidade e Ações */}
          {selectedProduct && (
            <div className="border-t pt-4 space-y-4">
              <div className="flex items-end gap-4">
                <div className="flex-1">
                  <Label>Quantidade</Label>
                  <Input
                    type="number"
                    min="1"
                    max={selectedProduct.stock_quantity || 999}
                    value={quantity}
                    onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                  />
                </div>
                <div className="flex-1">
                  <Label>Total</Label>
                  <div className="font-bold text-xl text-blue-600 dark:text-blue-400">
                    {formatCurrency((selectedProduct.price || 0) * quantity)}
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <Button variant="outline" onClick={() => onOpenChange(false)} className="flex-1">
                  Cancelar
                </Button>
                <Button onClick={handleSelectProduct} className="flex-1 bg-blue-600 hover:bg-blue-700">
                  Adicionar ao Orçamento
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
