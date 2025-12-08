import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { useForm } from 'react-hook-form';
import { useCreateMilestone } from '@/modules/gestao/gestao/gestao/nicho/madereira/planejamento/hooks/usePlanning';

interface CreateMilestoneModalProps {
  isOpen: boolean;
  onClose: () => void;
  goalId: string;
}

interface MilestoneFormData {
  title: string;
  description?: string;
  target_date: string;
  completion_percentage: number;
  status: 'pending' | 'in_progress' | 'completed' | 'overdue';
}

export const CreateMilestoneModal = ({ isOpen, onClose, goalId }: CreateMilestoneModalProps) => {
  const { register, handleSubmit, formState: { errors }, reset, setValue } = useForm<MilestoneFormData>({
    defaultValues: {
      completion_percentage: 0,
      status: 'pending'
    }
  });
  const createMilestone = useCreateMilestone();

  const onSubmit = async (data: MilestoneFormData) => {
    if (!goalId) return;

    try {
      await createMilestone.mutateAsync({
        ...data,
        goal_id: goalId
      });
      reset();
      onClose();
    } catch (error) {
      console.error('Erro ao criar marco:', error);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Novo Marco</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="title">Título *</Label>
            <Input
              id="title"
              {...register('title', { required: 'Título é obrigatório' })}
              placeholder="Ex: Implementar sistema CRM"
            />
            {errors.title && <p className="text-sm text-red-500">{errors.title.message}</p>}
          </div>

          <div>
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              {...register('description')}
              placeholder="Descreva os detalhes do marco..."
            />
          </div>

          <div>
            <Label htmlFor="target_date">Data Meta *</Label>
            <Input
              id="target_date"
              type="date"
              {...register('target_date', { required: 'Data meta é obrigatória' })}
            />
            {errors.target_date && <p className="text-sm text-red-500">{errors.target_date.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="completion_percentage">Progresso (%)</Label>
              <Input
                id="completion_percentage"
                type="number"
                min="0"
                max="100"
                {...register('completion_percentage', { 
                  valueAsNumber: true,
                  min: { value: 0, message: 'Mínimo 0%' },
                  max: { value: 100, message: 'Máximo 100%' }
                })}
              />
              {errors.completion_percentage && <p className="text-sm text-red-500">{errors.completion_percentage.message}</p>}
            </div>

            <div>
              <Label htmlFor="status">Status</Label>
              <Select onValueChange={(value) => setValue('status', value as any)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pendente</SelectItem>
                  <SelectItem value="in_progress">Em Progresso</SelectItem>
                  <SelectItem value="completed">Concluído</SelectItem>
                  <SelectItem value="overdue">Atrasado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={createMilestone.isPending}>
              {createMilestone.isPending ? 'Criando...' : 'Criar Marco'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};