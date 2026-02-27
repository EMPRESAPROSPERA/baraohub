/**
 * Role Permission Service
 * 
 * Serviço para verificação de permissões usando sistema híbrido:
 * - Nível de acesso (0-99): menor = mais permissões
 * - Roles não-custom: aprovação automática por nível
 * - Roles custom: verifica permissões específicas
 */

import { supabase } from '@/core/lib/supabase';

export interface UserRole {
  id: string;
  name: string;
  description?: string;
  access_level: number;
  is_system: boolean;
  is_custom: boolean;
  permissions: Record<string, unknown> | null;
  created_at: string;
  updated_at?: string;
}

export class RolePermissionService {
  /**
   * Verifica se o usuário tem uma permissão específica
   * 
   * @param userId - UUID do usuário
   * @param permission - Chave da permissão (ex: 'can_access_financial')
   * @param requiredLevel - Nível mínimo exigido (default: 99 = todos)
   * @returns true se tem permissão, false caso contrário
   * 
   * @example
   * // Verificar se usuário pode acessar financeiro (requer nível <= 2)
   * const canAccess = await RolePermissionService.checkPermission(
   *   userId, 
   *   'can_access_financial',
   *   2
   * );
   */
  static async checkPermission(
    userId: string,
    permission: string,
    requiredLevel: number = 99
  ): Promise<boolean> {
    try {
      console.log('[RolePermissionService] Verificando permissão:', {
        userId,
        permission,
        requiredLevel
      });

      const { data, error } = await supabase.rpc(
        'core_check_permission',
        {
          user_uuid: userId,
          permission_key: permission,
          required_level: requiredLevel
        }
      );
      
      if (error) {
        console.error('[RolePermissionService] Erro ao verificar permissão:', error);
        return false;
      }
      
      console.log('[RolePermissionService] Resultado:', data);
      return data === true;
    } catch (error) {
      console.error('[RolePermissionService] Exceção ao verificar permissão:', error);
      return false;
    }
  }
  
  /**
   * Busca o role completo do usuário
   * 
   * @param userId - UUID do usuário
   * @returns Dados do role ou null se não encontrado
   * 
   * @example
   * const role = await RolePermissionService.getUserRole(userId);
   * if (role) {
   *   console.log(`Usuário tem nível ${role.access_level}`);
   *   if (role.is_custom) {
   *     console.log('Permissões custom:', role.permissions);
   *   }
   * }
   */
  static async getUserRole(userId: string): Promise<UserRole | null> {
    try {
      console.log('[RolePermissionService] Buscando role do usuário:', userId);

      const { data, error } = await supabase
        .from('vw_core_profiles')
        .select(`
          role_id,
          role:core_user_roles!role_id (
            id,
            name,
            description,
            access_level,
            is_system,
            is_custom,
            permissions,
            created_at,
            updated_at
          )
        `)
        .eq('user_id', userId)
        .single();
      
      if (error) {
        console.error('[RolePermissionService] Erro ao buscar role:', error);
        return null;
      }

      if (!data || !data.role) {
        console.warn('[RolePermissionService] Usuário sem role definido');
        return null;
      }
      
      console.log('[RolePermissionService] Role encontrado:', data.role);
      const roleData = Array.isArray(data.role) ? data.role[0] : data.role;
      return roleData as unknown as UserRole;
    } catch (error) {
      console.error('[RolePermissionService] Exceção ao buscar role:', error);
      return null;
    }
  }

  /**
   * Verifica se o usuário tem nível suficiente
   * 
   * @param userId - UUID do usuário
   * @param requiredLevel - Nível máximo permitido (valores menores = mais acesso)
   * @returns true se tem nível suficiente
   * 
   * @example
   * // Verificar se é admin (nível <= 1)
   * const isAdmin = await RolePermissionService.hasLevel(userId, 1);
   */
  static async hasLevel(userId: string, requiredLevel: number): Promise<boolean> {
    const role = await this.getUserRole(userId);
    if (!role) return false;
    
    return role.access_level <= requiredLevel;
  }

  /**
   * Verifica se é SuperAdmin (nível 0)
   */
  static async isSuperAdmin(userId: string): Promise<boolean> {
    return this.hasLevel(userId, 0);
  }

  /**
   * Verifica se é Admin ou SuperAdmin (nível <= 1)
   */
  static async isAdmin(userId: string): Promise<boolean> {
    return this.hasLevel(userId, 1);
  }

  /**
   * Verifica se é Manager ou superior (nível <= 2)
   */
  static async isManager(userId: string): Promise<boolean> {
    return this.hasLevel(userId, 2);
  }
}


