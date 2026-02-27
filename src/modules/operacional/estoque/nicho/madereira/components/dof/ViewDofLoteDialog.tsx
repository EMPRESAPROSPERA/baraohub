import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/core/ui/library/dialog';
import { Badge } from '@/core/ui/library/badge';
import { Separator } from '@/core/ui/library/separator';
import { COLOR_TAGS } from '../../types/dof.types';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface ViewDofLoteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lote: unknown;
}

export function ViewDofLoteDialog({ open, onOpenChange, lote }: ViewDofLoteDialogProps) {
  const getColorTagInfo = (value: string) => {
    return COLOR_TAGS.find(tag => tag.value === value);
  };

  const colorTag = getColorTagInfo(lote.color_tag);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Detalhes do DOF</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {colorTag && (
                <div
                  className="w-6 h-6 rounded-full border-2 border-border"
                  style={{ backgroundColor: colorTag.color }}
                />
              )}
              <div>
                <h3 className="text-lg font-semibold">{lote.dof_number || 'Sem número'}</h3>
                <p className="text-sm text-muted-foreground">
                  {colorTag?.label || 'Sem etiqueta'}
                </p>
              </div>
            </div>
            <Badge variant={lote.status === 'ativo' ? 'default' : 'secondary'}>
              {lote.status}
            </Badge>
          </div>

          <Separator />

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Espécie</p>
              <p className="text-base">{lote.mod_erp_wood_species?.popular_name || '-'}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Nome Científico</p>
              <p className="text-base italic">{lote.scientific_name || '-'}</p>
            </div>
          </div>

          <Separator />

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Fornecedor</p>
              <p className="text-base">{lote.suppliers?.name || '-'}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Data de Entrada</p>
              <p className="text-base">
                {lote.entry_date
                  ? format(new Date(lote.entry_date), 'dd/MM/yyyy', { locale: ptBR })
                  : '-'}
              </p>
            </div>
          </div>

          <Separator />

          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Quantidade Inicial</p>
              <p className="text-base font-semibold">
                {lote.initial_quantity} {lote.unit}
              </p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Quantidade Atual</p>
              <p className="text-base font-semibold">
                {lote.current_quantity} {lote.unit}
              </p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Quantidade Usada</p>
              <p className="text-base font-semibold">
                {(lote.initial_quantity - lote.current_quantity).toFixed(2)} {lote.unit}
              </p>
            </div>
          </div>

          <Separator />

          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Preço Unitário</p>
              <p className="text-base">R$ {lote.unit_price?.toFixed(2) || '0.00'}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Preço Total</p>
              <p className="text-base font-semibold">R$ {lote.total_price?.toFixed(2) || '0.00'}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Valor Restante</p>
              <p className="text-base font-semibold">
                R${' '}
                {((lote.current_quantity / lote.initial_quantity) * lote.total_price).toFixed(2) ||
                  '0.00'}
              </p>
            </div>
          </div>

          {lote.notes && (
            <>
              <Separator />
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">Observações</p>
                <p className="text-base">{lote.notes}</p>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
