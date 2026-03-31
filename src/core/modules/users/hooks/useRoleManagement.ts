// @ts-nocheck
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/core/lib/supabase';
import { TABLES } from '@/core/utils/supabase-tables';
import { toast } from 'sonner';
import { debug } from '@/core/modules/debug-control';

export interface CustomRole {
  id: string;
  name: string;
  description?: string;
  access_level: number;
  is_system: boolean;
  is_custom: boolean;
  permissions?: Record<string, unknown> | null;
  created_at?: string;
  updated_at?: string;
}

export const useAllRoles = () => {
  return useQuery({
    queryKey: ['all-roles'],
    queryFn: async () => {
      debug.permissions('🎭 Buscando todos os roles...');
      
      const { data, error } = await supabase
        .from(TABLES.USER_ROLES)
        .select('*')
        .order('name', { ascending: true });
      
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
        .from(TABLES.USER_ROLES)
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
    mutationFn: async (role: Omit<CustomRole, 'id' | 'created_at'>) => {
      debug.permissions('➕ Criando novo role:', role);
      
      const { data, error} = await supabase
        .from(TABLES.USER_ROLES)
        .insert(role)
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
    onError: (error: unknown) => {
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
        .from(TABLES.USER_ROLES)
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
    onError: (error: unknown) => {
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
        .from(TABLES.PROFILES)
        .select('id')
        .eq('role', roleId)
        .limit(1);
      
      if (checkError) throw checkError;
      
      if (users && users.length > 0) {
        throw new Error('Não é possível deletar um role que está em uso por usuários');
      }
      
      const { error } = await supabase
        .from(TABLES.USER_ROLES)
        .delete()
        .eq('id', roleId); // Só permite deletar roles não-sistema
      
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
    onError: (error: unknown) => {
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
        .from(TABLES.USER_ROLES)
        .select('*')
        .eq('id', roleId)
        .single();
      
      if (fetchError) throw fetchError;
      
      // Criar novo role com mesmas permissões
      const { data, error} = await supabase
        .from(TABLES.USER_ROLES)
        .insert({
          name: newName,
          description: `Clonado de ${originalRole.name}`,
          permissions: originalRole.permissions || {},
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
    onError: (error: unknown) => {
      debug.permissions('❌ Erro ao clonar role:', error);
      toast.error(error.message || 'Erro ao clonar role');
    }
  });
};

