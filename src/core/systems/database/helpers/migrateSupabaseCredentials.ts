/**
 * Script de Migração: core_settings → core_supabase_credentials
 * 
 * Migra dados existentes de core_settings (category='supabase', key='supabase_config')
 * para a nova tabela core_supabase_credentials.
 * 
 * Mantém compatibilidade: não remove dados de core_settings, apenas copia para nova tabela.
 */

import { supabase } from '@/core/lib/supabase';
import { SupabaseCredentialsService } from '@/core/systems/database/services/supabaseCredentialsService';
import { getAllSupabaseCredentials } from '../helpers/getSupabaseCredentials';

/**
 * Migra credenciais de core_settings para core_supabase_credentials
 * 
 * @returns Resultado da migração
 */
export async function migrateSupabaseCredentialsFromSettings(): Promise<{
  success: boolean;
  migrated: boolean;
  error?: string;
  message?: string;
}> {
  try {
    // Verificar se já existe credencial na nova tabela
    const existingResult = await SupabaseCredentialsService.getSupabaseCredentials();
    if (existingResult.success && existingResult.data) {
      return {
        success: true,
        migrated: false,
        message: 'Credenciais já existem em core_supabase_credentials. Migração não necessária.'
      };
    }

    // Buscar de core_settings
    const { data: settingsData, error: settingsError } = await supabase
      .from('vw_core_settings')
      .select('value')
      .eq('category', 'supabase')
      .eq('key', 'supabase_config')
      .maybeSingle();

    if (settingsError || !settingsData?.value) {
      return {
        success: true,
        migrated: false,
        message: 'Nenhuma credencial encontrada em core_settings para migrar.'
      };
    }

    const config = settingsData.value as unknown;

    // Verificar se tem dados válidos
    if (!config.url || !config.anon_key) {
      return {
        success: false,
        migrated: false,
        error: 'Credenciais em core_settings incompletas (faltam url ou anon_key)'
      };
    }

    // Extrair project_ref se não existir
    const projectRef = config.project_ref || extractProjectRef(config.url);

    // Preparar dados para migração
    const credentialsInput = {
      url: config.url,
      project_ref: projectRef,
      project_id: projectRef,
      anon_key: config.anon_key,
      service_role_key: config.service_role_key || null,
      database_password: config.database_password || null,
      connection_string: config.connection_string || null,
      access_token: config.access_token || null,
      personal_access_token: config.personal_access_token || null,
      jwt_secret: config.jwt_secret || null,
      region: config.region || null,
      environment: config.environment || 'production',
      is_encrypted: config.is_encrypted || false,
      encryption_key_id: config.encryption_key_id || null,
      enabled: config.enabled !== false,
    };

    // Salvar na nova tabela
    const saveResult = await SupabaseCredentialsService.saveSupabaseCredentials(credentialsInput);

    if (!saveResult.success) {
      return {
        success: false,
        migrated: false,
        error: saveResult.error || 'Erro ao salvar credenciais na nova tabela'
      };
    }

    return {
      success: true,
      migrated: true,
      message: 'Credenciais migradas com sucesso de core_settings para core_supabase_credentials'
    };
  } catch (error: unknown) {
    console.error('[migrateSupabaseCredentials] Erro:', error);
    return {
      success: false,
      migrated: false,
      error: error.message || 'Erro desconhecido durante migração'
    };
  }
}

/**
 * Extrai project reference da URL do Supabase
 */
function extractProjectRef(url: string): string {
  const match = url.match(/https:\/\/([^.]+)\.supabase\.co/);
  return match ? match[1] : '';
}

/**
 * Verifica se há dados para migrar
 */
export async function checkMigrationNeeded(): Promise<{
  needsMigration: boolean;
  hasSettingsData: boolean;
  hasCredentialsData: boolean;
  message: string;
}> {
  try {
    // Verificar nova tabela
    const credentialsResult = await SupabaseCredentialsService.getSupabaseCredentials();
    const hasCredentialsData = credentialsResult.success && !!credentialsResult.data;

    // Verificar tabela antiga
    const { data: settingsData } = await supabase
      .from('vw_core_settings')
      .select('value')
      .eq('category', 'supabase')
      .eq('key', 'supabase_config')
      .maybeSingle();

    const hasSettingsData = !!settingsData?.value;

    const needsMigration = hasSettingsData && !hasCredentialsData;

    let message = '';
    if (hasCredentialsData) {
      message = 'Credenciais já estão na nova tabela core_supabase_credentials.';
    } else if (hasSettingsData) {
      message = 'Credenciais encontradas em core_settings. Migração recomendada.';
    } else {
      message = 'Nenhuma credencial encontrada para migrar.';
    }

    return {
      needsMigration,
      hasSettingsData,
      hasCredentialsData,
      message
    };
  } catch (error: unknown) {
    return {
      needsMigration: false,
      hasSettingsData: false,
      hasCredentialsData: false,
      message: `Erro ao verificar: ${error.message}`
    };
  }
}

