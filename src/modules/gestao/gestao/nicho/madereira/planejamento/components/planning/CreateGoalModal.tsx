import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { useForm } from 'react-hook-form';
import { useCreateStrategicGoal } from '@/modules/gestao/gestao/nicho/madereira/planejamento/hooks/usePlanning';

interface CreateGoalModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface GoalFormData {
  title: string;
  description?: string;
  category: 'financial' | 'commercial' | 'operational' | 'strategic';
  target_value?: number;
  unit: string;
  start_date: string;
  target_date: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
}

export const CreateGoalModal = ({ isOpen, onClose }: CreateGoalModalProps) => {
  const { register, handleSubmit, formState: { errors }, reset, setValue, watch } = useForm<GoalFormData>();
  const createGoal = useCreateStrategicGoal();

  const onSubmit = async (data: GoalFormData) => {
    try {
      await createGoal.mutateAsync({
        ...data,
        current_value: 0,
        status: 'active'
      });
      reset();
      onClose();
    } catch (error) {
      console.error('Erro ao criar meta:', error);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Nova Meta Estratégica</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="title">Título *</Label>
            <Input
              id="title"
              {...register('title', { required: 'Título é obrigatório' })}
              placeholder="Ex: Aumentar receita mensal"
            />
            {errors.title && <p className="text-sm text-red-500">{errors.title.message}</p>}
          </div>

          <div>
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              {...register('description')}
              placeholder="Descreva os detalhes da meta..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="category">Categoria *</Label>
              <Select onValueChange={(value) => setValue('category', value as unknown)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a categoria" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="financial">Financeiro</SelectItem>
                  <SelectItem value="commercial">Comercial</SelectItem>
                  <SelectItem value="operational">Operacional</SelectItem>
                  <SelectItem value="strategic">Estratégico</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="priority">Prioridade *</Label>
              <Select onValueChange={(value) => setValue('priority', value as unknown)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a prioridade" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Baixa</SelectItem>
                  <SelectItem value="medium">Média</SelectItem>
                  <SelectItem value="high">Alta</SelectItem>
                  <SelectItem value="critical">Crítica</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="target_value">Valor Meta</Label>
              <Input
                id="target_value"
                type="number"
                step="0.01"
                {...register('target_value', { valueAsNumber: true })}
                placeholder="0"
              />
            </div>

            <div>
              <Label htmlFor="unit">Unidade *</Label>
              <Input
                id="unit"
                {...register('unit', { required: 'Unidade é obrigatória' })}
                placeholder="Ex: R$, %, unidades, clientes"
              />
              {errors.unit && <p className="text-sm text-red-500">{errors.unit.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="start_date">Data de Início *</Label>
              <Input
                id="start_date"
                type="date"
                {...register('start_date', { required: 'Data de início é obrigatória' })}
              />
              {errors.start_date && <p className="text-sm text-red-500">{errors.start_date.message}</p>}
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
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={createGoal.isPending}>
              {createGoal.isPending ? 'Criando...' : 'Criar Meta'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};