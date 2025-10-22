
import React from 'react';
import { useForm } from 'react-hook-form';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useUpdateNegocio } from '@/modules/comercial/crm/hooks/useNegocios';

interface ChangeResponsibleModalProps {
  isOpen: boolean;
  onClose: () => void;
  negocioId: string;
  currentResponsible?: string;
}

interface ResponsibleFormData {
  assigned_to: string;
}

export const ChangeResponsibleModal = ({ isOpen, onClose, negocioId, currentResponsible }: ChangeResponsibleModalProps) => {
  const { setValue, watch } = useForm<ResponsibleFormData>();
  const updateNegocio = useUpdateNegocio();
  const selectedResponsible = watch('assigned_to');

  // Fetch available users
  const { data: users, isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, email')
        .order('first_name');

      if (error) throw error;
      return data;
    },
  });

  const handleSubmit = () => {
    if (!selectedResponsible) return;

    updateNegocio.mutate({
      id: negocioId,
      assigned_to: selectedResponsible
    }, {
      onSuccess: () => {
        onClose();
      }
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="mp-glass-card">
        <DialogHeader>
          <DialogTitle>Alterar Responsável</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div>
            <Label htmlFor="assigned_to">Novo Responsável</Label>
            <Select onValueChange={(value) => setValue('assigned_to', value)}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione um responsável" />
              </SelectTrigger>
              <SelectContent>
                {isLoading ? (
                  <SelectItem value="loading" disabled>Carregando...</SelectItem>
                ) : (
                  users?.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.first_name} {user.last_name} ({user.email})
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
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
              onClick={handleSubmit}
              disabled={updateNegocio.isPending || !selectedResponsible}
              className="flex-1 mp-glass-button"
            >
              {updateNegocio.isPending ? 'Alterando...' : 'Alterar Responsável'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
