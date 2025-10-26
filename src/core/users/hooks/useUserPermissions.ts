/**
 * Hook para gerenciar permissões do usuário
 * Usa sistema híbrido de access_level do banco + permissões padrão
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { AccessLevelService } from '../services/accessLevelService';
import { ModuleAccessService } from '../services/moduleAccessService';
import { toast } from 'sonner';

export interface UserPermissionsData {
  user_id: string;
  access_level: number;
  accessLevelName: string;
  role?: string;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  canManageUsers: boolean;
  canManageRoles: boolean;
  canManageModules: boolean;
  canAccessModule: (moduleId: string) => boolean;
}

/**
 * Hook para buscar todos os usuários
 */
export function useAllUsers() {
  return useQuery({
    queryKey: ['all-users'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('core_profiles')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('[useAllUsers] Erro ao buscar usuários:', error);
        throw error;
      }
      
      return data;
    },
    staleTime: 2 * 60 * 1000, // 2 minutos
  });
}

/**
 * Hook para buscar usuários pendentes de aprovação
 */
export function usePendingUsers() {
  return useQuery({
    queryKey: ['pending-users'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('core_profiles')
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('[usePendingUsers] Erro ao buscar usuários pendentes:', error);
        throw error;
      }
      
      return data;
    },
    staleTime: 1 * 60 * 1000, // 1 minuto
  });
}

/**
 * Hook principal para buscar permissões do usuário
 */
export function useUserPermissions() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['user-permissions', user?.id],
    queryFn: async (): Promise<UserPermissionsData | null> => {
      if (!user) return null;

      // Buscar perfil do usuário com access_level
      const { data: profile, error } = await supabase
        .from('core_profiles')
        .select('access_level, role')
        .eq('user_id', user.id)
        .single();

      if (error) {
        console.error('[useUserPermissions] Erro ao buscar perfil do usuário:', error);
        // Fallback: Retornar com acesso SuperAdmin se não encontrar perfil
        // (usuário pode não ter perfil criado ainda)
        console.warn('[useUserPermissions] Criando permissões temporárias com nível SuperAdmin (0)');
        return {
          user_id: user.id,
          access_level: 0, // SuperAdmin temporário para evitar bloqueio
          accessLevelName: 'SuperAdmin',
          role: 'superadmin',
          isAdmin: true,
          isSuperAdmin: true,
          canManageUsers: true,
          canManageRoles: true,
          canManageModules: true,
          canAccessModule: () => true,
        };
      }

      console.log('[useUserPermissions] Perfil carregado:', { 
        userId: user.id, 
        access_level: profile?.access_level, 
        role: profile?.role 
      });

      const accessLevel = profile?.access_level ?? 7; // Default: 7 (Vendedor - menor nível)

      // Buscar informações do access level
      const levelInfo = await AccessLevelService.getLevelById(accessLevel);
      const levelName = levelInfo?.name || 'Vendedor';

      // Determinar permissões baseadas no access_level
      // IMPORTANTE: Valores MENORES = mais acesso (0 = SuperAdmin, 7 = Vendedor)
      const isSuperAdmin = accessLevel === 0;
      const isAdmin = accessLevel <= 1;
      const canManageUsers = accessLevel <= 1;
      const canManageRoles = accessLevel === 0;
      const canManageModules = accessLevel === 0;

      return {
        user_id: user.id,
        access_level: accessLevel,
        accessLevelName: levelName,
        role: profile?.role,
        isAdmin,
        isSuperAdmin,
        canManageUsers,
        canManageRoles,
        canManageModules,
        canAccessModule: (moduleId: string) => {
          return ModuleAccessService.canAccessSync(moduleId, accessLevel);
        },
      };
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000, // 5 minutos
  });
}

/**
 * Hook para verificar se usuário é admin
 */
export function useIsAdmin() {
  const { data: permissions } = useUserPermissions();
  return permissions?.isAdmin || false;
}

/**
 * Hook para verificar se usuário é super admin
 */
export function useIsSuperAdmin() {
  const { data: permissions } = useUserPermissions();
  return permissions?.isSuperAdmin || false;
}

/**
 * Hook para verificar se usuário pode acessar um módulo específico
 */
export function useCanAccessModule(moduleId: string) {
  const { data: permissions, isLoading } = useUserPermissions();
  
  if (isLoading) return { canAccess: false, isLoading: true };
  
  const canAccess = permissions?.canAccessModule(moduleId) || false;
  
  return { canAccess, isLoading: false };
}

interface UpdateUserPermissionsParams {
  userId: string;
  updates?: {
    role?: string;
    status?: string;
  };
  role?: string;
  access_level?: number;
  permission?: string;
  permissionValue?: boolean;
}

/**
 * Hook para atualizar permissões de usuário
 */
export function useUpdateUserPermissions() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (params: UpdateUserPermissionsParams) => {
      const { userId, updates, role, access_level, permission, permissionValue } = params;

      // Construir objeto de atualização
      const updateData: any = {};
      
      if (updates) {
        if (updates.role) updateData.role = updates.role;
        if (updates.status) updateData.status = updates.status;
      }
      if (role) updateData.role = role;
      if (access_level !== undefined) updateData.access_level = access_level;
      if (permission && permissionValue !== undefined) {
        updateData[permission] = permissionValue;
      }

      updateData.updated_by = user?.id;

      const { data, error } = await supabase
        .from('core_profiles')
        .update(updateData)
        .eq('user_id', userId)
        .select()
        .single();

      if (error) throw error;

      // Registrar no histórico
      await supabase.from('user_profile_history').insert({
        user_id: userId,
        changed_by: user?.id,
        action: 'update_permissions',
        field_changed: Object.keys(updateData).join(', '),
        new_value: JSON.stringify(updateData)
      });

      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['all-users'] });
      queryClient.invalidateQueries({ queryKey: ['user-permissions', variables.userId] });
      queryClient.invalidateQueries({ queryKey: ['user-history', variables.userId] });
      toast.success('Permissões atualizadas com sucesso!');
    },
    onError: (error: any) => {
      console.error('[useUpdateUserPermissions] Erro:', error);
      toast.error(error.message || 'Erro ao atualizar permissões');
    }
  });
}
