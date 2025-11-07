import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";

export interface Funnel {
  id: string;
  name: string;
  description?: string | null;
  type?: string | null;
  color?: string | null;
  is_active?: boolean;
  user_id?: string;
  created_at?: string;
  updated_at?: string;
  scope_set_id?: string | null;
  is_global?: boolean;
  effective_scope?: 'global' | 'per_company' | 'per_unit' | 'hybrid';
}

export const useFunnels = () => {
  return useQuery({
    queryKey: ['funnels'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('mod_comercial_crm_funnels')
        .select('*')
        .order('name');

      if (error) throw error;
      return data as Funnel[];
    },
  });
};

export const useCreateFunnel = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (funnel: Omit<Funnel, 'id' | 'created_at' | 'updated_at'> & { selected_companies?: string[] }) => {
      // Buscar user_id do usuário autenticado
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      // Se não especificou escopo, usar global como padrão
      const isGlobal = funnel.is_global ?? true;
      const effectiveScope = funnel.effective_scope ?? 'global';
      let scopeSetId = null;

      // Se não for global e tiver empresas selecionadas, criar scope_set
      if (!isGlobal && funnel.selected_companies && funnel.selected_companies.length > 0) {
        // 1. Buscar o org_group_id (assumindo que há apenas 1 grupo)
        const { data: orgGroup } = await supabase
          .from('core_hub_org_groups')
          .select('id')
          .limit(1)
          .single();

        if (!orgGroup) throw new Error('Grupo organizacional não encontrado');

        // 2. Criar scope_set
        const { data: scopeSet, error: scopeSetError } = await supabase
          .from('core_hub_scope_sets')
          .insert({
            org_group_id: orgGroup.id,
            name: `Escopo - ${funnel.name}`,
            code: `funnel_${Date.now()}`,
            kind: funnel.selected_companies.length > 1 ? 'mixed' : 'company',
            is_active: true
          })
          .select()
          .single();

        if (scopeSetError) throw scopeSetError;
        scopeSetId = scopeSet.id;

        // 3. Adicionar empresas ao scope_set
        const members = funnel.selected_companies.map(companyId => ({
          scope_set_id: scopeSet.id,
          company_id: companyId
        }));

        const { error: membersError } = await supabase
          .from('core_hub_scope_set_members')
          .insert(members);

        if (membersError) throw membersError;
      }

      // 4. Criar o funil com o scope_set_id
      const { data, error } = await supabase
        .from('mod_comercial_crm_funnels')
        .insert({
          name: funnel.name,
          description: funnel.description,
          type: funnel.type,
          color: funnel.color,
          is_active: funnel.is_active,
          user_id: user.id,
          is_global: isGlobal,
          effective_scope: effectiveScope,
          scope_set_id: scopeSetId
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['funnels'] });
      queryClient.invalidateQueries({ queryKey: ['available-funnels'] });
      toast({
        title: 'Funil criado',
        description: 'O funil foi criado com sucesso.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Erro ao criar funil',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
};

export const useUpdateFunnel = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, selected_companies, ...updates }: Partial<Funnel> & { id: string; selected_companies?: string[] }) => {
      // Buscar o funil atual
      const { data: currentFunnel } = await supabase
        .from('mod_comercial_crm_funnels')
        .select('scope_set_id')
        .eq('id', id)
        .single();

      let scopeSetId = updates.scope_set_id || currentFunnel?.scope_set_id;
      const isGlobal = updates.is_global ?? true;

      // Se não for global e tiver empresas selecionadas
      if (!isGlobal && selected_companies && selected_companies.length > 0) {
        // Se já tem scope_set, atualizar membros; senão criar novo
        if (currentFunnel?.scope_set_id) {
          scopeSetId = currentFunnel.scope_set_id;

          // Remover membros antigos
          await supabase
            .from('core_hub_scope_set_members')
            .delete()
            .eq('scope_set_id', scopeSetId);

          // Adicionar novos membros
          const members = selected_companies.map(companyId => ({
            scope_set_id: scopeSetId,
            company_id: companyId
          }));

          await supabase
            .from('core_hub_scope_set_members')
            .insert(members);

        } else {
          // Criar novo scope_set
          const { data: orgGroup } = await supabase
            .from('core_hub_org_groups')
            .select('id')
            .limit(1)
            .single();

          if (!orgGroup) throw new Error('Grupo organizacional não encontrado');

          const { data: scopeSet, error: scopeSetError } = await supabase
            .from('core_hub_scope_sets')
            .insert({
              org_group_id: orgGroup.id,
              name: `Escopo - ${updates.name || 'Funil'}`,
              code: `funnel_${Date.now()}`,
              kind: selected_companies.length > 1 ? 'mixed' : 'company',
              is_active: true
            })
            .select()
            .single();

          if (scopeSetError) throw scopeSetError;
          scopeSetId = scopeSet.id;

          // Adicionar empresas
          const members = selected_companies.map(companyId => ({
            scope_set_id: scopeSet.id,
            company_id: companyId
          }));

          await supabase
            .from('core_hub_scope_set_members')
            .insert(members);
        }
      } else if (isGlobal && currentFunnel?.scope_set_id) {
        // Se mudou para global e tinha scope_set, remover
        await supabase
          .from('core_hub_scope_set_members')
          .delete()
          .eq('scope_set_id', currentFunnel.scope_set_id);
        
        scopeSetId = null;
      }

      // Atualizar funil
      const { data, error } = await supabase
        .from('mod_comercial_crm_funnels')
        .update({
          ...updates,
          scope_set_id: scopeSetId
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['funnels'] });
      queryClient.invalidateQueries({ queryKey: ['available-funnels'] });
      toast({
        title: 'Funil atualizado',
        description: 'O funil foi atualizado com sucesso.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Erro ao atualizar funil',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
};

export const useDeleteFunnel = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('mod_comercial_crm_funnels')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['funnels'] });
      queryClient.invalidateQueries({ queryKey: ['available-funnels'] });
      toast({
        title: 'Funil excluído',
        description: 'O funil foi excluído com sucesso.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Erro ao excluir funil',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
};

export const useFunnelWithStages = (funnelId: string) => {
  return useQuery({
    queryKey: ['funnel-with-stages', funnelId],
    queryFn: async () => {
      if (!funnelId) return null;

      const { data: funnel, error: funnelError } = await supabase
        .from('mod_comercial_crm_funnels')
        .select('*')
        .eq('id', funnelId)
        .single();

      if (funnelError) throw funnelError;

      const { data: stages, error: stagesError } = await supabase
        .from('mod_comercial_crm_funnel_stages')
        .select('*')
        .eq('funnel_id', funnelId)
        .order('position');

      if (stagesError) throw stagesError;

      return {
        ...funnel,
        stages: stages || [],
      };
    },
    enabled: !!funnelId,
  });
};
