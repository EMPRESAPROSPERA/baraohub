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
import { FileText, Lock, MoreHorizontal, Trash2 } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/core/ui/library/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/core/ui/library/alert-dialog';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useState, memo } from 'react';
import { COLOR_TAGS, DOF_STATUS_LABELS, type DofLote } from '../../types/dof.types';
import { useBlockDofLote } from '../../hooks/useDofLotes';
import { useDeleteDofLote } from '../../hooks/useDeleteDofLote';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useDofLoteCurrentQuantity } from '../../hooks/useDofProducts';

interface DofLotesTableProps {
  lotes: DofLote[];
  onViewDetails?: (lote: DofLote) => void;
  onEdit?: (lote: DofLote) => void;
}

const formatQuantity = (qty: number, unit: string) => {
  return `${qty.toFixed(2)} ${unit}`;
};

/**
 * Componente para exibir o saldo atual calculado de um lote DOF
 * Otimizado com memo para evitar re-renders desnecessários
 */
const DofLoteCurrentQuantity = memo(({ loteId, unit }: { loteId: string; unit: string }) => {
  const currentQuantity = useDofLoteCurrentQuantity(loteId);
  
  return (
    <span className={currentQuantity <= 0 ? 'text-muted-foreground' : 'font-medium'}>
      {formatQuantity(Math.max(0, currentQuantity), unit)}
    </span>
  );
});

DofLoteCurrentQuantity.displayName = 'DofLoteCurrentQuantity';

/**
 * Componente para exibir o status calculado de um lote DOF
 * Calcula o status baseado no saldo real (cargas - saídas)
 * Mantém 'bloqueado' se o status manual for bloqueado
 */
const DofLoteStatus = memo(({ 
  loteId, 
  manualStatus 
}: { 
  loteId: string; 
  manualStatus: DofLote['status'] 
}) => {
  const currentQuantity = useDofLoteCurrentQuantity(loteId);
  
  // Se estiver bloqueado manualmente, manter bloqueado
  if (manualStatus === 'bloqueado') {
    return (
      <Badge variant="destructive">
        {DOF_STATUS_LABELS['bloqueado']}
      </Badge>
    );
  }
  
  // Calcular status baseado no saldo real
  const calculatedStatus: DofLote['status'] = currentQuantity > 0 ? 'ativo' : 'encerrado';
  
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
    <Badge variant={getStatusColor(calculatedStatus)}>
      {DOF_STATUS_LABELS[calculatedStatus]}
    </Badge>
  );
});

DofLoteStatus.displayName = 'DofLoteStatus';

/**
 * Componente para o menu de ações de um lote DOF
 * Calcula o status baseado no saldo real para mostrar/ocultar ações apropriadas
 */
const DofLoteActionsMenu = memo(({ 
  lote,
  onViewDetails,
  onEdit,
  onBlock,
  onDelete,
}: {
  lote: DofLote;
  onViewDetails?: (lote: DofLote) => void;
  onEdit?: (lote: DofLote) => void;
  onBlock: (id: string) => void;
  onDelete: (lote: DofLote) => void;
}) => {
  const currentQuantity = useDofLoteCurrentQuantity(lote.id);
  
  // Calcular status baseado no saldo real
  // Se estiver bloqueado manualmente, manter bloqueado
  const calculatedStatus: DofLote['status'] = 
    lote.status === 'bloqueado' 
      ? 'bloqueado' 
      : currentQuantity > 0 
        ? 'ativo' 
        : 'encerrado';
  
  return (
    <div className="flex items-center gap-1">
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
          {calculatedStatus === 'ativo' && (
            <DropdownMenuItem
              onClick={() => onBlock(lote.id)}
              className="text-destructive"
            >
              <Lock className="h-4 w-4 mr-2" />
              Bloquear Lote
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            onClick={() => onDelete(lote)}
            className="text-destructive"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Deletar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
});

DofLoteActionsMenu.displayName = 'DofLoteActionsMenu';

export function DofLotesTable({ lotes, onViewDetails, onEdit }: DofLotesTableProps) {
  const blockLote = useBlockDofLote();
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId || '';
  const deleteLote = useDeleteDofLote(companyId);
  const [loteToDelete, setLoteToDelete] = useState<DofLote | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const handleDeleteClick = (lote: DofLote) => {
    setLoteToDelete(lote);
    setShowDeleteDialog(true);
  };

  const handleConfirmDelete = () => {
    if (loteToDelete) {
      deleteLote.mutate(loteToDelete.id, {
        onSuccess: () => {
          setShowDeleteDialog(false);
          setLoteToDelete(null);
        },
      });
    }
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

  return (
    <>
      <Table>
      <TableHeader>
        <TableRow className="bg-gradient-to-r from-slate-50 to-gray-50 dark:from-gray-800 dark:to-gray-900 border-b-2 border-gray-200 dark:border-gray-700 hover:bg-gradient-to-r hover:from-slate-50 hover:to-gray-50 dark:hover:from-gray-800 dark:hover:to-gray-900">
          <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 rounded-tl-lg">
            <span className="text-xs ml-[15px]">Cor</span>
          </TableHead>
          <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2">
            <span className="text-xs">Nº DOF</span>
          </TableHead>
          <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2">
            <span className="text-xs">Espécie</span>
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
            <TableCell colSpan={9} className="text-center py-12 text-muted-foreground">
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
                {lote.supplier?.name || '-'}
              </TableCell>
              <TableCell className="text-right" onClick={() => onViewDetails?.(lote)}>
                {formatQuantity(lote.initial_quantity, lote.unit)}
              </TableCell>
              <TableCell className="text-right" onClick={() => onViewDetails?.(lote)}>
                <DofLoteCurrentQuantity loteId={lote.id} unit={lote.unit} />
              </TableCell>
              <TableCell onClick={() => onViewDetails?.(lote)}>
                {format(new Date(lote.entry_date), 'dd/MM/yyyy', { locale: ptBR })}
              </TableCell>
              <TableCell onClick={() => onViewDetails?.(lote)}>
                <DofLoteStatus loteId={lote.id} manualStatus={lote.status} />
              </TableCell>
              <TableCell onClick={(e) => e.stopPropagation()} className="w-[100px]">
                <DofLoteActionsMenu
                  lote={lote}
                  onViewDetails={onViewDetails}
                  onEdit={onEdit}
                  onBlock={(id) => blockLote.mutate(id)}
                  onDelete={handleDeleteClick}
                />
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
      </Table>

      {/* Dialog de confirmação de exclusão */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir o lote DOF <strong>{loteToDelete?.dof_number}</strong>?
              <br />
              <br />
              Esta ação irá excluir <strong>permanentemente</strong>:
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>O lote DOF e todas as suas informações</li>
                <li>Todas as cargas vinculadas (em cascata)</li>
                <li>Todas as saídas relacionadas (em cascata)</li>
                <li>Todos os arquivos anexados (em cascata)</li>
              </ul>
              <br />
              Os produtos vinculados terão seus campos DOF limpos automaticamente.
              <br />
              <br />
              <strong className="text-destructive">Esta ação não pode ser desfeita.</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteLote.isPending}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={deleteLote.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteLote.isPending ? 'Excluindo...' : 'Excluir Permanentemente'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
