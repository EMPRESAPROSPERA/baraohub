import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/core/ui/library/dialog';
import { Badge } from '@/core/ui/library/badge';
import { Button } from '@/core/ui/library/button';
import { Separator } from '@/core/ui/library/separator';
import { FileText, Package, TrendingDown, TrendingUp } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { formatNumber } from '@/core/utils/formatters';
import type { DofLote } from '../../types/dof.types';
import { COLOR_TAGS, DOF_STATUS_LABELS, MOVEMENT_REASON_LABELS } from '../../types/dof.types';
import { useStockMovements } from '../../hooks/useStockMovements';
import { useDofProducts } from '../../hooks/useDofProducts';
import { Card } from '@/core/ui/library/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/core/ui/library/table';

interface DofLoteDetailsDialogProps {
  lote: DofLote;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DofLoteDetailsDialog({ lote, open, onOpenChange }: DofLoteDetailsDialogProps) {
  const { data: movements, isLoading: isLoadingMovements } = useStockMovements(lote.id);
  const { data: products, isLoading: isLoadingProducts } = useDofProducts(lote.id);

  const getColorHex = (colorTag: string) => {
    return COLOR_TAGS.find(c => c.value === colorTag)?.color || '#6b7280';
  };

  const getStatusColor = (status: DofLote['status']) => {
    switch (status) {
      case 'ativo':
        return 'default';
      case 'encerrado':
        return 'secondary';
      case 'bloqueado':
        return 'destructive';
      default:
        return 'secondary';
    }
  };


  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div
              className="w-8 h-8 rounded-full border-2"
              style={{ backgroundColor: getColorHex(lote.color_tag) }}
            />
            <div>
              <div>Lote DOF: {lote.dof_number}</div>
              <div className="text-sm font-normal text-muted-foreground capitalize">
                Cor: {lote.color_tag}
              </div>
            </div>
          </DialogTitle>
          <DialogDescription>
            Detalhes completos e histórico de movimentações do lote
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Informações Principais */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-sm text-muted-foreground">Status</div>
              <Badge variant={getStatusColor(lote.status)} className="mt-1">
                {DOF_STATUS_LABELS[lote.status]}
              </Badge>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Data de Entrada</div>
              <div className="font-medium mt-1">
                {format(new Date(lote.entry_date), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
              </div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Espécie de Madeira</div>
              <div className="font-medium mt-1">{lote.wood_species || '-'}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Produto</div>
              <div className="font-medium mt-1">{lote.product?.name || '-'}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Fornecedor</div>
              <div className="font-medium mt-1">{lote.supplier?.name || '-'}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Unidade</div>
              <div className="font-medium mt-1">{lote.unit}</div>
            </div>
          </div>

          {/* Documento DOF */}
          {lote.dof_file_url && (
            <div>
              <div className="text-sm text-muted-foreground mb-2">Documento DOF</div>
              <Button variant="outline" asChild>
                <a href={lote.dof_file_url} target="_blank" rel="noopener noreferrer">
                  <FileText className="h-4 w-4 mr-2" />
                  Abrir PDF do DOF
                </a>
              </Button>
            </div>
          )}

          {/* Saldo */}
          <div className="grid grid-cols-3 gap-4 p-4 bg-muted/50 rounded-lg">
            <div className="text-center">
              <div className="text-sm text-muted-foreground">Quantidade Inicial</div>
              <div className="text-2xl font-bold mt-1">
                {formatNumber(lote.initial_quantity, 2)}
              </div>
              <div className="text-xs text-muted-foreground">{lote.unit}</div>
            </div>
            <div className="text-center">
              <div className="text-sm text-muted-foreground">Saldo Atual</div>
              <div className="text-2xl font-bold mt-1 text-primary">
                {formatNumber(Math.max(0, lote.current_quantity), 2)}
              </div>
              <div className="text-xs text-muted-foreground">{lote.unit}</div>
            </div>
            <div className="text-center">
              <div className="text-sm text-muted-foreground">Utilizado</div>
              <div className="text-2xl font-bold mt-1">
                {formatNumber(Math.max(0, lote.initial_quantity - lote.current_quantity), 2)}
              </div>
              <div className="text-xs text-muted-foreground">
                {formatNumber(Math.max(0, (1 - lote.current_quantity / lote.initial_quantity) * 100), 1)}%
              </div>
            </div>
          </div>

          {/* Observações */}
          {lote.notes && (
            <div>
              <div className="text-sm text-muted-foreground mb-2">Observações</div>
              <div className="p-3 bg-muted/30 rounded-md text-sm">
                {lote.notes}
              </div>
            </div>
          )}

          <Separator />

          {/* Produtos Vinculados */}
          <div>
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Package className="h-5 w-5" />
              Produtos Vinculados
            </h3>

            {isLoadingProducts ? (
              <div className="text-center py-8 text-muted-foreground">
                Carregando produtos...
              </div>
            ) : products && products.length > 0 ? (
              <Card className="p-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Produto</TableHead>
                      <TableHead>SKU</TableHead>
                      <TableHead>Estoque</TableHead>
                      {products.some(p => p.carga) && (
                        <>
                          <TableHead>Quantidade (Carga)</TableHead>
                          <TableHead>Volume (m³)</TableHead>
                          <TableHead>Saldo Restante</TableHead>
                        </>
                      )}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {products.map((product) => (
                      <TableRow key={product.id}>
                        <TableCell className="font-medium">{product.name}</TableCell>
                        <TableCell className="text-muted-foreground">{product.sku || '-'}</TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {formatNumber(Math.max(0, product.stock_quantity), 2)} un
                          </Badge>
                        </TableCell>
                        {products.some(p => p.carga) && (
                          <>
                            <TableCell>
                              {product.carga ? (
                                <span>{formatNumber(Math.max(0, product.carga.quantity), 2)}</span>
                              ) : (
                                <span className="text-muted-foreground">-</span>
                              )}
                            </TableCell>
                            <TableCell>
                              {product.carga ? (
                                <span>{formatNumber(Math.max(0, product.carga.volume_m3), 3)} m³</span>
                              ) : (
                                <span className="text-muted-foreground">-</span>
                              )}
                            </TableCell>
                            <TableCell>
                              {product.carga ? (
                                <Badge
                                  variant={
                                    product.carga.remaining_quantity > 0 ? 'default' : 'secondary'
                                  }
                                >
                                  {formatNumber(Math.max(0, product.carga.remaining_quantity), 2)}
                                </Badge>
                              ) : (
                                <span className="text-muted-foreground">-</span>
                              )}
                            </TableCell>
                          </>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            ) : (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground">
                  Nenhum produto vinculado a este DOF
                </p>
                <p className="text-sm text-muted-foreground mt-2">
                  Os produtos serão vinculados automaticamente ao criar a distribuição de estoque
                </p>
              </Card>
            )}
          </div>

          <Separator />

          {/* Histórico de Movimentações */}
          <div>
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Package className="h-5 w-5" />
              Histórico de Movimentações
            </h3>

            {isLoadingMovements ? (
              <div className="text-center py-8 text-muted-foreground">
                Carregando histórico...
              </div>
            ) : movements && movements.length > 0 ? (
              <div className="space-y-3">
                {movements.map((movement) => (
                  <div
                    key={movement.id}
                    className="flex items-start gap-3 p-3 border rounded-lg"
                  >
                    <div
                      className={`p-2 rounded-full ${
                        movement.direction === 'entrada'
                          ? 'bg-green-500/10 text-green-600'
                          : 'bg-red-500/10 text-red-600'
                      }`}
                    >
                      {movement.direction === 'entrada' ? (
                        <TrendingUp className="h-4 w-4" />
                      ) : (
                        <TrendingDown className="h-4 w-4" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <div className="font-medium">
                          {movement.direction === 'entrada' ? 'Entrada' : 'Saída'} -{' '}
                          {MOVEMENT_REASON_LABELS[movement.reason]}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {format(new Date(movement.movement_date), 'dd/MM/yyyy HH:mm')}
                        </div>
                      </div>
                      <div className="text-sm text-muted-foreground mt-1">
                        Quantidade: {formatNumber(Math.max(0, movement.quantity), 2)} {movement.unit}
                      </div>
                      {movement.notes && (
                        <div className="text-sm text-muted-foreground mt-1">
                          {movement.notes}
                        </div>
                      )}
                      {movement.product && (
                        <div className="text-sm text-muted-foreground mt-1">
                          Produto: {movement.product.name}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                Nenhuma movimentação registrada
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
