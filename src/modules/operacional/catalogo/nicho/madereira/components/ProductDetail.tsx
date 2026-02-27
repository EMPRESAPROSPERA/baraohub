import { useState } from 'react';
import { useProductDetail, Product } from '../hooks/useProductDetail';
import { Button } from '@/core/ui/library/button';
import { Badge } from '@/core/ui/library/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/core/ui/library/dialog';
import { Loader2, Edit2, AlertCircle } from 'lucide-react';
import { ProductEditForm } from './ProductEditForm';
import { useToast } from '@/core/ui/hooks/useToast';

interface ProductDetailProps {
  productId: string | null;
  companyId: string | null;
  isOpen: boolean;
  onClose: () => void;
}

export function ProductDetail({
  productId,
  companyId,
  isOpen,
  onClose,
}: ProductDetailProps) {
  const { product, isLoading, error, updateProduct, isUpdating, updateError } = useProductDetail(productId, companyId);
  const [isEditing, setIsEditing] = useState(false);
  const { toast } = useToast();

  const handleSaveProduct = async (updates: Partial<Product>) => {
    try {
      await updateProduct(updates);
      toast({
        title: 'Sucesso',
        description: 'Produto atualizado com sucesso!',
      });
      setIsEditing(false);
    } catch (err) {
      toast({
        title: 'Erro',
        description: updateError || 'Erro ao atualizar produto',
        variant: 'destructive',
      });
    }
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isLoading ? 'Carregando...' : 'Detalhes do Produto'}
          </DialogTitle>
          <DialogDescription>
            {product?.sku && `SKU: ${product.sku}`}
          </DialogDescription>
        </DialogHeader>

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center h-40">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        )}

        {/* Error State */}
        {error && !isLoading && (
          <Card className="border-destructive/50 bg-destructive/10">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <AlertCircle className="h-5 w-5 text-destructive" />
                <div>
                  <p className="font-semibold text-destructive">Erro ao carregar produto</p>
                  <p className="text-sm text-destructive/80">{error}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Product Content */}
        {!isLoading && !error && product && (
          <div className="space-y-4">
            {isEditing ? (
              <ProductEditForm
                product={product}
                onSave={handleSaveProduct}
                onCancel={() => setIsEditing(false)}
                isSaving={isUpdating}
              />
            ) : (
              <>
                {/* Header with Title and Edit Button */}
                <div className="flex items-start justify-between gap-4 mb-6">
                  <div className="flex-1">
                    <h2 className="text-2xl font-bold">{product.name}</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      {product.description || 'Sem descrição'}
                    </p>
                  </div>
                  <Button
                    onClick={() => setIsEditing(true)}
                    size="sm"
                    className="gap-2"
                  >
                    <Edit2 className="h-4 w-4" />
                    Editar
                  </Button>
                </div>

                {/* Basic Info */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Informações Básicas</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">SKU</label>
                        <p className="font-mono text-sm font-semibold mt-1">{product.sku}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Categoria</label>
                        <p className="text-sm font-semibold mt-1">
                          {product.category_name ? (
                            <Badge variant="secondary">{product.category_name}</Badge>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </p>
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Status</label>
                      <div className="mt-1">
                        <Badge variant={product.is_active ? 'default' : 'secondary'}>
                          {product.is_active ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Pricing */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Preços</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Preço de Venda</label>
                        <p className="text-lg font-semibold text-emerald-600 dark:text-emerald-400 mt-1">
                          R$ {product.price?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Preço de Custo</label>
                        <p className="text-lg font-semibold text-amber-600 dark:text-amber-400 mt-1">
                          R$ {product.cost_price?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </p>
                      </div>
                      {product.sale_price !== undefined && (
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">Preço de Liquidação</label>
                          <p className="text-lg font-semibold text-blue-600 dark:text-blue-400 mt-1">
                            R$ {product.sale_price?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Stock */}
                {product.min_stock !== undefined && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Estoque</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Estoque Mínimo</label>
                        <p className="text-sm font-semibold mt-1">
                          {product.min_stock ? `${product.min_stock} un` : '-'}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Additional Info */}
                {Object.keys(product).length > 10 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Informações Adicionais</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2 text-sm">
                        {product.id && (
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">ID</span>
                            <span className="font-mono text-xs">{product.id}</span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
