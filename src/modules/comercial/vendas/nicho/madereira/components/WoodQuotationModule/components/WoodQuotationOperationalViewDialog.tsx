import React from 'react';
import { Badge } from '@/core/ui/library/badge';
import { Button } from '@/core/ui/library/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/core/ui/library/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/core/ui/library/table';
import { ScrollArea } from '@/core/ui/library/scroll-area';
import { Download, FileText, PackageCheck } from 'lucide-react';
import type { QuoteWithDetails } from '../types/quotation.types';

type QuoteItem = {
  id?: string;
  product_id?: string | null;
  product_name?: string | null;
  product_code?: string | null;
  quantity?: number | null;
  unit?: string | null;
  unit_price?: number | null;
  total_price?: number | null;
  description?: unknown;
  dof_lote_id?: string | null;
  dof_number?: string | null;
  dof_color_tag?: string | null;
  calc_snapshot?: unknown;
};

interface WoodQuotationOperationalViewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quotation: QuoteWithDetails | null;
  isLoading?: boolean;
  isConverting?: boolean;
  onGeneratePdf: (quotation: QuoteWithDetails) => void | Promise<void>;
  onConvertToOrder: (quotation: QuoteWithDetails) => void | Promise<void>;
}

const formatMoney = (value?: number | null) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value || 0));

const parseJsonObject = (value: unknown): Record<string, unknown> => {
  if (!value) return {};
  if (typeof value === 'object' && !Array.isArray(value)) return value as Record<string, unknown>;
  if (typeof value !== 'string') return {};
  const trimmed = value.trim();
  if (!trimmed.startsWith('{')) return {};
  try {
    return JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    return {};
  }
};

const pickText = (source: Record<string, unknown>, keys: string[]) => {
  for (const key of keys) {
    const value = source[key];
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      return String(value);
    }
  }
  return '';
};

const itemSnapshot = (item: QuoteItem) => ({
  ...parseJsonObject(item.calc_snapshot),
  ...parseJsonObject(item.description),
});

const getQuoteNumber = (quotation: QuoteWithDetails) =>
  quotation.quote_number || quotation.number || quotation.document_number || quotation.id;

const getItems = (quotation: QuoteWithDetails | null): QuoteItem[] => {
  if (!quotation) return [];
  const items = quotation.quote_items || quotation.mod_comercial_orcamentos_itens || [];
  return Array.isArray(items) ? (items as QuoteItem[]) : [];
};

const getStatusLabel = (status?: string) => {
  const map: Record<string, string> = {
    draft: 'Rascunho',
    sent: 'Enviado',
    approved: 'Aprovado',
    won: 'Ganho',
    rejected: 'Rejeitado',
    lost: 'Perdido',
    deleted: 'Arquivado',
  };
  return map[status || ''] || status || '-';
};

export function WoodQuotationOperationalViewDialog({
  open,
  onOpenChange,
  quotation,
  isLoading = false,
  isConverting = false,
  onGeneratePdf,
  onConvertToOrder,
}: WoodQuotationOperationalViewDialogProps) {
  const items = getItems(quotation);
  const canOperate = !!quotation && !isLoading;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl h-[88vh] flex flex-col overflow-hidden">
        <DialogHeader className="shrink-0">
          <DialogTitle className="flex items-center gap-2 text-lg">
            <FileText className="h-5 w-5 text-primary" />
            Visualização operacional do orçamento
          </DialogTitle>
        </DialogHeader>

        {isLoading || !quotation ? (
          <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
            Carregando orçamento...
          </div>
        ) : (
          <ScrollArea className="flex-1 pr-3">
            <div className="space-y-5">
              <section className="grid gap-3 md:grid-cols-4">
                <div>
                  <p className="text-xs font-medium uppercase text-muted-foreground">Número</p>
                  <p className="font-mono text-sm font-semibold">{getQuoteNumber(quotation)}</p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase text-muted-foreground">Status</p>
                  <Badge variant="outline">{getStatusLabel(quotation.status)}</Badge>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase text-muted-foreground">Cliente</p>
                  <p className="text-sm font-semibold">{quotation.customer_name || 'Cliente'}</p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase text-muted-foreground">Total</p>
                  <p className="text-sm font-bold text-primary">
                    {formatMoney(Number((quotation as unknown as Record<string, unknown>).amount_total ?? quotation.total ?? quotation.total_price ?? 0))}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase text-muted-foreground">Telefone</p>
                  <p className="text-sm">{quotation.customer_phone || '-'}</p>
                </div>
                <div className="md:col-span-3">
                  <p className="text-xs font-medium uppercase text-muted-foreground">Endereço</p>
                  <p className="text-sm">
                    {quotation.customer_address ||
                      [quotation.customer_bairro, quotation.customer_cidade, quotation.customer_cep].filter(Boolean).join(' - ') ||
                      '-'}
                  </p>
                </div>
              </section>

              <section>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Itens ({items.length})</h3>
                  <Badge variant="secondary">Barão das Madeiras</Badge>
                </div>
                <div className="overflow-hidden rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Produto</TableHead>
                        <TableHead>SKU</TableHead>
                        <TableHead>Material</TableHead>
                        <TableHead>Medida</TableHead>
                        <TableHead>Comp.</TableHead>
                        <TableHead>DOF/Lote/Cor</TableHead>
                        <TableHead className="text-right">Qtde</TableHead>
                        <TableHead>Un.</TableHead>
                        <TableHead className="text-right">Unit.</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {items.map((item, index) => {
                        const snapshot = itemSnapshot(item);
                        const isWood = snapshot.is_wood === true;
                        const dofRequired = snapshot.dof_required === true;
                        const material = pickText(snapshot, ['material', 'essence', 'species', 'wood_species', 'tipo_madeira']);
                        const bitola = pickText(snapshot, ['bitola', 'caliber', 'measurement', 'medida']);
                        const length = pickText(snapshot, ['comprimento', 'length', 'length_m']);
                        const dofNumber = item.dof_number || pickText(snapshot, ['dof_number']);
                        const dofColor = item.dof_color_tag || pickText(snapshot, ['dof_color_tag', 'dof_color']);
                        const dofLote = item.dof_lote_id || pickText(snapshot, ['dof_lote_id']);
                        return (
                          <TableRow key={item.id || index}>
                            <TableCell className="font-medium">
                              <div className="flex flex-col gap-1">
                                <span>{item.product_name || '-'}</span>
                                <span className="text-[11px] text-muted-foreground">
                                  {isWood ? 'Madeira' : 'Material'} / DOF {dofRequired ? 'obrigatório' : 'não exigido'}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="font-mono text-xs">{item.product_code || '-'}</TableCell>
                            <TableCell>{material || '-'}</TableCell>
                            <TableCell>{bitola || '-'}</TableCell>
                            <TableCell>{length || '-'}</TableCell>
                            <TableCell className="text-xs">
                              {dofNumber || dofLote || dofColor
                                ? [dofNumber, dofLote, dofColor].filter(Boolean).join(' / ')
                                : '-'}
                            </TableCell>
                            <TableCell className="text-right">{Number(item.quantity || 0)}</TableCell>
                            <TableCell>{item.unit || '-'}</TableCell>
                            <TableCell className="text-right">{formatMoney(item.unit_price)}</TableCell>
                            <TableCell className="text-right font-semibold">{formatMoney(item.total_price)}</TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </section>
            </div>
          </ScrollArea>
        )}

        <DialogFooter className="shrink-0 gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
          <Button
            type="button"
            variant="outline"
            className="gap-2"
            disabled={!canOperate}
            onClick={() => quotation && onGeneratePdf(quotation)}
          >
            <Download className="h-4 w-4" />
            Abrir PDF
          </Button>
          <Button
            type="button"
            className="gap-2"
            disabled={!canOperate || isConverting}
            onClick={() => {
              console.log('[WoodQuotationOperationalViewDialog] converter click', quotation?.id);
              if (quotation) onConvertToOrder(quotation);
            }}
          >
            <PackageCheck className="h-4 w-4" />
            {isConverting ? 'Convertendo...' : 'Converter em pedido'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
