
import React from 'react';
import { useForm } from 'react-hook-form';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCreateScheduledContact } from '@/modules/comercial/crm/hooks/useScheduledContacts';

interface ScheduleContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  negocioId: string;
}

interface ContactFormData {
  title: string;
  description: string;
  scheduled_date: string;
  contact_type: 'call' | 'meeting' | 'email' | 'whatsapp';
}

export const ScheduleContactModal = ({ isOpen, onClose, negocioId }: ScheduleContactModalProps) => {
  const { register, handleSubmit, setValue, reset, formState: { errors } } = useForm<ContactFormData>();
  const createContact = useCreateScheduledContact();

  const onSubmit = (data: ContactFormData) => {
    createContact.mutate({
      ...data,
      deal_id: negocioId,
      status: 'scheduled',
      assigned_to: null,
    }, {
      onSuccess: () => {
        reset();
        onClose();
      }
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="mp-glass-card">
        <DialogHeader>
          <DialogTitle>Agendar Contato</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="title">Título do Agendamento</Label>
            <Input
              id="title"
              {...register('title', { required: 'Título é obrigatório' })}
              placeholder="Ex: Ligação de acompanhamento"
            />
            {errors.title && (
              <p className="text-sm text-red-500 mt-1">{errors.title.message}</p>
            )}
          </div>

          <div>
            <Label htmlFor="contact_type">Tipo de Contato</Label>
            <Select onValueChange={(value) => setValue('contact_type', value as any)}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="call">Ligação</SelectItem>
                <SelectItem value="meeting">Reunião</SelectItem>
                <SelectItem value="email">E-mail</SelectItem>
                <SelectItem value="whatsapp">WhatsApp</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="scheduled_date">Data e Hora</Label>
            <Input
              id="scheduled_date"
              type="datetime-local"
              {...register('scheduled_date', { required: 'Data é obrigatória' })}
            />
            {errors.scheduled_date && (
              <p className="text-sm text-red-500 mt-1">{errors.scheduled_date.message}</p>
            )}
          </div>

          <div>
            <Label htmlFor="description">Observações</Label>
            <Textarea
              id="description"
              {...register('description')}
              placeholder="Adicione observações sobre o contato..."
              rows={3}
            />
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
              type="submit"
              disabled={createContact.isPending}
              className="flex-1 mp-glass-button"
            >
              {createContact.isPending ? 'Agendando...' : 'Agendar'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
