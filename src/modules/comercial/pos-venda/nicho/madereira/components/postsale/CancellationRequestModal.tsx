
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { useCreateCancellationRequest } from '@/modules/comercial/pos-venda/nicho/madereira/hooks/usePostSale';
import LoadingButton from '@/modules/comercial/pos-venda/nicho/madereira/components/shared/LoadingButton';

interface CancellationRequestModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CancellationRequestModal = ({ open, onOpenChange }: CancellationRequestModalProps) => {
  const [formData, setFormData] = useState({
    client_name: '',
    contract_number: '',
    reason: '',
    refund_amount: 0,
  });

  const createRequest = useCreateCancellationRequest();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createRequest.mutate({
      ...formData,
      request_date: new Date().toISOString().split('T')[0],
      status: 'pending',
    }, {
      onSuccess: () => {
        setFormData({
          client_name: '',
          contract_number: '',
          reason: '',
          refund_amount: 0,
        });
        onOpenChange(false);
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Nova Solicitação de Cancelamento</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="client_name">Nome do Cliente</Label>
            <Input
              id="client_name"
              value={formData.client_name}
              onChange={(e) => setFormData({ ...formData, client_name: e.target.value })}
              required
            />
          </div>
          
          <div>
            <Label htmlFor="contract_number">Número do Contrato</Label>
            <Input
              id="contract_number"
              value={formData.contract_number}
              onChange={(e) => setFormData({ ...formData, contract_number: e.target.value })}
            />
          </div>
          
          <div>
            <Label htmlFor="reason">Motivo do Cancelamento</Label>
            <Textarea
              id="reason"
              value={formData.reason}
              onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
              required
              rows={3}
            />
          </div>
          
          <div>
            <Label htmlFor="refund_amount">Valor de Reembolso (R$)</Label>
            <Input
              id="refund_amount"
              type="number"
              step="0.01"
              value={formData.refund_amount}
              onChange={(e) => setFormData({ ...formData, refund_amount: parseFloat(e.target.value) || 0 })}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <LoadingButton 
              type="submit" 
              loading={createRequest.isPending}
            >
              Criar Solicitação
            </LoadingButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
