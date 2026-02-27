
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export const useInventoryAdjustment = (companyId: string) => {
  const queryClient = useQueryClient();

  // 1. Apply Adjustment
  const applyAdjustment = useMutation({
    mutationFn: async ({ 
      itemId, 
      quantity, 
      reason, 
    }: { 
      itemId: string; 
      quantity: number; 
      reason: string; 
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      const { data, error } = await supabase.rpc('apply_inventory_adjustment', {
        p_item_id: itemId,
        p_adjustment_quantity: quantity,
        p_reason: reason,
        p_user_id: user.id
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success('Ajuste aplicado com sucesso!');
      queryClient.invalidateQueries({ queryKey: ['inventory-divergence-items'] });
      queryClient.invalidateQueries({ queryKey: ['dimensional-balances'] }); // Refresh main stock view
    },
    onError: (error: unknown) => {
      toast.error('Erro ao aplicar ajuste: ' + error.message);
    }
  });

  // 2. Ignore Divergence
  const ignoreItem = useMutation({
    mutationFn: async ({ 
      itemId, 
      reason, 
    }: { 
      itemId: string; 
      reason: string; 
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      const { data, error } = await supabase.rpc('ignore_inventory_divergence', {
        p_item_id: itemId,
        p_reason: reason,
        p_user_id: user.id
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success('Item ignorado (registrado nas notas).');
      queryClient.invalidateQueries({ queryKey: ['inventory-divergence-items'] });
    },
    onError: (error: unknown) => {
      toast.error('Erro ao ignorar item: ' + error.message);
    }
  });

  return {
    applyAdjustment,
    ignoreItem
  };
};
