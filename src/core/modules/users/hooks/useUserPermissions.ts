// @ts-nocheck
/**
 * Hook para gerenciar permissões do usuário
 * 
 * ✅ USA: core_profiles (sistema novo)
 * ✅ USA: core_profiles.role_id → core_user_roles
 * ⚠️ ANTIGO: profiles, user_roles (DEPRECATED)
 * 
 * Ver documentação: DATABASE_SYSTEMS.md
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/core/lib/supabase';
import { TABLES } from "@/core/utils/supabase-tables";
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { AccessLevelService } from '../services/accessLevelService';
import { ModuleAccessService } from '../services/moduleAccessService';
import { toast } from 'sonner';

export interface UserRole {
  id: string;
  name: string;
  description?: string;
  access_level: number;
  is_system: boolean;
  is_custom: boolean;
  permissions: Record<string, unknown> | null;
}

export interface UserPermissionsData {
  user_id: string;
  access_level: number;
  accessLevelName: string;
  role?: string;
  role_data?: UserRole;
  is_custom: boolean;
  custom_permissions: Record<string, unknown> | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  canManageUsers: boolean;
  canManageRoles: boolean;
  canManageModules: boolean;
  canAccessModule: (moduleId: string) => boolean;
  hasPermission: (permission: string) => boolean;
}

/**
 * Hook para buscar todos os usuários
 */
export function useAllUsers() {
  return useQuery({
    queryKey: ['all-users'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(TABLES.PROFILES)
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
        .from(TABLES.PROFILES)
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
  // useAuth agora retorna valores padrão se AuthProvider não estiver disponível
  const { user } = useAuth();

  return useQuery({
    queryKey: ['user-permissions', user?.id],
    queryFn: async (): Promise<UserPermissionsData | null> => {
      if (!user) return null;

      console.log('[useUserPermissions] 🔍 Buscando permissões para:', user.id);

      // Buscar perfil do usuário COM role completo via role_id
      const { data: profile, error } = await supabase
        .from(TABLES.PROFILES)
        .select(`
          user_id,
          role,
          role_id,
          role_data:${TABLES.USER_ROLES}!role_id (
            id,
            name,
            description,
            access_level,
            is_system,
            is_custom,
            permissions
          )
        `)
        .eq('user_id', user.id)
        .single();

      if (error) {
        console.error('[useUserPermissions] ❌ Erro ao buscar perfil:', error);
        // Fallback: Retornar com acesso SuperAdmin se não encontrar perfil
        console.warn('[useUserPermissions] ⚠️ Criando permissões temporárias com nível SuperAdmin (0)');
        return {
          user_id: user.id,
          access_level: 0,
          accessLevelName: 'SuperAdmin',
          role: 'superadmin',
          is_custom: false,
          custom_permissions: null,
          isAdmin: true,
          isSuperAdmin: true,
          canManageUsers: true,
          canManageRoles: true,
          canManageModules: true,
          canAccessModule: () => true,
          hasPermission: () => true,
        };
      }

      // Se tem role_id, usar dados do role
      // Senão, fazer fallback para ENUM
      let accessLevel: number;
      let roleName: string;
      let isCustom: boolean;
      let customPermissions: Record<string, unknown> | null;
      let roleData: UserRole | undefined;

      if (profile.role_data) {
        // ✅ Novo sistema: usa role_id
        const roleArray = Array.isArray(profile.role_data) ? profile.role_data[0] : profile.role_data;
        roleData = roleArray as unknown as UserRole;
        accessLevel = roleData.access_level;
        roleName = roleData.name;
        isCustom = roleData.is_custom;
        customPermissions = roleData.permissions;
        
        console.log('[useUserPermissions] ✅ Usando role_id:', {
          roleName,
          accessLevel,
          isCustom,
          hasPermissions: !!customPermissions
        });
      } else {
        // 🔄 Fallback: mapeia ENUM para níveis
        const roleEnum = profile.role as string;
        accessLevel = roleEnum === 'superadmin' ? 0 
                    : roleEnum === 'admin' ? 1 
                    : roleEnum === 'manager' ? 2 
                    : roleEnum === 'user' ? 3 
                    : 99;
        roleName = roleEnum;
        isCustom = false;
        customPermissions = null;
        
        console.log('[useUserPermissions] 🔄 Fallback ENUM:', {
          roleEnum,
          accessLevel
        });
      }

      // Buscar informações do access level (legado)
      const levelInfo = await AccessLevelService.getLevelById(accessLevel);
      const levelName = levelInfo?.name || roleName;

      // Determinar permissões baseadas no access_level
      // IMPORTANTE: Valores MENORES = mais acesso (0 = SuperAdmin, 99 = menor)
      const isSuperAdmin = accessLevel === 0;
      const isAdmin = accessLevel <= 1;
      const canManageUsers = accessLevel <= 1;
      const canManageRoles = accessLevel === 0;
      const canManageModules = accessLevel === 0;

      /**
       * Função para verificar permissão específica
       * Implementa lógica híbrida:
       * 1. Role não-custom → aprovação automática (todas permissões do nível)
       * 2. Role custom → verifica permissão específica
       */
      const hasPermission = (permission: string): boolean => {
        // Role não-custom? Aprova direto
        if (!isCustom) {
          console.log(`[hasPermission] ✅ ${permission}: aprovado (role não-custom)`);
          return true;
        }
        
        // Role custom: verifica permissão específica
        const has = customPermissions?.[permission] === true;
        console.log(`[hasPermission] ${has ? '✅' : '❌'} ${permission}:`, has);
        return has;
      };

      const permissionsData: UserPermissionsData = {
        user_id: user.id,
        access_level: accessLevel,
        accessLevelName: levelName,
        role: roleName,
        role_data: roleData,
        is_custom: isCustom,
        custom_permissions: customPermissions,
        isAdmin,
        isSuperAdmin,
        canManageUsers,
        canManageRoles,
        canManageModules,
        canAccessModule: (moduleId: string) => {
          return ModuleAccessService.canAccessSync(moduleId, accessLevel);
        },
        hasPermission,
      };

      console.log('[useUserPermissions] 📊 Permissões carregadas:', {
        accessLevel,
        roleName,
        isCustom,
        isAdmin,
        isSuperAdmin
      });

      return permissionsData;
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000, // 5 minutos
    retry: false, // Não tentar novamente se falhar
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
      const updateData: unknown = {};
      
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
        .from(TABLES.PROFILES)
        .update(updateData)
        .eq('user_id', userId)
        .select()
        .single();

      if (error) throw error;

      // Registrar no histórico
      await supabase.from(TABLES.PROFILE_HISTORY).insert({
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
    onError: (error: unknown) => {
      console.error('[useUpdateUserPermissions] Erro:', error);
      toast.error(error.message || 'Erro ao atualizar permissões');
    }
  });
}
