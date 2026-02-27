
import React from 'react';
import { useForm } from 'react-hook-form';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { useCreateSalesGoal } from '@/modules/comercial/vendas/nicho/madereira/hooks/useSalesGoals';

interface CreateGoalModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface GoalFormData {
  title: string;
  target_value: number;
  goal_type: 'monthly' | 'quarterly' | 'yearly';
  target_month: number;
  target_year: number;
  deadline: string;
}

export const CreateGoalModal = ({ isOpen, onClose }: CreateGoalModalProps) => {
  const { register, handleSubmit, setValue, reset, watch, formState: { errors } } = useForm<GoalFormData>();
  const createGoal = useCreateSalesGoal();
  const goalType = watch('goal_type');

  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth() + 1;

  const onSubmit = (data: GoalFormData) => {
    createGoal.mutate({
      title: data.title,
      target_value: data.target_value,
      current_value: 0,
      goal_type: data.goal_type,
      target_month: data.goal_type === 'monthly' ? data.target_month : null,
      target_year: data.target_year,
      deadline: data.deadline,
      status: 'active',
    }, {
      onSuccess: () => {
        reset();
        onClose();
      }
    });
  };

  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="mp-glass-card">
        <DialogHeader>
          <DialogTitle>Nova Meta de Vendas</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="title">Título da Meta</Label>
            <Input
              id="title"
              {...register('title', { required: 'Título é obrigatório' })}
              placeholder="Ex: Meta de Vendas Janeiro 2025"
            />
            {errors.title && (
              <p className="text-sm text-red-500 mt-1">{errors.title.message}</p>
            )}
          </div>

          <div>
            <Label htmlFor="goal_type">Tipo de Meta</Label>
            <Select onValueChange={(value) => setValue('goal_type', value as unknown)}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="monthly">Mensal</SelectItem>
                <SelectItem value="quarterly">Trimestral</SelectItem>
                <SelectItem value="yearly">Anual</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {goalType === 'monthly' && (
            <div>
              <Label htmlFor="target_month">Mês</Label>
              <Select onValueChange={(value) => setValue('target_month', parseInt(value))}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o mês" />
                </SelectTrigger>
                <SelectContent>
                  {monthNames.map((month, index) => (
                    <SelectItem key={index + 1} value={(index + 1).toString()}>
                      {month}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div>
            <Label htmlFor="target_year">Ano</Label>
            <Input
              id="target_year"
              type="number"
              {...register('target_year', { 
                required: 'Ano é obrigatório',
                min: { value: currentYear, message: 'Ano deve ser atual ou futuro' }
              })}
              defaultValue={currentYear}
            />
            {errors.target_year && (
              <p className="text-sm text-red-500 mt-1">{errors.target_year.message}</p>
            )}
          </div>

          <div>
            <Label htmlFor="target_value">Valor da Meta (R$)</Label>
            <Input
              id="target_value"
              type="number"
              step="0.01"
              {...register('target_value', { 
                required: 'Valor é obrigatório',
                min: { value: 0.01, message: 'Valor deve ser maior que zero' }
              })}
              placeholder="0,00"
            />
            {errors.target_value && (
              <p className="text-sm text-red-500 mt-1">{errors.target_value.message}</p>
            )}
          </div>

          <div>
            <Label htmlFor="deadline">Prazo Final</Label>
            <Input
              id="deadline"
              type="date"
              {...register('deadline', { required: 'Prazo é obrigatório' })}
            />
            {errors.deadline && (
              <p className="text-sm text-red-500 mt-1">{errors.deadline.message}</p>
            )}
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
              disabled={createGoal.isPending}
              className="flex-1 mp-glass-button"
            >
              {createGoal.isPending ? 'Criando...' : 'Criar Meta'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
