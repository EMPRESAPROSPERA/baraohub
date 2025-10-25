
import React from 'react';
import { useForm } from 'react-hook-form';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/core/ui/library/dialog';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Label } from '@/core/ui/library/label';
import { Textarea } from '@/core/ui/library/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/core/ui/library/select';
import { useUpdateFunnel, Funnel } from '../../hooks/useFunnels';

interface EditFunnelModalProps {
  funnel: Funnel | null;
  isOpen: boolean;
  onClose: () => void;
}

interface FunnelFormData {
  name: string;
  description: string;
  type: 'corporate' | 'partnership' | 'referral';
  color: string;
}

const funnelColors = [
  { value: '#A48CF0', name: 'Lavanda' },
  { value: '#91C8F6', name: 'Azul Claro' },
  { value: '#B9FBC0', name: 'Verde Menta' },
  { value: '#FFB3B3', name: 'Rosa Coral' },
  { value: '#FFF2B3', name: 'Amarelo Suave' },
  { value: '#E0B3FF', name: 'Roxo Claro' },
];

export const EditFunnelModal = ({ funnel, isOpen, onClose }: EditFunnelModalProps) => {
  const { register, handleSubmit, setValue, watch, reset, formState: { errors } } = useForm<FunnelFormData>();
  const updateFunnel = useUpdateFunnel();

  const selectedColor = watch('color', funnel?.color || '#A48CF0');
  const selectedType = watch('type', (funnel?.type as 'corporate' | 'partnership' | 'referral') || 'corporate');

  React.useEffect(() => {
    if (funnel) {
      reset({
        name: funnel.name,
        description: funnel.description || '',
        type: (funnel.type as 'corporate' | 'partnership' | 'referral') || 'corporate',
        color: funnel.color || '#A48CF0',
      });
    }
  }, [funnel, reset]);

  const onSubmit = async (data: FunnelFormData) => {
    if (!funnel) return;

    try {
      await updateFunnel.mutateAsync({
        id: funnel.id,
        ...data,
      });
      onClose();
    } catch (error) {
      console.error('Erro ao atualizar funil:', error);
    }
  };

  if (!funnel) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar Funil</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="name">Nome do Funil</Label>
            <Input
              id="name"
              {...register('name', { required: 'Nome é obrigatório' })}
              placeholder="Ex: Funil Corporativo"
            />
            {errors.name && (
              <p className="text-sm text-red-500 mt-1">{errors.name.message}</p>
            )}
          </div>

          <div>
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              {...register('description')}
              placeholder="Descreva o propósito deste funil..."
              rows={3}
            />
          </div>

          <div>
            <Label htmlFor="type">Tipo de Funil</Label>
            <Select value={selectedType} onValueChange={(value) => setValue('type', value as 'corporate' | 'partnership' | 'referral')}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="corporate">Corporativo</SelectItem>
                <SelectItem value="partnership">Parceria</SelectItem>
                <SelectItem value="referral">Indicação</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Cor do Funil</Label>
            <div className="flex gap-3 mt-2">
              {funnelColors.map((color) => (
                <button
                  key={color.value}
                  type="button"
                  onClick={() => setValue('color', color.value)}
                  className={`w-8 h-8 rounded-full border-2 transition-all ${
                    selectedColor === color.value 
                      ? 'border-gray-900 dark:border-white scale-110' 
                      : 'border-gray-300'
                  }`}
                  style={{ backgroundColor: color.value }}
                  title={color.name}
                />
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="submit"
              disabled={updateFunnel.isPending}
              className="flex-1 mp-glass-button"
            >
              {updateFunnel.isPending ? 'Salvando...' : 'Salvar Alterações'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
            >
              Cancelar
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
