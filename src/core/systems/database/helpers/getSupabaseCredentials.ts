/**
 * Helper para obter credenciais completas do Supabase
 * 
 * Esta função tenta buscar da nova tabela core_supabase_credentials primeiro,
 * depois faz fallback para core_settings (compatibilidade) e finalmente para Lovable.
 * 
 * Útil para webhooks e integrações que precisam de todas as credenciais.
 */

import { getLovableConfig } from '@/modules/plataforma/sistema/_base/configs/lovable-loader';
import { supabase } from '@/core/lib/supabase';
import { SupabaseCredentialsService } from '@/core/systems/database/services/supabaseCredentialsService';
import type { SupabaseCredentialsForWebhook } from '@/core/systems/database/types/supabaseCredentials';

/**
 * Obtém todas as credenciais do Supabase disponíveis
 * 
 * Prioridade:
 * 1. core_supabase_credentials (nova tabela, apenas superadmin)
 * 2. core_settings (sistema antigo, compatibilidade)
 * 3. Lovable config (hardcoded, fallback)
 * 
 * @returns Objeto completo com todas as credenciais do Supabase
 */
export async function getAllSupabaseCredentials(): Promise<SupabaseCredentialsForWebhook> {
  // 1. Tentar buscar da nova tabela core_supabase_credentials
  try {
    const credentialsResult = await SupabaseCredentialsService.getDecryptedCredentialsForWebhook();
    if (credentialsResult) {
      console.log('[getAllSupabaseCredentials] ✅ Usando credenciais de core_supabase_credentials');
      return credentialsResult;
    }
  } catch (error) {
    console.warn('[getAllSupabaseCredentials] Não foi possível buscar de core_supabase_credentials:', error);
  }

  // 2. Fallback: Buscar de core_settings (compatibilidade)
  try {
    const { data: customData } = await supabase
      .from('vw_core_settings')
      .select('value')
      .eq('category', 'supabase')
      .eq('key', 'supabase_config')
      .maybeSingle();
    
    if (customData?.value && customData.value.enabled !== false) {
      const customConfig = customData.value;
      const baseUrl = customConfig.url;
      const baseAnonKey = customConfig.anon_key;
      const projectRef = customConfig.project_ref || extractProjectRef(baseUrl);
      
      console.log('[getAllSupabaseCredentials] ✅ Usando credenciais de core_settings (legacy)');
      
      return {
        url: baseUrl,
        api_url: baseUrl,
        rest_url: customConfig.rest_url || `${baseUrl}/rest/v1`,
        meta_url: customConfig.meta_url || `${baseUrl}/meta/v1`,
        auth_url: customConfig.auth_url || `${baseUrl}/auth/v1`,
        storage_url: customConfig.storage_url || `${baseUrl}/storage/v1`,
        functions_url: customConfig.functions_url || `${baseUrl}/functions/v1`,
        realtime_url: customConfig.realtime_url || baseUrl.replace('https://', 'wss://') + '/realtime/v1',
        key: customConfig.publishable_key || baseAnonKey, // Priorizar publishable_key
        anon_key: baseAnonKey, // Legacy API Key
        service_role_key: customConfig.service_role_key || null, // Legacy API Key
        publishable_key: customConfig.publishable_key || null, // Nova API Key pública
        secret_key: customConfig.secret_key || null, // Nova API Key secreta
        login: customConfig.login || null,
        password: customConfig.password || null,
        database_password: customConfig.database_password || null,
        connection_string: customConfig.connection_string || null,
        access_token: customConfig.access_token || null,
        personal_access_token: customConfig.personal_access_token || null,
        jwt_secret: customConfig.jwt_secret || null,
        project_ref: projectRef,
        project_id: projectRef,
        project_name: customConfig.project_name || null,
        region: customConfig.region || null,
        environment: customConfig.environment || 'production',
        enabled: customConfig.enabled !== false,
        managed_by: customConfig.managed_by || 'system',
        read_only: customConfig.read_only !== false,
        auto_generated: customConfig.auto_generated !== false,
      };
    }
  } catch (error) {
    console.warn('[getAllSupabaseCredentials] Não foi possível carregar de core_settings:', error);
  }

  // 3. Fallback final: Lovable config
  const lovableConfig = getLovableConfig();
  const projectRef = lovableConfig.project_ref;
  
  console.log('[getAllSupabaseCredentials] ✅ Usando credenciais Lovable (fallback)');
  
  return {
    url: lovableConfig.url,
    api_url: lovableConfig.api_url,
    rest_url: lovableConfig.rest_url,
    meta_url: lovableConfig.meta_url,
    auth_url: lovableConfig.auth_url,
    storage_url: lovableConfig.storage_url,
    functions_url: lovableConfig.functions_url,
    realtime_url: lovableConfig.realtime_url,
    key: lovableConfig.publishable_key || lovableConfig.anon_key, // Priorizar publishable_key
    anon_key: lovableConfig.anon_key, // Legacy API Key
    service_role_key: null, // Não disponível no Lovable por segurança
    publishable_key: lovableConfig.publishable_key || null, // Nova API Key pública
    secret_key: null, // Não disponível no Lovable por segurança
    login: null,
    password: null,
    database_password: null,
    connection_string: null,
    access_token: null,
    personal_access_token: null,
    jwt_secret: null,
    project_ref: projectRef,
    project_id: projectRef,
    project_name: null, // Não disponível no Lovable
    region: lovableConfig.region || null,
    environment: lovableConfig.environment || 'production',
    enabled: lovableConfig.enabled !== false,
    managed_by: lovableConfig.managed_by || 'Lovable',
    read_only: lovableConfig.read_only !== false,
    auto_generated: lovableConfig.auto_generated !== false,
  };
}

/**
 * Extrai project reference da URL do Supabase
 */
function extractProjectRef(url: string): string {
  const match = url.match(/https:\/\/([^.]+)\.supabase\.co/);
  return match ? match[1] : '';
}

