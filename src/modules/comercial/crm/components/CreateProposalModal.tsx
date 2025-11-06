
import React from 'react';
import { useForm } from 'react-hook-form';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { useCreateProposal } from '../hooks/useProposals';

interface CreateProposalModalProps {
  isOpen: boolean;
  onClose: () => void;
  dealId?: string;
}

interface ProposalFormData {
  title: string;
  description: string;
  value: number;
  webhook_url: string;
}

export const CreateProposalModal = ({ isOpen, onClose, dealId }: CreateProposalModalProps) => {
  const { register, handleSubmit, setValue, reset, formState: { errors } } = useForm<ProposalFormData>();
  const createProposal = useCreateProposal();

  const onSubmit = async (data: ProposalFormData) => {
    createProposal.mutate({
      title: data.title,
      description: data.description,
      value: data.value,
      webhook_url: data.webhook_url,
      deal_id: dealId || null,
      status: 'draft',
      sent_date: null,
    }, {
      onSuccess: () => {
        reset();
        onClose();
      }
    });
  };

  const handleSendProposal = async (data: ProposalFormData) => {
    createProposal.mutate({
      title: data.title,
      description: data.description,
      value: data.value,
      webhook_url: data.webhook_url,
      deal_id: dealId || null,
      status: 'sent',
      sent_date: new Date().toISOString().split('T')[0],
    }, {
      onSuccess: () => {
        // Trigger webhook if URL is provided
        if (data.webhook_url) {
          fetch(data.webhook_url, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              title: data.title,
              description: data.description,
              value: data.value,
              deal_id: dealId,
              sent_at: new Date().toISOString(),
            }),
          }).catch(console.error);
        }
        reset();
        onClose();
      }
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="mp-glass-card max-w-2xl">
        <DialogHeader>
          <DialogTitle>Nova Proposta</DialogTitle>
        </DialogHeader>
        
        <form className="space-y-4">
          <div>
            <Label htmlFor="title">Título da Proposta</Label>
            <Input
              id="title"
              {...register('title', { required: 'Título é obrigatório' })}
              placeholder="Ex: Proposta Comercial - Consórcio Imobiliário"
            />
            {errors.title && (
              <p className="text-sm text-red-500 mt-1">{errors.title.message}</p>
            )}
          </div>

          <div>
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              {...register('description')}
              placeholder="Descreva os detalhes da proposta..."
              rows={4}
            />
          </div>

          <div>
            <Label htmlFor="value">Valor da Proposta (R$)</Label>
            <Input
              id="value"
              type="number"
              step="0.01"
              {...register('value', { 
                required: 'Valor é obrigatório',
                min: { value: 0, message: 'Valor deve ser positivo' }
              })}
              placeholder="0,00"
            />
            {errors.value && (
              <p className="text-sm text-red-500 mt-1">{errors.value.message}</p>
            )}
          </div>

          <div>
            <Label htmlFor="webhook_url">URL do Webhook (opcional)</Label>
            <Input
              id="webhook_url"
              type="url"
              {...register('webhook_url')}
              placeholder="https://sua-api.com/webhook/proposta"
            />
            <p className="text-sm text-muted-foreground dark:text-muted-foreground/70 mt-1">
              URL para notificação automática quando a proposta for enviada
            </p>
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleSubmit(onSubmit)}
              disabled={createProposal.isPending}
              className="flex-1"
            >
              {createProposal.isPending ? 'Salvando...' : 'Salvar Rascunho'}
            </Button>
            <Button
              type="button"
              onClick={handleSubmit(handleSendProposal)}
              disabled={createProposal.isPending}
              className="flex-1 mp-glass-button"
            >
              {createProposal.isPending ? 'Enviando...' : 'Enviar Proposta'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
