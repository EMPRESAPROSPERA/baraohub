import { useState } from 'react';
import { Button } from '@/core/ui/library/button';
import { Card } from '@/core/ui/library/card';
import { Badge } from '@/core/ui/library/badge';
import { Eye, Loader2, Pencil, Trash2 } from 'lucide-react';
import { useDofLotes } from '../../hooks/useDofLotes';
import { useDeleteDofLote } from '../../hooks/useDeleteDofLote';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { EditDofLoteDialog } from './EditDofLoteDialog';
import { ViewDofLoteDialog } from './ViewDofLoteDialog';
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
import { COLOR_TAGS } from '../../types/dof.types';

export function DofLotesList() {
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId || '';
  const { data: lotes, isLoading } = useDofLotes();
  const deleteMutation = useDeleteDofLote(companyId);
  
  const [editingLote, setEditingLote] = useState<unknown>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [viewingLote, setViewingLote] = useState<unknown>(null);
  const [deletingLote, setDeletingLote] = useState<string | null>(null);

  const getColorTagInfo = (value: string) => {
    return COLOR_TAGS.find(tag => tag.value === value);
  };

  const handleDelete = async () => {
    if (!deletingLote) return;
    await deleteMutation.mutateAsync(deletingLote);
    setDeletingLote(null);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!lotes || lotes.length === 0) {
    return (
      <div className="text-center p-8 text-muted-foreground">
        Nenhum DOF cadastrado ainda.
      </div>
    );
  }

  return (
    <>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {lotes.map((lote) => {
          const colorTag = getColorTagInfo(lote.color_tag);
          
          return (
            <Card key={lote.id} className="p-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      {colorTag && (
                        <div
                          className="w-4 h-4 rounded-full border-2 border-border"
                          style={{ backgroundColor: colorTag.color }}
                        />
                      )}
                      <h3 className="font-semibold">
                        {lote.dof_number || 'Sem número'}
                      </h3>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {lote.mod_erp_wood_species?.popular_name || 'Sem espécie'}
                    </p>
                  </div>
                  <Badge variant={lote.status === 'ativo' ? 'default' : 'secondary'}>
                    {lote.status}
                  </Badge>
                </div>

                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Quantidade:</span>
                    <span className="font-medium">
                      {lote.current_quantity} {lote.unit}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Fornecedor:</span>
                    <span className="font-medium">
                      {lote.suppliers?.name || '-'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total:</span>
                    <span className="font-medium">
                      R$ {lote.total_price?.toFixed(2) || '0.00'}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => setViewingLote(lote)}
                  >
                    <Eye className="h-4 w-4 mr-1" />
                    Ver
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => { setEditingLote(lote); setEditOpen(true); }}
                  >
                    <Pencil className="h-4 w-4 mr-1" />
                    Editar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDeletingLote(lote.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {editingLote && (
        <EditDofLoteDialog
          open={editOpen}
          onOpenChange={(open) => {
            setEditOpen(open);
            if (!open) {
              // Limpa dados após animação de saída do Radix
              setTimeout(() => setEditingLote(null), 200);
            }
          }}
          lote={editingLote}
        />
      )}

      {viewingLote && (
        <ViewDofLoteDialog
          open={!!viewingLote}
          onOpenChange={(open) => !open && setViewingLote(null)}
          lote={viewingLote}
        />
      )}

      <AlertDialog open={!!deletingLote} onOpenChange={(open) => !open && setDeletingLote(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir este DOF? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
