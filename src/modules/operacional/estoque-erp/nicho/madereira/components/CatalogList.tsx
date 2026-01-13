import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Card, CardContent } from "@/core/ui/library/card";
import { Pencil, Trash2, Box, Plus } from "lucide-react";
import { cn } from "@/core/ui/utils";

interface CatalogItem {
  id: string;
  name: string;
  sku: string;
  category_name?: string;
  unit_of_measure?: string;
  
  // New Fields
  material?: string; // Was wood_essence
  finish?: string;   // Was processing_type
  
  // Dimensions
  height?: number;
  width?: number;
  length?: number;
  legacy_dims?: string;
  
  current_quantity: number;
  
  // Prices
  sellPrice?: number;
  costPrice?: number;
}

interface CatalogListProps {
  products: CatalogItem[];
  viewMode: 'grid' | 'list';
  onEdit: (product: CatalogItem) => void;
  onDelete: (id: string) => void;
  onAddToQuote?: (product: CatalogItem) => void;
}

export function CatalogList({
  products,
  viewMode,
  onEdit,
  onDelete,
  onAddToQuote
}: CatalogListProps) {
  
  const formatDimensions = (item: CatalogItem) => {
    // If we have numeric dimensions, format them
    if (item.height || item.width || item.length) {
      const parts = [];
      if (item.height) parts.push(`A:${item.height}`);
      if (item.width) parts.push(`L:${item.width}`);
      if (item.length) parts.push(`C:${item.length}`);
      return parts.join(' x ');
    }
    // Fallback to legacy
    return item.legacy_dims || '-';
  };

  const getStockStatus = (quantity: number) => {
    if (quantity === 0) return { label: 'Sem Estoque', variant: 'destructive' as const };
    if (quantity <= 5) return { label: 'Baixo', variant: 'secondary' as const }; // Hardcoded low level for now
    return { label: 'OK', variant: 'default' as const };
  };

  if (viewMode === 'grid') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {products.map((product) => {
          const stockStatus = getStockStatus(product.current_quantity);
          const dimensions = formatDimensions(product);
          
          return (
            <Card key={product.id}>
              <CardContent className="p-4">
                <div className="space-y-2">
                  <div className="flex items-start justify-between">
                    <h3 className="font-medium text-sm truncate pr-2">{product.name}</h3>
                    <Badge variant={stockStatus.variant}>{stockStatus.label}</Badge>
                  </div>
                  
                  <p className="text-xs text-muted-foreground">SKU: {product.sku}</p>
                  
                  {product.category_name && (
                    <p className="text-xs text-muted-foreground">{product.category_name}</p>
                  )}
                  
                  <div className="grid grid-cols-2 gap-1 mt-2">
                      {product.material && (
                        <p className="text-xs text-muted-foreground">
                            <span className="font-semibold">Mat:</span> {product.material}
                        </p>
                      )}
                      
                      {dimensions !== '-' && (
                        <p className="text-xs text-muted-foreground">
                             <span className="font-semibold">Dim:</span> {dimensions}
                        </p>
                      )}

                      {product.finish && (
                        <p className="text-xs text-muted-foreground col-span-2">
                             <span className="font-semibold">Acab:</span> {product.finish}
                        </p>
                      )}
                  </div>
                  
                  <div className="flex items-center justify-between pt-4 border-t mt-2">
                    <div>
                      <p className="text-sm font-medium">
                        {product.current_quantity} {product.unit_of_measure || 'un'}
                      </p>
                    </div>
                    
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onEdit(product)}
                      >
                        <Pencil className="h-3 w-3" />
                      </Button>
                      {onAddToQuote && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onAddToQuote(product)}
                          title="Orçamento"
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      )}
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
            <TableHead>SKU</TableHead>
            <TableHead>Nome</TableHead>
            <TableHead>Categoria</TableHead>
            <TableHead>Material</TableHead>
            <TableHead>Dimensões</TableHead>
            <TableHead>Acabamento</TableHead>
            <TableHead>Qtd</TableHead>
            <TableHead>Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((product) => {
            const stockStatus = getStockStatus(product.current_quantity);
            const dimensions = formatDimensions(product);
            
            return (
              <TableRow key={product.id}>
                <TableCell className="text-xs">{product.sku}</TableCell>
                <TableCell>
                  <div className="font-medium text-sm">{product.name}</div>
                  <Badge variant="outline" className="text-[10px] h-4 mt-1">
                    {stockStatus.label}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs">{product.category_name || '-'}</TableCell>
                <TableCell className="text-xs">{product.material || '-'}</TableCell>
                <TableCell className="text-xs">{dimensions}</TableCell>
                <TableCell className="text-xs">{product.finish || '-'}</TableCell>
                <TableCell className={cn(
                  "font-medium",
                  product.current_quantity === 0 && "text-red-600"
                )}>
                  {product.current_quantity} <span className="text-xs font-normal text-muted-foreground">{product.unit_of_measure}</span>
                </TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onEdit(product)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    {onAddToQuote && (
                      <Button
                        variant="ghost" 
                        size="sm"
                        onClick={() => onAddToQuote(product)}
                        title="Orçamento"
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    )}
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
