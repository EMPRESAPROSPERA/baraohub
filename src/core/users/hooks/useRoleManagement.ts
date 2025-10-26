import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { debug } from '@/core/debug-control';

export interface CustomRole {
  id: string;
  name: string;
  display_name: string;
  description?: string;
  access_level: number;
  is_system: boolean;
  can_access_crm: boolean;
  can_import_leads: boolean;
  can_mass_whatsapp: boolean;
  can_mass_email: boolean;
  can_see_financial: boolean;
  can_see_reports: boolean;
  can_see_all_deals: boolean;
  can_create_campaigns: boolean;
  can_access_proposals: boolean;
  created_at?: string;
  updated_at?: string;
  created_by?: string;
}

export const useAllRoles = () => {
  return useQuery({
    queryKey: ['all-roles'],
    queryFn: async () => {
      debug.permissions('🎭 Buscando todos os roles...');
      
      const { data, error } = await supabase
        .from('custom_roles')
        .select('*')
        .order('access_level', { ascending: true });
      
      if (error) {
        debug.permissions('❌ Erro ao buscar roles:', error);
        throw error;
      }
      
      debug.permissions('✅ Roles carregados:', { count: data?.length || 0 });
      return data as CustomRole[];
    },
    staleTime: 5 * 60 * 1000, // 5 minutos
  });
};

export const useRoleById = (roleId?: string) => {
  return useQuery({
    queryKey: ['role', roleId],
    queryFn: async () => {
      if (!roleId) throw new Error('Role ID is required');
      
      const { data, error } = await supabase
        .from('custom_roles')
        .select('*')
        .eq('id', roleId)
        .single();
      
      if (error) throw error;
      return data as CustomRole;
    },
    enabled: !!roleId,
  });
};

export const useCreateRole = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (role: Omit<CustomRole, 'id' | 'is_system' | 'created_at' | 'updated_at' | 'created_by'>) => {
      debug.permissions('➕ Criando novo role:', role);
      
      const { data, error } = await supabase
        .from('custom_roles')
        .insert({
          ...role,
          is_system: false // Roles criados por usuários nunca são system
        })
        .select()
        .single();
      
      if (error) {
        debug.permissions('❌ Erro ao criar role:', error);
        throw error;
      }
      
      debug.permissions('✅ Role criado:', data);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-roles'] });
      toast.success('Role criado com sucesso!');
    },
    onError: (error: any) => {
      debug.permissions('❌ Erro ao criar role:', error);
      toast.error(error.message || 'Erro ao criar role');
    }
  });
};

export const useUpdateRole = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<CustomRole> & { id: string }) => {
      debug.permissions('✏️ Atualizando role:', { id, updates });
      
      const { data, error } = await supabase
        .from('custom_roles')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      
      if (error) {
        debug.permissions('❌ Erro ao atualizar role:', error);
        throw error;
      }
      
      debug.permissions('✅ Role atualizado:', data);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-roles'] });
      queryClient.invalidateQueries({ queryKey: ['role'] });
      toast.success('Role atualizado com sucesso!');
    },
    onError: (error: any) => {
      debug.permissions('❌ Erro ao atualizar role:', error);
      toast.error(error.message || 'Erro ao atualizar role');
    }
  });
};

export const useDeleteRole = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (roleId: string) => {
      debug.permissions('🗑️ Deletando role:', roleId);
      
      // Verificar se há usuários usando este role
      const { data: users, error: checkError } = await supabase
        .from('core_profiles')
        .select('id')
        .eq('role', roleId)
        .limit(1);
      
      if (checkError) throw checkError;
      
      if (users && users.length > 0) {
        throw new Error('Não é possível deletar um role que está em uso por usuários');
      }
      
      const { error } = await supabase
        .from('custom_roles')
        .delete()
        .eq('id', roleId)
        .eq('is_system', false); // Só permite deletar roles não-sistema
      
      if (error) {
        debug.permissions('❌ Erro ao deletar role:', error);
        throw error;
      }
      
      debug.permissions('✅ Role deletado');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-roles'] });
      toast.success('Role deletado com sucesso!');
    },
    onError: (error: any) => {
      debug.permissions('❌ Erro ao deletar role:', error);
      toast.error(error.message || 'Erro ao deletar role');
    }
  });
};

export const useCloneRole = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ roleId, newName, newDisplayName }: { roleId: string; newName: string; newDisplayName: string }) => {
      debug.permissions('📋 Clonando role:', { roleId, newName });
      
      // Buscar role original
      const { data: originalRole, error: fetchError } = await supabase
        .from('custom_roles')
        .select('*')
        .eq('id', roleId)
        .single();
      
      if (fetchError) throw fetchError;
      
      // Criar novo role com mesmas permissões
      const { data, error } = await supabase
        .from('custom_roles')
        .insert({
          name: newName,
          display_name: newDisplayName,
          description: `Clonado de ${originalRole.display_name}`,
          access_level: originalRole.access_level,
          is_system: false,
          can_access_crm: originalRole.can_access_crm,
          can_import_leads: originalRole.can_import_leads,
          can_mass_whatsapp: originalRole.can_mass_whatsapp,
          can_mass_email: originalRole.can_mass_email,
          can_see_financial: originalRole.can_see_financial,
          can_see_reports: originalRole.can_see_reports,
          can_see_all_deals: originalRole.can_see_all_deals,
          can_create_campaigns: originalRole.can_create_campaigns,
          can_access_proposals: originalRole.can_access_proposals,
        })
        .select()
        .single();
      
      if (error) throw error;
      
      debug.permissions('✅ Role clonado:', data);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-roles'] });
      toast.success('Role clonado com sucesso!');
    },
    onError: (error: any) => {
      debug.permissions('❌ Erro ao clonar role:', error);
      toast.error(error.message || 'Erro ao clonar role');
    }
  });
};

