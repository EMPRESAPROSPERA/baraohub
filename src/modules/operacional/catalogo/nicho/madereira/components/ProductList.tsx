import { useState, useCallback } from 'react';
import { useDebounce } from '@/core/hooks/useDebounce';
import { useProductList, ProductListFilters } from '../hooks/useProductList';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Badge } from '@/core/ui/library/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/core/ui/library/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/core/ui/library/select';
import { Card, CardContent } from '@/core/ui/library/card';
import { ArrowUp, ArrowDown, ArrowUpDown, ChevronLeft, ChevronRight, MoreVertical } from 'lucide-react';
import { cn } from '@/core/ui/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/core/ui/library/dropdown-menu';

interface ProductListProps {
  companyId: string | null;
  onEdit?: (productId: string) => void;
  onView?: (productId: string) => void;
  onDelete?: (productId: string) => void;
}

export function ProductList({
  companyId,
  onEdit,
  onView,
  onDelete,
}: ProductListProps) {
  // State for filters
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'price' | 'created_at' | 'updated_at' | 'sku'>('name');
  const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC'>('ASC');

  // Debounce search
  const debouncedSearch = useDebounce(search, 300);

  // Build filters object
  const filters: ProductListFilters = {
    page,
    limit,
    search: debouncedSearch,
    category: selectedCategory || undefined,
    is_active: selectedStatus === 'all' ? undefined : selectedStatus === 'active',
    sort_by: sortBy,
    sort_order: sortOrder,
  };

  // Fetch products
  const { data: result, isLoading, error } = useProductList(companyId, filters);
  const products = result?.data || [];
  const meta = result?.meta || {
    total: 0,
    page: 1,
    limit: 20,
    pages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  };

  const handleSort = useCallback((field: typeof sortBy) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'ASC' ? 'DESC' : 'ASC');
    } else {
      setSortBy(field);
      setSortOrder('ASC');
    }
    setPage(1);
  }, [sortBy, sortOrder]);

  const handleClearFilters = () => {
    setSearch('');
    setSelectedCategory('');
    setSelectedStatus('all');
    setPage(1);
  };

  const renderSortIcon = (field: typeof sortBy) => {
    if (sortBy !== field) return <ArrowUpDown className="h-4 w-4 opacity-40" />;
    return sortOrder === 'ASC' ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />;
  };

  return (
    <div className="space-y-4">
      {/* Filters Section */}
      <Card>
        <CardContent className="pt-6 space-y-4">
          {/* Search and Status Row */}
          <div className="flex gap-4 flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <label className="text-[10px] font-bold text-muted-foreground uppercase mb-1 block">Buscar por Nome/SKU</label>
              <Input
                placeholder="Buscar..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="h-9"
              />
            </div>

            <div className="w-[180px]">
              <label className="text-[10px] font-bold text-muted-foreground uppercase mb-1 block">Categoria</label>
              <Input
                placeholder="Filtrar categoria..."
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setPage(1);
                }}
                className="h-9"
              />
            </div>

            <div className="w-[140px]">
              <label className="text-[10px] font-bold text-muted-foreground uppercase mb-1 block">Status</label>
              <Select value={selectedStatus} onValueChange={(v: any) => {
                setSelectedStatus(v);
                setPage(1);
              }}>
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="active">Ativo</SelectItem>
                  <SelectItem value="inactive">Inativo</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleClearFilters}
              className="self-end h-9"
            >
              Limpar Filtros
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center h-32">
          <div className="text-muted-foreground">Carregando produtos...</div>
        </div>
      )}

      {/* Error State */}
      {error && (
        <Card className="border-destructive/50 bg-destructive/10">
          <CardContent className="pt-6">
            <p className="text-destructive text-sm">
              Erro ao carregar produtos. Verifique sua conexão e tente novamente.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {!isLoading && !error && products.length === 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <p className="text-muted-foreground">Nenhum produto encontrado</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Table */}
      {!isLoading && !error && products.length > 0 && (
        <>
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead
                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => handleSort('name')}
                  >
                    <div className="flex items-center gap-2">
                      Nome
                      {renderSortIcon('name')}
                    </div>
                  </TableHead>
                  <TableHead
                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => handleSort('sku')}
                  >
                    <div className="flex items-center gap-2">
                      SKU
                      {renderSortIcon('sku')}
                    </div>
                  </TableHead>
                  <TableHead
                    className="cursor-pointer hover:bg-muted/50 transition-colors text-right"
                    onClick={() => handleSort('price')}
                  >
                    <div className="flex items-center gap-2 justify-end">
                      Preço Venda
                      {renderSortIcon('price')}
                    </div>
                  </TableHead>
                  <TableHead className="text-right">Preço Custo</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((product) => (
                  <TableRow
                    key={product.id}
                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => onView?.(product.id)}
                  >
                    <TableCell className="font-medium">{product.name}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {product.sku}
                    </TableCell>
                    <TableCell className="text-right font-semibold text-emerald-600 dark:text-emerald-400">
                      R$ {product.price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      R$ {product.cost_price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell>
                      {product.category_name && (
                        <Badge variant="secondary" className="text-xs">
                          {product.category_name}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={product.is_active ? 'default' : 'secondary'} className="text-xs">
                        {product.is_active ? 'Ativo' : 'Inativo'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Ações</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => onView?.(product.id)}>
                            Visualizar
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => onEdit?.(product.id)}>
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => onDelete?.(product.id)}
                            className="text-destructive"
                          >
                            Excluir
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between py-4">
            <div className="text-sm text-muted-foreground">
              Página {meta.page} de {meta.pages || 1} ({meta.total} produtos)
            </div>

            <div className="flex gap-2 items-center">
              <Button
                variant="outline"
                size="sm"
                disabled={!meta.hasPreviousPage}
                onClick={() => setPage(1)}
              >
                Primeira
              </Button>

              <Button
                variant="outline"
                size="sm"
                disabled={!meta.hasPreviousPage}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>

              <Input
                type="number"
                min={1}
                max={meta.pages || 1}
                value={page}
                onChange={(e) => {
                  const newPage = parseInt(e.target.value, 10);
                  if (newPage >= 1 && newPage <= (meta.pages || 1)) {
                    setPage(newPage);
                  }
                }}
                className="w-12 h-9 text-center"
              />

              <Button
                variant="outline"
                size="sm"
                disabled={!meta.hasNextPage}
                onClick={() => setPage(page + 1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>

              <Button
                variant="outline"
                size="sm"
                disabled={!meta.hasNextPage}
                onClick={() => setPage(meta.pages || 1)}
              >
                Última
              </Button>

              <Select value={String(limit)} onValueChange={(v) => {
                setLimit(parseInt(v, 10));
                setPage(1);
              }}>
                <SelectTrigger className="w-20 h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="20">20</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
