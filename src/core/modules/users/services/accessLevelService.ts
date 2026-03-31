// @ts-nocheck
/**
 * Serviço de Gerenciamento de Níveis de Acesso
 * Agora busca níveis do banco de dados (access_levels) com fallback para enum hardcoded
 * UPDATED: 2025-10-26 - Removido filtro is_active (coluna não existe)
 */

import { supabase } from '@/core/lib/supabase';
import { AccessLevel, PermissionKey, ROLE_TO_LEVEL } from '../types/accessLevels';

/**
 * Nível mínimo necessário para cada permissão
 * IMPORTANTE: Valores MENORES = mais acesso (0 = SuperAdmin)
 * 
 * Para ter uma permissão: userLevel <= permissionLevel
 */
export const PERMISSION_LEVELS: Record<PermissionKey, AccessLevel> = {
  can_access_crm: AccessLevel.LEVEL_4,        // Vendedor ou superior
  can_import_leads: AccessLevel.LEVEL_2,      // Supervisor ou superior
  can_mass_whatsapp: AccessLevel.LEVEL_4,     // Vendedor ou superior
  can_mass_email: AccessLevel.LEVEL_3,        // Marketing ou superior
  can_see_financial: AccessLevel.LEVEL_1,     // Admin ou superior
  can_see_reports: AccessLevel.LEVEL_3,       // Marketing ou superior
  can_see_all_deals: AccessLevel.LEVEL_2,     // Supervisor ou superior
  can_create_campaigns: AccessLevel.LEVEL_3,  // Marketing ou superior
  can_access_proposals: AccessLevel.LEVEL_5,  // Parceiro ou superior
};

// Cache de níveis do banco
let levelsCache: unknown[] | null = null;
let levelsCacheTimestamp: number = 0;
const LEVELS_CACHE_TTL = 60000; // 60 segundos

// Cache de permissões por nível
let permissionsCache: Map<number, Record<string, boolean>> | null = null;
let permissionsCacheTimestamp: number = 0;

/**
 * Busca níveis do banco (com cache)
 */
async function getLevelsFromDB(): Promise<unknown[]> {
  const now = Date.now();
  
  // Se cache válido, retorna
  if (levelsCache && (now - levelsCacheTimestamp) < LEVELS_CACHE_TTL) {
    return levelsCache;
  }

  try {
    const { data, error } = await supabase
      .from('vw_core_access_levels')
      .select('*')
      .order('id', { ascending: true });

    if (error) throw error;

    // Atualiza cache
    levelsCache = data;
    levelsCacheTimestamp = now;

    return data;
  } catch (error) {
    console.error('Erro ao buscar níveis do banco:', error);
    // Fallback para cache anterior ou array vazio
    return levelsCache || [];
  }
}

/**
 * Busca permissões de um nível do banco (com cache)
 */
async function getPermissionsByLevelFromDB(levelId: number): Promise<Record<string, boolean>> {
  const now = Date.now();
  
  // Inicializa cache se necessário
  if (!permissionsCache) {
    permissionsCache = new Map();
  }

  // Se cache válido, retorna
  if (permissionsCache.has(levelId) && (now - permissionsCacheTimestamp) < LEVELS_CACHE_TTL) {
    return permissionsCache.get(levelId)!;
  }

  try {
    const { data, error } = await supabase
      .from('access_level_permissions')
      .select('*')
      .eq('level_id', levelId);

    if (error) throw error;

    // Converter array para objeto
    const permissionsMap: Record<string, boolean> = {};
    data.forEach(p => {
      permissionsMap[p.permission_key] = p.is_granted;
    });

    // Atualiza cache
    permissionsCache.set(levelId, permissionsMap);
    permissionsCacheTimestamp = now;

    return permissionsMap;
  } catch (error) {
    console.error('Erro ao buscar permissões do nível:', error);
    // Fallback para cache anterior ou objeto vazio
    return permissionsCache.get(levelId) || {};
  }
}

/**
 * Invalida cache de níveis e permissões
 */
export function invalidateAccessLevelsCache(): void {
  levelsCache = null;
  levelsCacheTimestamp = 0;
  permissionsCache = null;
  permissionsCacheTimestamp = 0;
}

/**
 * Serviço para gerenciar níveis de acesso e permissões
 * Agora busca do banco com fallback para enum hardcoded
 */
export class AccessLevelService {
  /**
   * Obter nível de acesso de um role
   * @param role - Role do usuário
   * @returns Nível de acesso (0-7+)
   */
  static getUserLevel(role: string): AccessLevel {
    return ROLE_TO_LEVEL[role] ?? AccessLevel.LEVEL_7;
  }

  /**
   * Verificar se usuário tem permissão baseado no nível
   * IMPORTANTE: userLevel <= requiredLevel (0 = mais alto)
   * 
   * @param userLevel - Nível do usuário (0-7+)
   * @param permission - Chave da permissão
   * @returns true se tem a permissão
   */
  static hasPermissionByLevel(
    userLevel: AccessLevel,
    permission: PermissionKey
  ): boolean {
    const requiredLevel = PERMISSION_LEVELS[permission];
    return userLevel <= requiredLevel;
  }

  /**
   * Verificar se usuário tem nível mínimo
   * IMPORTANTE: userLevel <= minimumLevel (0 = mais alto)
   * 
   * @param userLevel - Nível do usuário (0-7+)
   * @param minimumLevel - Nível mínimo requerido
   * @returns true se tem o nível mínimo
   */
  static hasMinimumLevel(
    userLevel: AccessLevel,
    minimumLevel: AccessLevel
  ): boolean {
    return userLevel <= minimumLevel;
  }

  /**
   * Gerar permissões padrão baseadas no nível
   * Agora busca do banco (access_level_permissions) com fallback
   * 
   * @param userLevel - Nível do usuário (0-7+)
   * @returns Objeto com todas as permissões e seus valores padrão
   */
  static async getDefaultPermissionsByLevel(userLevel: number): Promise<Record<PermissionKey, boolean>> {
    try {
      // Tentar buscar do banco
      const permissionsFromDB = await getPermissionsByLevelFromDB(userLevel);
      
      // Se encontrou permissões no banco, usar elas
      if (Object.keys(permissionsFromDB).length > 0) {
        return permissionsFromDB as Record<PermissionKey, boolean>;
      }
    } catch (error) {
      console.error('Erro ao buscar permissões do banco, usando fallback:', error);
    }

    // Fallback: usar lógica hardcoded
    const permissions: Record<PermissionKey, boolean> = {} as unknown;
    
    (Object.keys(PERMISSION_LEVELS) as PermissionKey[]).forEach(key => {
      permissions[key] = this.hasPermissionByLevel(userLevel, key);
    });
    
    return permissions;
  }

  /**
   * Gerar permissões padrão (versão síncrona com fallback)
   * @param userLevel - Nível do usuário
   * @returns Objeto com permissões padrão
   */
  static getDefaultPermissionsByLevelSync(userLevel: AccessLevel): Record<PermissionKey, boolean> {
    const permissions: Record<PermissionKey, boolean> = {} as unknown;
    
    (Object.keys(PERMISSION_LEVELS) as PermissionKey[]).forEach(key => {
      permissions[key] = this.hasPermissionByLevel(userLevel, key);
    });
    
    return permissions;
  }

  /**
   * Verificar se usuário é SuperAdmin (nível 0)
   * @param userLevel - Nível do usuário
   * @returns true se é SuperAdmin
   */
  static isSuperAdmin(userLevel: AccessLevel | number): boolean {
    return userLevel === 0;
  }

  /**
   * Verificar se usuário é Admin ou superior (0 ou 1)
   * @param userLevel - Nível do usuário
   * @returns true se é Admin ou superior
   */
  static isAdminOrHigher(userLevel: AccessLevel | number): boolean {
    return userLevel <= 1;
  }

  /**
   * Verificar se usuário é Supervisor ou superior (0, 1 ou 2)
   * @param userLevel - Nível do usuário
   * @returns true se é Supervisor ou superior
   */
  static isSupervisorOrHigher(userLevel: AccessLevel | number): boolean {
    return userLevel <= 2;
  }

  /**
   * Pré-carregar níveis do banco
   */
  static async preloadLevels(): Promise<void> {
    await getLevelsFromDB();
  }

  /**
   * Buscar todos os níveis ativos
   * @returns Array de níveis do banco
   */
  static async getAllLevels(): Promise<unknown[]> {
    return getLevelsFromDB();
  }

  /**
   * Buscar nível específico por ID
   * @param levelId - ID do nível
   * @returns Nível ou null
   */
  static async getLevelById(levelId: number): Promise<unknown | null> {
    const levels = await getLevelsFromDB();
    return levels.find(l => l.id === levelId) || null;
  }
}

/**
 * Inicializar cache de níveis
 * Chame no App.tsx ou layout principal
 */
export async function initializeAccessLevelsCache(): Promise<void> {
  try {
    await AccessLevelService.preloadLevels();
    console.log('✓ Cache de níveis de acesso carregado');
  } catch (error) {
    console.error('✗ Erro ao carregar cache de níveis:', error);
  }
}
