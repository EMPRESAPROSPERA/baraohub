import { useState } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/core/ui/library/table';
import { Badge } from '@/core/ui/library/badge';
import { Button } from '@/core/ui/library/button';
import { FileText, Lock, MoreHorizontal, Package } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/core/ui/library/dropdown-menu';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { DofLote } from '../../types/dof.types';
import { COLOR_TAGS, DOF_STATUS_LABELS } from '../../types/dof.types';
import { useBlockDofLote } from '../../hooks/useDofLotes';
import { AddStockPiecesDialog } from './AddStockPiecesDialog';

interface DofLotesTableProps {
  lotes: DofLote[];
  onViewDetails?: (lote: DofLote) => void;
  onEdit?: (lote: DofLote) => void;
}

export function DofLotesTable({ lotes, onViewDetails, onEdit }: DofLotesTableProps) {
  const blockLote = useBlockDofLote();
  const [showAddPieces, setShowAddPieces] = useState(false);
  const [selectedLoteForPieces, setSelectedLoteForPieces] = useState<DofLote | null>(null);

  const handleOpenAddPieces = (lote: DofLote, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedLoteForPieces(lote);
    setShowAddPieces(true);
  };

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

  const formatQuantity = (qty: number, unit: string) => {
    return `${qty.toFixed(2)} ${unit}`;
  };

  return (
    <>
      <Table>
      <TableHeader>
        <TableRow className="bg-gradient-to-r from-slate-50 to-gray-50 dark:from-gray-800 dark:to-gray-900 border-b-2 border-gray-200 dark:border-gray-700 hover:bg-gradient-to-r hover:from-slate-50 hover:to-gray-50 dark:hover:from-gray-800 dark:hover:to-gray-900">
          <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 rounded-tl-lg">
            <span className="text-xs">Cor</span>
          </TableHead>
          <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2">
            <span className="text-xs">Nº DOF</span>
          </TableHead>
          <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2">
            <span className="text-xs">Espécie</span>
          </TableHead>
          <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2">
            <span className="text-xs">Produto</span>
          </TableHead>
          <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2">
            <span className="text-xs">Fornecedor</span>
          </TableHead>
          <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 text-right">
            <span className="text-xs">Qtd. Inicial</span>
          </TableHead>
          <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 text-right">
            <span className="text-xs">Saldo Atual</span>
          </TableHead>
          <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2">
            <span className="text-xs">Data Entrada</span>
          </TableHead>
          <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2">
            <span className="text-xs">Status</span>
          </TableHead>
          <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 w-[100px] rounded-tr-lg">
            <span className="text-xs">Ações</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {lotes.length === 0 ? (
          <TableRow>
            <TableCell colSpan={10} className="text-center py-12 text-muted-foreground">
              Nenhum lote DOF encontrado
            </TableCell>
          </TableRow>
        ) : (
          lotes.map((lote) => (
            <TableRow key={lote.id} className="cursor-pointer hover:bg-muted/50">
              <TableCell onClick={() => onViewDetails?.(lote)}>
                <div className="flex items-center gap-2">
                  <div
                    className="w-4 h-4 rounded-full border"
                    style={{ backgroundColor: getColorHex(lote.color_tag) }}
                  />
                  <span className="text-sm capitalize">{lote.color_tag}</span>
                </div>
              </TableCell>
              <TableCell onClick={() => onViewDetails?.(lote)}>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-medium">{lote.dof_number}</span>
                  {lote.dof_file_url && (
                    <a
                      href={lote.dof_file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-primary hover:text-primary/80"
                    >
                      <FileText className="h-4 w-4" />
                    </a>
                  )}
                </div>
              </TableCell>
              <TableCell onClick={() => onViewDetails?.(lote)}>
                {lote.wood_species || '-'}
              </TableCell>
              <TableCell onClick={() => onViewDetails?.(lote)}>
                {lote.product?.name || '-'}
              </TableCell>
              <TableCell onClick={() => onViewDetails?.(lote)}>
                {lote.supplier?.name || '-'}
              </TableCell>
              <TableCell className="text-right" onClick={() => onViewDetails?.(lote)}>
                {formatQuantity(lote.initial_quantity, lote.unit)}
              </TableCell>
              <TableCell className="text-right" onClick={() => onViewDetails?.(lote)}>
                <span className={lote.current_quantity <= 0 ? 'text-muted-foreground' : 'font-medium'}>
                  {formatQuantity(lote.current_quantity, lote.unit)}
                </span>
              </TableCell>
              <TableCell onClick={() => onViewDetails?.(lote)}>
                {format(new Date(lote.entry_date), 'dd/MM/yyyy', { locale: ptBR })}
              </TableCell>
              <TableCell onClick={() => onViewDetails?.(lote)}>
                <Badge variant={getStatusColor(lote.status)}>
                  {DOF_STATUS_LABELS[lote.status]}
                </Badge>
              </TableCell>
              <TableCell onClick={(e) => e.stopPropagation()} className="w-[100px]">
                <div className="flex items-center gap-1">
                  {lote.status === 'ativo' && (lote.current_quantity ?? 0) > 0 && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={(e) => handleOpenAddPieces(lote, e)}
                      className="gap-1 h-7 text-xs"
                    >
                      <Package className="h-3 w-3" />
                      Lançar Peças
                    </Button>
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                        <MoreHorizontal className="h-3.5 w-3.5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onViewDetails?.(lote)}>
                        Ver Detalhes
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onEdit?.(lote)}>
                        Editar
                      </DropdownMenuItem>
                      {lote.status === 'ativo' && (
                        <DropdownMenuItem
                        onClick={() => blockLote.mutate(lote.id)}
                        className="text-destructive"
                      >
                          <Lock className="h-4 w-4 mr-2" />
                        Bloquear Lote
                      </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
      </Table>

      {/* Dialog de Lançamento de Peças */}
      {selectedLoteForPieces && (
        <AddStockPiecesDialog
          lote={selectedLoteForPieces}
          open={showAddPieces}
          onOpenChange={setShowAddPieces}
        />
      )}
    </>
  );
}
