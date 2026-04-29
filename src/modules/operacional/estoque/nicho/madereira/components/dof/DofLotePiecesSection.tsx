import { useMemo, useState } from 'react';
import { Card } from '@/core/ui/library/card';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Badge } from '@/core/ui/library/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/core/ui/library/table';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle,
} from '@/core/ui/library/alert-dialog';
import { Pencil, Trash2, Check, X, Plus, Ruler } from 'lucide-react';
import { formatNumber } from '@/core/utils/formatters';
import {
  useDofPieces, useUpdateDofPiece, useDeleteDofPiece, type DofPiece,
} from '../../hooks/useDofPieces';
import { AddStockPiecesDialog } from './AddStockPiecesDialog';
import type { DofLote } from '../../types/dof.types';

interface Props {
  lote: DofLote;
}

interface EditDraft {
  length: string;
  width_cm: string;
  thickness_cm: string;
  quantity: string;
}

const computeVolume = (length: number, widthCm: number, thicknessCm: number, qty: number) =>
  (length || 0) * ((widthCm || 0) / 100) * ((thicknessCm || 0) / 100) * (qty || 0);

export function DofLotePiecesSection({ lote }: Props) {
  const { data: pieces = [], isLoading } = useDofPieces(lote.id);
  const updatePiece = useUpdateDofPiece();
  const deletePiece = useDeleteDofPiece();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<EditDraft>({ length: '', width_cm: '', thickness_cm: '', quantity: '' });
  const [confirmDelete, setConfirmDelete] = useState<DofPiece | null>(null);
  const [openAdd, setOpenAdd] = useState(false);

  const totals = useMemo(() => {
    const qty = pieces.reduce((s, p) => s + (p.quantity || 0), 0);
    const vol = pieces.reduce((s, p) => s + (Number(p.volume_m3) || 0), 0);
    return { qty, vol };
  }, [pieces]);

  const startEdit = (p: DofPiece) => {
    setEditingId(p.id);
    setDraft({
      length: String(p.length ?? ''),
      width_cm: String(p.width_cm ?? ''),
      thickness_cm: String(p.thickness_cm ?? ''),
      quantity: String(p.quantity ?? ''),
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
  };

  const saveEdit = async (p: DofPiece) => {
    const length = parseFloat(draft.length);
    const widthCm = draft.width_cm === '' ? null : parseFloat(draft.width_cm);
    const thicknessCm = draft.thickness_cm === '' ? null : parseFloat(draft.thickness_cm);
    const quantity = parseInt(draft.quantity, 10);
    if (!length || length <= 0 || !quantity || quantity <= 0) return;

    await updatePiece.mutateAsync({
      id: p.id,
      hub_company_id: p.hub_company_id,
      dof_lote_id: p.dof_lote_id,
      product_id: p.product_id,
      length,
      width_cm: widthCm,
      thickness_cm: thicknessCm,
      quantity,
      notes: p.notes,
    });
    setEditingId(null);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold flex items-center gap-2">
          <Ruler className="h-5 w-5" />
          Peças lançadas neste lote
          <Badge variant="outline" className="ml-2">
            {totals.qty} pç • {formatNumber(totals.vol, 3)} m³
          </Badge>
        </h3>
        <Button size="sm" onClick={() => setOpenAdd(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Lançar peças
        </Button>
      </div>

      <Card className="p-0 overflow-hidden">
        {isLoading ? (
          <div className="p-6 text-center text-sm text-muted-foreground">Carregando peças…</div>
        ) : pieces.length === 0 ? (
          <div className="p-6 text-center text-sm text-muted-foreground">
            Nenhuma peça lançada ainda. Clique em "Lançar peças" para registrar.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Comprimento (m)</TableHead>
                <TableHead>Largura (cm)</TableHead>
                <TableHead>Espessura (cm)</TableHead>
                <TableHead>Qtd</TableHead>
                <TableHead>Volume (m³)</TableHead>
                <TableHead className="w-[120px] text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pieces.map((p) => {
                const isEditing = editingId === p.id;
                const previewVol = isEditing
                  ? computeVolume(
                      parseFloat(draft.length) || 0,
                      parseFloat(draft.width_cm) || 0,
                      parseFloat(draft.thickness_cm) || 0,
                      parseInt(draft.quantity, 10) || 0,
                    )
                  : Number(p.volume_m3) || 0;

                return (
                  <TableRow key={p.id}>
                    <TableCell>
                      {isEditing ? (
                        <Input
                          type="number" step="0.01" min="0"
                          value={draft.length}
                          onChange={(e) => setDraft((d) => ({ ...d, length: e.target.value }))}
                          className="h-8 w-24"
                        />
                      ) : (
                        <span className="font-medium">{formatNumber(p.length, 2)}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {isEditing ? (
                        <Input
                          type="number" step="0.1" min="0"
                          value={draft.width_cm}
                          onChange={(e) => setDraft((d) => ({ ...d, width_cm: e.target.value }))}
                          className="h-8 w-24"
                        />
                      ) : (
                        p.width_cm != null ? formatNumber(p.width_cm, 1) : '-'
                      )}
                    </TableCell>
                    <TableCell>
                      {isEditing ? (
                        <Input
                          type="number" step="0.1" min="0"
                          value={draft.thickness_cm}
                          onChange={(e) => setDraft((d) => ({ ...d, thickness_cm: e.target.value }))}
                          className="h-8 w-24"
                        />
                      ) : (
                        p.thickness_cm != null ? formatNumber(p.thickness_cm, 1) : '-'
                      )}
                    </TableCell>
                    <TableCell>
                      {isEditing ? (
                        <Input
                          type="number" min="1" step="1"
                          value={draft.quantity}
                          onChange={(e) => setDraft((d) => ({ ...d, quantity: e.target.value }))}
                          className="h-8 w-20"
                        />
                      ) : (
                        p.quantity
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {formatNumber(previewVol, 4)}
                    </TableCell>
                    <TableCell className="text-right">
                      {isEditing ? (
                        <div className="flex justify-end gap-1">
                          <Button
                            size="icon" variant="ghost"
                            onClick={() => saveEdit(p)}
                            disabled={updatePiece.isPending}
                            title="Salvar"
                          >
                            <Check className="h-4 w-4 text-green-600" />
                          </Button>
                          <Button size="icon" variant="ghost" onClick={cancelEdit} title="Cancelar">
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <div className="flex justify-end gap-1">
                          <Button size="icon" variant="ghost" onClick={() => startEdit(p)} title="Editar">
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon" variant="ghost"
                            onClick={() => setConfirmDelete(p)}
                            title="Excluir"
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>

      <AddStockPiecesDialog lote={lote} open={openAdd} onOpenChange={setOpenAdd} />

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir peça?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação remove o lançamento e devolve o volume correspondente ao saldo do lote DOF.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!confirmDelete) return;
                await deletePiece.mutateAsync({
                  id: confirmDelete.id,
                  dof_lote_id: confirmDelete.dof_lote_id,
                });
                setConfirmDelete(null);
              }}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
