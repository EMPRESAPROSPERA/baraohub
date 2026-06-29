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
import { Eye, FileText, Lock, MoreVertical, Package, Pencil, ShieldAlert, Trash2, Unlock } from 'lucide-react';
import { AddStockPiecesDialog } from './AddStockPiecesDialog';
import { useQueryClient } from '@tanstack/react-query';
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
import { memo, useMemo, useState } from 'react';
import { COLOR_TAGS, DOF_STATUS_LABELS, type DofLote } from '../../types/dof.types';
import { useBlockDofLote, useUnlockDofLote } from '../../hooks/useDofLotes';
import { useDeleteDofLote } from '../../hooks/useDeleteDofLote';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useDofLoteCurrentQuantity } from '../../hooks/useDofProducts';
import { type ModuleAction, ModuleDataTable, ModuleRowActions, ModuleTableColumn } from "@/core/ui/Layout/module-ui";


interface DofLotesTableProps {
  lotes: DofLote[];
  onViewDetails?: (lote: DofLote) => void;
  onEdit?: (lote: DofLote) => void;
  isLoading?: boolean;
  page?: number;
  pageSize?: number;
  totalCount?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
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
  onAddPieces,
  onBlock,
  onUnlock,
  onDelete,
  onHardDelete,
  isSuperAdmin,
}: {
  lote: DofLote;
  onViewDetails?: (lote: DofLote) => void;
  onEdit?: (lote: DofLote) => void;
  onAddPieces: (lote: DofLote) => void;
  onBlock: (id: string) => void;
  onUnlock: (id: string) => void;
  onDelete: (lote: DofLote) => void;
  onHardDelete?: (lote: DofLote) => void;
  isSuperAdmin?: boolean;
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
  
  const semRastreio = currentQuantity <= 0 && lote.status !== 'bloqueado';

  const actions: ModuleAction[] = [
    { id: 'view', onClick: (e) => { e.stopPropagation(); onViewDetails?.(lote); } },
    ...(lote.status !== 'bloqueado' ? [{
      id: 'add-pieces',
      label: semRastreio ? 'Incluir Produtos (sem rastreio)' : 'Incluir Produtos',
      icon: Package,
      onClick: (e: React.MouseEvent) => { e.stopPropagation(); onAddPieces(lote); }
    }] : []),
    { id: 'edit', onClick: (e) => { e.stopPropagation(); onEdit?.(lote); } },
    ...(calculatedStatus === 'ativo' ? [{
      id: 'block',
      onClick: (e) => { e.stopPropagation(); onBlock(lote.id); }
    }] : []),
    ...(lote.status === 'bloqueado' ? [{
      id: 'unlock',
      label: 'Desbloquear',
      icon: Unlock,
      onClick: (e) => { e.stopPropagation(); onUnlock(lote.id); }
    }] : []),
    { id: 'delete', onClick: (e) => { e.stopPropagation(); onDelete(lote); } },
    ...(isSuperAdmin ? [{
      id: 'harddelete',
      onClick: (e) => { e.stopPropagation(); onHardDelete?.(lote); }
    }] : [])
  ];

  return <ModuleRowActions actions={actions} />;
});

DofLoteActionsMenu.displayName = 'DofLoteActionsMenu';

export function DofLotesTable({ 
  lotes, 
  onViewDetails, 
  onEdit,
  isLoading,
  page,
  pageSize,
  totalCount,
  onPageChange,
  onPageSizeChange,
}: DofLotesTableProps) {
  const blockLote = useBlockDofLote();
  const unlockLote = useUnlockDofLote();
  const { data: companyScope, isRealSuperAdmin } = useCompanyScope();
  const companyId = companyScope?.companyId || '';
  const deleteLote = useDeleteDofLote(companyId);
  const queryClient = useQueryClient();
  const [loteToDelete, setLoteToDelete] = useState<DofLote | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [loteToAddPieces, setLoteToAddPieces] = useState<DofLote | null>(null);
  const [selectedIds, setSelectedIds] = useState<(string | number)[]>([]);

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

  const columns: ModuleTableColumn[] = useMemo(() => [
    { id: 'color_tag', label: 'Cor', width: '100px' },
    { id: 'dof_number', label: 'Nº DOF', width: '150px' },
    { id: 'wood_species', label: 'Espécie' },
    { id: 'supplier', label: 'Fornecedor' },
    { id: 'initial_quantity', label: 'Qtd. Inicial', align: 'right', width: '120px' },
    { id: 'current_quantity', label: 'Saldo Atual', align: 'right', width: '120px' },
    { id: 'entry_date', label: 'Data Entrada', width: '120px' },
    { id: 'status', label: 'Status', width: '100px' },
    { id: 'actions', label: '', width: '48px', align: 'center' },
  ], []);

  const renderCell = (colId: string, lote: DofLote) => {
    switch (colId) {
      case 'color_tag':
        return (
          <div className="flex items-center gap-2">
            <div
              className="w-3 h-3 rounded-full border border-border/40"
              style={{ backgroundColor: getColorHex(lote.color_tag) }}
            />
            <span className="capitalize">{lote.color_tag}</span>
          </div>
        );
      case 'dof_number':
        return (
          <div className="flex items-center gap-2">
            <span className="font-mono font-medium">{lote.dof_number}</span>
            {lote.dof_file_url && (
              <a
                href={lote.dof_file_url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="text-primary hover:text-primary/80 transition-colors"
              >
                <FileText className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        );
      case 'wood_species':
        return <span className="text-xs">{lote.wood_species || '-'}</span>;
      case 'supplier':
        return <span className="text-xs line-clamp-1">{lote.supplier?.name || '-'}</span>;
      case 'initial_quantity':
        return <span className="text-xs">{formatQuantity(lote.initial_quantity, lote.unit)}</span>;
      case 'current_quantity':
        return <DofLoteCurrentQuantity loteId={lote.id} unit={lote.unit} />;
      case 'entry_date':
        return <span className="text-xs">{format(new Date(lote.entry_date), 'dd/MM/yyyy', { locale: ptBR })}</span>;
      case 'status':
        return <DofLoteStatus loteId={lote.id} manualStatus={lote.status} />;
      case 'actions':
        return (
          <DofLoteActionsMenu
            lote={lote}
            onViewDetails={onViewDetails}
            onEdit={onEdit}
            onAddPieces={setLoteToAddPieces}
            onBlock={(id) => blockLote.mutate(id)}
            onUnlock={(id) => unlockLote.mutate(id)}
            onDelete={handleDeleteClick}
            onHardDelete={(l) => {
               // Reuse delete but with a flag or separate logic if needed.
               // For now, DOF delete is already hard delete in the hook usually.
               // But we can add a specific confirmation message.
               if (window.confirm("ATENÇÃO: A Exclusão Total removerá o lote e TODO o histórico. Deseja continuar?")) {
                  deleteLote.mutate(l.id);
               }
            }}
            isSuperAdmin={isRealSuperAdmin}
          />
        );
      default:
        return null;
    }
  };

  return (
    <>
      <ModuleDataTable
        data={lotes}
        columns={columns}
        renderCell={renderCell}
        isLoading={isLoading}
        onRowClick={onViewDetails}
        page={page}
        pageSize={pageSize}
        totalCount={totalCount}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
        selection={{
          selectedIds,
          onSelectionChange: setSelectedIds
        }}
        className="h-full border-0 shadow-none rounded-none"
      />

      {/* Dialog de confirmação de exclusão */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="border-border/40 shadow-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="text-xs leading-relaxed text-muted-foreground">
                Tem certeza que deseja excluir o lote DOF <strong>{loteToDelete?.dof_number}</strong>?
                <br />
                <br />
                Esta ação irá excluir <strong>permanentemente</strong>:
                <ul className="list-disc list-inside mt-2 space-y-1 opacity-80">
                  <li>O lote DOF e todas as suas informações</li>
                  <li>Todas as cargas vinculadas (em cascata)</li>
                  <li>Todas as saídas relacionadas (em cascata)</li>
                </ul>
                <br />
                <strong className="text-destructive">Esta ação não pode ser desfeita.</strong>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteLote.isPending} className="h-8 text-xs">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={deleteLote.isPending}
              className="h-8 text-xs bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-sm"
            >
              {deleteLote.isPending ? 'Excluindo...' : 'Excluir Permanentemente'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {loteToAddPieces && (
        <AddStockPiecesDialog
          lote={loteToAddPieces}
          open={!!loteToAddPieces}
          onOpenChange={(open) => {
            if (!open) {
              setLoteToAddPieces(null);
              queryClient.invalidateQueries({ queryKey: ['dof-lotes'] });
              queryClient.invalidateQueries({ queryKey: ['dof-products'] });
            }
          }}
        />
      )}
    </>
  );
}

