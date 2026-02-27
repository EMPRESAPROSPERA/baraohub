import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface InventoryCycle {
  id: string;
  hub_company_id: string;
  status: 'open' | 'closed' | 'cancelled';
  opened_at: string;
  closed_at?: string;
  opened_by?: string;
  notes?: string;
  created_at: string;
}

export const useInventoryCycles = (companyId: string) => {
  const queryClient = useQueryClient();

  // 1. Fetch active cycle (if any)
  const { data: activeCycle, isLoading: isLoadingActive } = useQuery({
    queryKey: ['inventory-active-cycle', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('inventory_cycles')
        .select('*')
        .eq('hub_company_id', companyId)
        .in('status', ['open', 'counted'])
        .maybeSingle();

      if (error) throw error;
      return data as InventoryCycle | null;
    },
    enabled: !!companyId,
  });

  // 2. Fetch all cycles history
  const { data: cyclesHistory, isLoading: isLoadingHistory } = useQuery({
    queryKey: ['inventory-cycles-history', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('inventory_cycles')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as InventoryCycle[];
    },
    enabled: !!companyId,
  });

  // 3. Open new cycle mutation
  const openCycle = useMutation({
    mutationFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      const { data, error } = await supabase.rpc('open_inventory_cycle', {
        p_company_id: companyId,
        p_opened_by: user.id
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-active-cycle'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-cycles-history'] });
      toast.success('Ciclo de inventário aberto com sucesso!');
    },
    onError: (error: unknown) => {
      toast.error(error.message || 'Erro ao abrir ciclo de inventário');
    }
  });

  // 4. Finish counting phase
  const finishCounting = useMutation({
    mutationFn: async (cycleId: string) => {
      const { data, error } = await supabase
        .from('inventory_cycles')
        .update({ status: 'counted' })
        .eq('id', cycleId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-active-cycle'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-cycles-history'] });
      toast.success('Contagem finalizada! Relatório de divergências disponível.');
    },
    onError: (error: unknown) => {
      toast.error('Erro ao finalizar contagem: ' + error.message);
    }
  });

  // 5. Close Cycle (Story 3.4)
  const closeCycle = useMutation({
    mutationFn: async ({ cycleId }: { cycleId: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      const { data, error } = await supabase.rpc('close_inventory_cycle', {
        p_cycle_id: cycleId,
        p_user_id: user.id
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-active-cycle'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-cycles-history'] });
      toast.success('Inventário fechado com sucesso!');
    },
    onError: (error: unknown) => {
      toast.error('Erro ao fechar inventário: ' + error.message);
    }
  });

  return {
    activeCycle,
    cyclesHistory,
    isLoading: isLoadingActive || isLoadingHistory,
    openCycle,
    finishCounting,
    closeCycle
  };
};
