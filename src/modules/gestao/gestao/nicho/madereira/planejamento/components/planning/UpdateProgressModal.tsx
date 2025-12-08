import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { useForm } from 'react-hook-form';
import { useUpdateGoalProgress, StrategicGoal } from '@/modules/gestao/gestao/gestao/nicho/madereira/planejamento/hooks/usePlanning';

interface UpdateProgressModalProps {
  isOpen: boolean;
  onClose: () => void;
  goal: StrategicGoal | null;
}

interface ProgressFormData {
  newValue: number;
  notes?: string;
}

export const UpdateProgressModal = ({ isOpen, onClose, goal }: UpdateProgressModalProps) => {
  const { register, handleSubmit, formState: { errors }, reset } = useForm<ProgressFormData>({
    defaultValues: {
      newValue: goal?.current_value || 0
    }
  });
  const updateProgress = useUpdateGoalProgress();

  const onSubmit = async (data: ProgressFormData) => {
    if (!goal) return;

    try {
      await updateProgress.mutateAsync({
        goalId: goal.id,
        newValue: data.newValue,
        notes: data.notes
      });
      reset();
      onClose();
    } catch (error) {
      console.error('Erro ao atualizar progresso:', error);
    }
  };

  const calculateProgress = () => {
    if (!goal?.target_value || goal.target_value === 0) return 0;
    return Math.min((goal.current_value / goal.target_value) * 100, 100);
  };

  if (!goal) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Atualizar Progresso</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="p-4 bg-muted rounded-lg">
            <h3 className="font-semibold">{goal.title}</h3>
            <div className="text-sm text-muted-foreground mt-1">
              Atual: {goal.current_value} {goal.unit}
              {goal.target_value && (
                <span> / Meta: {goal.target_value} {goal.unit}</span>
              )}
            </div>
            <div className="text-sm text-muted-foreground">
              Progresso: {calculateProgress().toFixed(1)}%
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <Label htmlFor="newValue">Novo Valor *</Label>
              <Input
                id="newValue"
                type="number"
                step="0.01"
                {...register('newValue', { 
                  required: 'Novo valor é obrigatório',
                  valueAsNumber: true,
                  min: { value: 0, message: 'Valor deve ser maior ou igual a 0' }
                })}
              />
              {errors.newValue && <p className="text-sm text-red-500">{errors.newValue.message}</p>}
            </div>

            <div>
              <Label htmlFor="notes">Observações</Label>
              <Textarea
                id="notes"
                {...register('notes')}
                placeholder="Adicione observações sobre esta atualização..."
              />
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancelar
              </Button>
              <Button type="submit" disabled={updateProgress.isPending}>
                {updateProgress.isPending ? 'Atualizando...' : 'Atualizar'}
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
};