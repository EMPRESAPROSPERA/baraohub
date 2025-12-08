import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Card, CardContent } from "@/core/ui/library/card";
import { Pencil, Trash2, AlertTriangle } from "lucide-react";
import { cn } from "@/core/ui/utils";

interface Product {
  id: string;
  name: string;
  sku: string;
  category_name?: string;
  unit_name?: string;
  wood_essence?: string;
  caliber_size?: string;
  current_quantity: number;
  min_stock_level?: number;
  cost_price?: number;
  sale_price?: number;
  image_url?: string;
}

interface EstoqueProductListProps {
  products: Product[];
  viewMode: 'grid' | 'list';
  onEdit: (product: Product) => void;
  onDelete: (id: string) => void;
  onImageClick: (url: string, name: string) => void;
}

export function EstoqueProductList({
  products,
  viewMode,
  onEdit,
  onDelete,
  onImageClick
}: EstoqueProductListProps) {
  
  const getStockStatus = (quantity: number, minLevel?: number) => {
    if (quantity === 0) return { label: 'Sem Estoque', variant: 'destructive' as const };
    if (minLevel && quantity <= minLevel) return { label: 'Baixo', variant: 'warning' as const };
    return { label: 'OK', variant: 'default' as const };
  };

  if (viewMode === 'grid') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {products.map((product) => {
          const stockStatus = getStockStatus(product.current_quantity, product.min_stock_level);
          
          return (
            <Card key={product.id}>
              <CardContent className="p-4">
                {product.image_url && (
                  <img
                    src={product.image_url}
                    alt={product.name}
                    className="w-full h-32 object-cover rounded-md mb-3 cursor-pointer hover:opacity-80 transition-opacity"
                    onClick={() => onImageClick(product.image_url!, product.name)}
                  />
                )}
                
                <div className="space-y-2">
                  <div className="flex items-start justify-between">
                    <h3 className="font-medium text-sm">{product.name}</h3>
                    <Badge variant={stockStatus.variant}>{stockStatus.label}</Badge>
                  </div>
                  
                  <p className="text-xs text-muted-foreground">SKU: {product.sku}</p>
                  
                  {product.category_name && (
                    <p className="text-xs text-muted-foreground">{product.category_name}</p>
                  )}
                  
                  {product.wood_essence && (
                    <p className="text-xs">Essência: {product.wood_essence}</p>
                  )}
                  
                  {product.caliber_size && (
                    <p className="text-xs">Calibre: {product.caliber_size}</p>
                  )}
                  
                  <div className="flex items-center justify-between pt-2">
                    <div>
                      <p className="text-sm font-medium">
                        {product.current_quantity} {product.unit_name || 'un'}
                      </p>
                      {product.sale_price && (
                        <p className="text-xs text-muted-foreground">
                          R$ {product.sale_price.toFixed(2)}
                        </p>
                      )}
                    </div>
                    
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onEdit(product)}
                      >
                        <Pencil className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onDelete(product.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    );
  }

  // List View
  return (
    <div className="border rounded-lg">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Produto</TableHead>
            <TableHead>Categoria</TableHead>
            <TableHead>Essência</TableHead>
            <TableHead>Calibre</TableHead>
            <TableHead>Qtd</TableHead>
            <TableHead>Unidade</TableHead>
            <TableHead>Preço</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((product) => {
            const stockStatus = getStockStatus(product.current_quantity, product.min_stock_level);
            
            return (
              <TableRow key={product.id}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {product.image_url && (
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className="w-10 h-10 object-cover rounded cursor-pointer"
                        onClick={() => onImageClick(product.image_url!, product.name)}
                      />
                    )}
                    <div>
                      <p className="font-medium text-sm">{product.name}</p>
                      <p className="text-xs text-muted-foreground">SKU: {product.sku}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>{product.category_name || '-'}</TableCell>
                <TableCell>{product.wood_essence || '-'}</TableCell>
                <TableCell>{product.caliber_size || '-'}</TableCell>
                <TableCell className={cn(
                  "font-medium",
                  product.current_quantity === 0 && "text-red-600",
                  product.min_stock_level && product.current_quantity <= product.min_stock_level && "text-yellow-600"
                )}>
                  {product.current_quantity}
                </TableCell>
                <TableCell>{product.unit_name || 'un'}</TableCell>
                <TableCell>
                  {product.sale_price ? `R$ ${product.sale_price.toFixed(2)}` : '-'}
                </TableCell>
                <TableCell>
                  <Badge variant={stockStatus.variant}>{stockStatus.label}</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex gap-1 justify-end">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onEdit(product)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onDelete(product.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
