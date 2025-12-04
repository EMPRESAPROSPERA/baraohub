/**
 * Serviço de Autorização de Módulos
 * Centraliza a lógica de verificação de acesso aos módulos
 */

import { supabase } from '@/core/lib/supabase';
import { UserPermissions } from '../types';
import type { ModuleAccessRule } from '../hooks/useModuleAccessManagement';

// Cache em memória para regras (evita múltiplas queries)
let rulesCache: ModuleAccessRule[] | null = null;
let cacheTimestamp: number = 0;
const CACHE_TTL = 30000; // 30 segundos

/**
 * Busca as regras de acesso (com cache)
 */
async function getModuleRules(): Promise<ModuleAccessRule[]> {
  const now = Date.now();
  
  // Se cache válido, retorna
  if (rulesCache && (now - cacheTimestamp) < CACHE_TTL) {
    return rulesCache;
  }

  // Busca do banco
  const { data, error } = await supabase
    .from('core_module_access_rules')
    .select('*');

  if (error) {
    console.error('Erro ao buscar regras de módulo:', error);
    return rulesCache || []; // Fallback para cache anterior
  }

  // Atualiza cache
  rulesCache = data as ModuleAccessRule[];
  cacheTimestamp = now;

  return rulesCache;
}

/**
 * Invalida o cache de regras
 */
export function invalidateModuleRulesCache(): void {
  rulesCache = null;
  cacheTimestamp = 0;
}

/**
 * Serviço de Acesso a Módulos
 */
export class ModuleAccessService {
  /**
   * Verifica se usuário pode acessar um módulo
   * @param moduleId - ID do módulo
   * @param permissions - Permissões do usuário
   * @returns true se tem acesso, false caso contrário
   */
  static async canAccess(
    moduleId: string,
    permissions: UserPermissions | null | undefined
  ): Promise<boolean> {
    // Sem permissões = sem acesso
    if (!permissions) return false;

    // Validação de access_level
    if (permissions.access_level === undefined || permissions.access_level === null) {
      console.error('[ModuleAccess] access_level undefined/null para usuário:', permissions.user_id);
      // Fallback: permitir se for superadmin/admin_grupo pelo role
      if (permissions.role === 'superadmin' || permissions.role === 'admin_grupo') {
        console.warn('[ModuleAccess] Permitindo acesso via role (superadmin/admin_grupo) apesar de access_level indefinido');
        return true;
      }
      return false;
    }

    // SuperAdmin (nível 0) sempre tem acesso - VALIDAÇÃO PRIORITÁRIA
    if (permissions.access_level === 0) {
      console.log(`[ModuleAccess] ✅ SuperAdmin (level 0) - acesso garantido ao módulo ${moduleId}`);
      return true;
    }

    try {
      // Busca regras
      const rules = await getModuleRules();
      const rule = rules.find(r => r.module_id === moduleId);

      // Sem regra ou regra inativa = acesso livre (padrão)
      if (!rule || !rule.is_active) {
        console.log(`[ModuleAccess] ✅ Sem regra ativa para ${moduleId} - acesso livre`);
        return true;
      }

      console.log(`[ModuleAccess] Verificando regra para ${moduleId}:`, {
        allowed_levels: rule.allowed_levels,
        user_level: permissions.access_level,
        denied_roles: rule.denied_roles,
        user_role: permissions.role
      });

      // Verifica se nível está na lista de permitidos
      if (!rule.allowed_levels.includes(permissions.access_level)) {
        console.warn(`[ModuleAccess] ❌ Nível ${permissions.access_level} não permitido para ${moduleId}`);
        return false;
      }

      // Verifica se role não está na lista de negados
      if (rule.denied_roles.includes(permissions.role)) {
        console.warn(`[ModuleAccess] ❌ Role ${permissions.role} negado para ${moduleId}`);
        return false;
      }

      // Passou todas as verificações
      console.log(`[ModuleAccess] ✅ Acesso permitido ao módulo ${moduleId}`);
      return true;
    } catch (error) {
      console.error('Erro ao verificar acesso ao módulo:', error);
      // Em caso de erro, nega acesso por segurança
      return false;
    }
  }

  /**
   * Versão síncrona simplificada que aceita apenas access_level
   * Usa para routing onde só temos UserPermissionsData
   */
  static canAccessByLevel(
    moduleId: string,
    accessLevel: number | undefined | null
  ): boolean {
    // Sem nível = sem acesso
    if (accessLevel === undefined || accessLevel === null) {
      return false;
    }

    // SuperAdmin (nível 0) sempre tem acesso
    if (accessLevel === 0) {
      return true;
    }

    // Se não há regras em cache, assume acesso livre (padrão seguro)
    if (!rulesCache) {
      return true;
    }

    const rule = rulesCache.find(r => r.module_id === moduleId);

    // Sem regra ou regra inativa = acesso livre
    if (!rule || !rule.is_active) {
      return true;
    }

    // Verifica se nível está na lista de permitidos
    return rule.allowed_levels.includes(accessLevel);
  }

  /**
   * Versão síncrona (usa apenas cache, para menus)
   * @param moduleId - ID do módulo
   * @param permissions - Permissões do usuário OU access_level numérico
   * @returns true se tem acesso, false caso contrário
   */
  static canAccessSync(
    moduleId: string,
    permissions: UserPermissions | number | null | undefined
  ): boolean {
    // Se passou apenas um número, tratar como access_level
    if (typeof permissions === 'number') {
      const accessLevel = permissions;
      
      // SuperAdmin (nível 0) sempre tem acesso
      if (accessLevel === 0) {
        return true;
      }
      
      // Se não tem cache, permite acesso (será verificado depois)
      if (!rulesCache) {
        return true;
      }
      
      const rule = rulesCache.find(r => r.module_id === moduleId);
      
      // Sem regra ou regra inativa = acesso livre
      if (!rule || !rule.is_active) {
        return true;
      }
      
      // Verifica nível
      return rule.allowed_levels.includes(accessLevel);
    }

    // Sem permissões = permitir acesso (fallback seguro para inicialização)
    if (!permissions) {
      console.warn('[ModuleAccess] Sem permissões - permitindo acesso (fallback)');
      return true;
    }

    // Validação de access_level
    if (permissions.access_level === undefined || permissions.access_level === null) {
      console.error('[ModuleAccess] access_level undefined/null para usuário:', permissions.user_id);
      // Fallback: permitir se for admin/superadmin pelo role
      const role = (permissions.role as unknown as string);
      if (role === 'superadmin' || role === 'admin' || role === 'admin_grupo') {
        console.warn('[ModuleAccess] Permitindo acesso via role (superadmin/admin) apesar de access_level indefinido');
        return true;
      }
      // Permitir acesso por padrão durante inicialização
      return true;
    }

    // SuperAdmin (nível 0) sempre tem acesso - VALIDAÇÃO PRIORITÁRIA
    if (permissions.access_level === 0) {
      console.log(`[ModuleAccess] ✅ SuperAdmin (level 0) sync - acesso garantido ao módulo ${moduleId}`);
      return true;
    }

    // Se não tem cache, permite acesso (será verificado depois)
    if (!rulesCache) {
      console.warn('[ModuleAccess] Cache não disponível - permitindo acesso');
      return true;
    }

    const rule = rulesCache.find(r => r.module_id === moduleId);

    // Sem regra ou regra inativa = acesso livre
    if (!rule || !rule.is_active) {
      console.log(`[ModuleAccess] ✅ Sem regra ativa para ${moduleId} sync - acesso livre`);
      return true;
    }

    console.log(`[ModuleAccess] Verificando regra sync para ${moduleId}:`, {
      allowed_levels: rule.allowed_levels,
      user_level: permissions.access_level,
      denied_roles: rule.denied_roles,
      user_role: permissions.role
    });

    // Verifica nível
    if (!rule.allowed_levels.includes(permissions.access_level)) {
      console.warn(`[ModuleAccess] ❌ Nível ${permissions.access_level} não permitido para módulo ${moduleId}`);
      return false;
    }

    // Verifica role negado
    if (rule.denied_roles && rule.denied_roles.includes(permissions.role)) {
      console.warn(`[ModuleAccess] ❌ Role ${permissions.role} negado para módulo ${moduleId}`);
      return false;
    }

    console.log(`[ModuleAccess] ✅ Acesso sync permitido ao módulo ${moduleId}`);
    return true;
  }

  /**
   * Pré-carrega as regras no cache
   */
  static async preloadRules(): Promise<void> {
    await getModuleRules();
  }

  /**
   * Retorna todas as regras (do cache se disponível)
   */
  static async getRules(): Promise<ModuleAccessRule[]> {
    return getModuleRules();
  }

  /**
   * Retorna a regra de um módulo específico
   */
  static async getModuleRule(moduleId: string): Promise<ModuleAccessRule | null> {
    const rules = await getModuleRules();
    return rules.find(r => r.module_id === moduleId) || null;
  }
}

/**
 * Hook/Utility para inicializar o cache de regras
 * Chame no App.tsx ou layout principal
 */
export async function initializeModuleAccessCache(): Promise<void> {
  try {
    await ModuleAccessService.preloadRules();
    console.log('✓ Cache de regras de módulos carregado');
  } catch (error) {
    console.error('✗ Erro ao carregar cache de regras:', error);
  }
}

