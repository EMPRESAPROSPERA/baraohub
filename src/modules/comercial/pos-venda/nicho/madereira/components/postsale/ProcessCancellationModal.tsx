
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { useUpdateCancellationRequest } from '../../hooks/useUpdateCancellationRequest';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import LoadingButton from '@/modules/comercial/pos-venda/nicho/madereira/components/shared/LoadingButton';
import type { CancellationRequest } from '@/modules/comercial/pos-venda/nicho/madereira/hooks/usePostSale';

interface ProcessCancellationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  request: CancellationRequest | null;
}

export const ProcessCancellationModal = ({ open, onOpenChange, request }: ProcessCancellationModalProps) => {
  const [status, setStatus] = useState<string>('');
  const [notes, setNotes] = useState('');
  const { user } = useAuth();
  const updateRequest = useUpdateCancellationRequest();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!request || !status) return;

    const updateData: unknown = {
      id: request.id,
      status: status as unknown,
      processing_notes: notes,
    };

    if (status === 'approved') {
      updateData.approved_by = user?.id;
      updateData.approved_date = new Date().toISOString().split('T')[0];
    }

    updateRequest.mutate(updateData, {
      onSuccess: () => {
        setStatus('');
        setNotes('');
        onOpenChange(false);
      }
    });
  };

  if (!request) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Processar Solicitação</DialogTitle>
        </DialogHeader>
        
        <div className="mb-4">
          <p><strong>Cliente:</strong> {request.client_name}</p>
          <p><strong>Contrato:</strong> {request.contract_number || 'Não informado'}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="status">Novo Status</Label>
            <Select value={status} onValueChange={setStatus} required>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="reviewing">Em Análise</SelectItem>
                <SelectItem value="approved">Aprovado</SelectItem>
                <SelectItem value="rejected">Rejeitado</SelectItem>
                <SelectItem value="completed">Concluído</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div>
            <Label htmlFor="notes">Observações do Processamento</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              placeholder="Adicione observações sobre o processamento desta solicitação..."
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <LoadingButton 
              type="submit" 
              loading={updateRequest.isPending}
              disabled={!status}
            >
              Processar
            </LoadingButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
