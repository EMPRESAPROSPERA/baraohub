import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Badge } from "@/core/ui/library/badge";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Search, PackagePlus, Check } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import ProductForm from '@/modules/erp/estoque/components/ProductForm';

interface Product {
  id: string;
  name: string;
  sku?: string;
  price: number;
  cost?: number;
  stock_quantity?: number;
  furniture_type?: string;
  dimensions?: string;
  finish?: string;
  doors?: number;
  accessories?: string;
  image_url?: string;
  unit_of_measure?: string;
}

interface FurnitureInventoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: Product[];
  categoryName: string;
  onSelectProduct: (product: Product) => void;
  companyId: string;
}

export const FurnitureInventoryModal = ({
  open,
  onOpenChange,
  products,
  categoryName,
  onSelectProduct,
  companyId
}: FurnitureInventoryModalProps) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [isProductFormOpen, setIsProductFormOpen] = useState(false);

  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.furniture_type?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.finish?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSelectProduct = (product: Product) => {
    setSelectedProductId(product.id);
  };

  const handleConfirm = () => {
    const product = products.find(p => p.id === selectedProductId);
    if (product) {
      onSelectProduct(product);
      onOpenChange(false);
      setSelectedProductId(null);
      setSearchTerm('');
    }
  };

  const handleProductCreated = () => {
    setIsProductFormOpen(false);
    // O QueryClient já vai atualizar automaticamente os produtos
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              📦 Estoque de Móveis
              <Badge variant="secondary" className="ml-2">{categoryName}</Badge>
            </DialogTitle>
            <DialogDescription>
              Selecione um móvel do estoque ou cadastre um novo
            </DialogDescription>
          </DialogHeader>

          <Tabs defaultValue="inventory" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="inventory">Consultar Estoque</TabsTrigger>
              <TabsTrigger value="new" onClick={() => setIsProductFormOpen(true)}>
                <PackagePlus className="h-4 w-4 mr-2" />
                Cadastrar Novo
              </TabsTrigger>
            </TabsList>

            <TabsContent value="inventory" className="space-y-4">
              {/* Busca */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por nome, tipo ou acabamento..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              {/* Lista de Produtos */}
              <ScrollArea className="h-[400px] w-full rounded-md border p-4">
                {filteredProducts.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <PackagePlus className="h-16 w-16 text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold mb-2">Nenhum móvel encontrado</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      {searchTerm 
                        ? 'Tente buscar por outro termo'
                        : 'Cadastre o primeiro móvel desta categoria'
                      }
                    </p>
                    <Button 
                      variant="outline" 
                      onClick={() => setIsProductFormOpen(true)}
                      className="text-blue-600 border-blue-600 hover:bg-blue-50"
                    >
                      <PackagePlus className="h-4 w-4 mr-2" />
                      Cadastrar Móvel
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredProducts.map((product) => (
                      <div
                        key={product.id}
                        onClick={() => handleSelectProduct(product)}
                        className={`
                          relative p-4 rounded-lg border-2 cursor-pointer transition-all
                          hover:shadow-md hover:scale-[1.02]
                          ${selectedProductId === product.id 
                            ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/20' 
                            : 'border-border hover:border-blue-300'
                          }
                        `}
                      >
                        {selectedProductId === product.id && (
                          <div className="absolute top-2 right-2 bg-blue-600 text-white rounded-full p-1">
                            <Check className="h-4 w-4" />
                          </div>
                        )}

                        <div className="flex gap-3">
                          {product.image_url && (
                            <img
                              src={product.image_url}
                              alt={product.name}
                              className="h-20 w-20 rounded object-cover border flex-shrink-0"
                            />
                          )}
                          <div className="flex-1 min-w-0">
                            <h4 className="font-semibold text-base mb-1 truncate">
                              {product.name}
                            </h4>
                            
                            {product.furniture_type && (
                              <p className="text-sm text-muted-foreground mb-1">
                                🪑 {product.furniture_type}
                              </p>
                            )}
                            
                            {product.dimensions && (
                              <p className="text-sm text-muted-foreground mb-1">
                                📐 {product.dimensions}
                              </p>
                            )}
                            
                            {product.finish && (
                              <p className="text-sm text-muted-foreground mb-1">
                                🎨 {product.finish}
                              </p>
                            )}

                            {product.doors && product.doors > 0 && (
                              <p className="text-sm text-muted-foreground mb-1">
                                🚪 {product.doors} porta(s)/gaveta(s)
                              </p>
                            )}

                            {product.accessories && (
                              <p className="text-sm text-muted-foreground mb-2">
                                🔧 {product.accessories}
                              </p>
                            )}

                            <div className="flex items-center justify-between mt-2">
                              <span className="text-lg font-bold text-blue-600">
                                R$ {(product.price || 0).toFixed(2)}
                              </span>
                              
                              {product.stock_quantity !== null && product.stock_quantity !== undefined && (
                                <Badge 
                                  variant={product.stock_quantity > 0 ? "default" : "destructive"}
                                  className={product.stock_quantity > 0 ? "bg-green-600" : ""}
                                >
                                  Estoque: {product.stock_quantity}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>

              {/* Botões de Ação */}
              <div className="flex gap-2 justify-end pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={() => {
                    onOpenChange(false);
                    setSelectedProductId(null);
                    setSearchTerm('');
                  }}
                >
                  Cancelar
                </Button>
                <Button
                  onClick={handleConfirm}
                  disabled={!selectedProductId}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <Check className="h-4 w-4 mr-2" />
                  Adicionar ao Orçamento
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="new">
              <div className="py-4">
                <p className="text-sm text-muted-foreground mb-4">
                  Cadastre um novo móvel no estoque
                </p>
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      {/* Modal de Cadastro de Produto */}
      <ProductForm
        isOpen={isProductFormOpen}
        onClose={() => setIsProductFormOpen(false)}
        onSubmit={handleProductCreated}
        currentCompanyId={companyId}
      />
    </>
  );
};
