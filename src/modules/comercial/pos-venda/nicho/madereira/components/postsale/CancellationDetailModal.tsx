
import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Calendar, DollarSign, FileText, User } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';
import type { CancellationRequest } from '@/modules/comercial/pos-venda/nicho/madereira/hooks/usePostSale';

interface CancellationDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  request: CancellationRequest | null;
}

const statusLabels = {
  pending: 'Pendente',
  reviewing: 'Em Análise',
  approved: 'Aprovado',
  rejected: 'Rejeitado',
  completed: 'Concluído',
};

const statusColors = {
  pending: 'bg-yellow-500',
  reviewing: 'bg-blue-500',
  approved: 'bg-green-500',
  rejected: 'bg-red-500',
  completed: 'bg-gray-500',
};

export const CancellationDetailModal = ({ open, onOpenChange, request }: CancellationDetailModalProps) => {
  if (!request) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Detalhes da Solicitação de Cancelamento</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <User className="h-5 w-5 text-muted-foreground dark:text-muted-foreground/70" />
              <span className="font-medium">{request.client_name}</span>
            </div>
            <Badge className={`${statusColors[request.status]} text-white`}>
              {statusLabels[request.status]}
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground dark:text-muted-foreground/80">Contrato</label>
              <p className="text-sm">{request.contract_number || 'Não informado'}</p>
            </div>
            
            <div>
              <label className="text-sm font-medium text-muted-foreground dark:text-muted-foreground/80">Data da Solicitação</label>
              <div className="flex items-center gap-1">
                <Calendar className="h-4 w-4 text-muted-foreground dark:text-muted-foreground/70" />
                <p className="text-sm">{new Date(request.request_date).toLocaleDateString('pt-BR')}</p>
              </div>
            </div>
            
            <div>
              <label className="text-sm font-medium text-muted-foreground dark:text-muted-foreground/80">Valor de Reembolso</label>
              <div className="flex items-center gap-1">
                <DollarSign className="h-4 w-4 text-muted-foreground dark:text-muted-foreground/70" />
                <p className="text-sm">{formatCurrency(request.refund_amount)}</p>
              </div>
            </div>
            
            {request.approved_date && (
              <div>
                <label className="text-sm font-medium text-muted-foreground dark:text-muted-foreground/80">Data de Aprovação</label>
                <p className="text-sm">{new Date(request.approved_date).toLocaleDateString('pt-BR')}</p>
              </div>
            )}
          </div>

          <div>
            <label className="text-sm font-medium text-muted-foreground dark:text-muted-foreground/80 flex items-center gap-1">
              <FileText className="h-4 w-4" />
              Motivo do Cancelamento
            </label>
            <p className="text-sm mt-1 p-3 bg-muted/30 dark:bg-muted/20 rounded-lg">{request.reason}</p>
          </div>

          {request.processing_notes && (
            <div>
              <label className="text-sm font-medium text-muted-foreground dark:text-muted-foreground/80">Observações do Processamento</label>
              <p className="text-sm mt-1 p-3 bg-blue-50 rounded-lg">{request.processing_notes}</p>
            </div>
          )}

          <div className="flex justify-end">
            <Button onClick={() => onOpenChange(false)}>
              Fechar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
