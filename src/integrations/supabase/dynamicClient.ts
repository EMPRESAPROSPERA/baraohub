// Cliente Supabase Dinâmico - Busca credenciais da nova tabela core_supabase_credentials
// Fallback para core_settings (compatibilidade) e depois para hardcoded
import { SupabaseClient, createClient } from '@supabase/supabase-js';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, staticClient } from './staticClient';
import { SupabaseCredentialsService } from '@/core/systems/database/services/supabaseCredentialsService';

// Estado do cliente dinâmico
let dynamicClientInstance: SupabaseClient<unknown> | null = null;
let configLoaded = false;
let usingCustomConfig = false;

/**
 * Inicializa o cliente com credenciais da nova tabela core_supabase_credentials (apenas superadmin)
 * Fallback para core_settings (compatibilidade) e depois para hardcoded
 */
export async function initializeDynamicClient(): Promise<void> {
  if (configLoaded) return;
  
  try {
    console.log('🔍 Verificando credenciais personalizadas...');
    
    // 1. Tentar buscar da nova tabela core_supabase_credentials (apenas superadmin)
    try {
      const credentialsResult = await SupabaseCredentialsService.getSupabaseCredentials();
      
      if (credentialsResult.success && credentialsResult.data) {
        const config = credentialsResult.data;
        
        // Verificar se está habilitado
        if (config.enabled === false) {
          console.log('⚠️ Credenciais personalizadas desabilitadas, usando hardcoded');
          configLoaded = true;
          return;
        }

        // Verificar se tem dados completos
        if (!config.url || !config.anon_key) {
          console.log('⚠️ Credenciais personalizadas incompletas, usando hardcoded');
          configLoaded = true;
          return;
        }

        // Verificar se é diferente das hardcoded
        if (config.url === SUPABASE_URL && config.anon_key === SUPABASE_PUBLISHABLE_KEY) {
          console.log('ℹ️ Credenciais personalizadas são iguais às hardcoded');
          configLoaded = true;
          return;
        }

        // Criar cliente com credenciais personalizadas
        console.log('✅ Usando credenciais da tabela core_supabase_credentials');
        console.log(`   URL: ${config.url}`);
        
        dynamicClientInstance = createClient<unknown>(config.url, config.anon_key, {
          auth: {
            storage: localStorage,
            persistSession: true,
            autoRefreshToken: true,
          }
        });

        usingCustomConfig = true;
        configLoaded = true;
        return;
      }
    } catch (error) {
      console.warn('[dynamicClient] Erro ao buscar de core_supabase_credentials (pode não ser superadmin):', error);
      // Continuar para fallback
    }
    
    // 2. Fallback: Buscar de core_settings (compatibilidade com sistema antigo)
    const { data, error } = await staticClient
      .from('vw_core_settings')
      .select('value')
      .eq('category', 'supabase')
      .eq('key', 'supabase_config')
      .maybeSingle();

    if (error || !data) {
      console.log('📋 Usando credenciais hardcoded (padrão)');
      configLoaded = true;
      return;
    }

    const config = data.value as unknown;

    // Verificar se está habilitado
    if (config.enabled === false) {
      console.log('⚠️ Credenciais personalizadas desabilitadas, usando hardcoded');
      configLoaded = true;
      return;
    }

    // Verificar se tem dados completos
    if (!config.url || !config.anon_key) {
      console.log('⚠️ Credenciais personalizadas incompletas, usando hardcoded');
      configLoaded = true;
      return;
    }

    // Verificar se é diferente das hardcoded
    if (config.url === SUPABASE_URL && config.anon_key === SUPABASE_PUBLISHABLE_KEY) {
      console.log('ℹ️ Credenciais personalizadas são iguais às hardcoded');
      configLoaded = true;
      return;
    }

    // Criar cliente com credenciais personalizadas
    console.log('✅ Usando credenciais personalizadas da tabela core_settings (legacy)');
    console.log(`   URL: ${config.url}`);
    
    dynamicClientInstance = createClient<unknown>(config.url, config.anon_key, {
      auth: {
        storage: localStorage,
        persistSession: true,
        autoRefreshToken: true,
      }
    });

    usingCustomConfig = true;
    configLoaded = true;

  } catch (err) {
    console.error('❌ Erro ao carregar configurações personalizadas:', err);
    console.log('🔙 Usando credenciais hardcoded (fallback)');
    configLoaded = true;
  }
}

/**
 * Retorna o cliente apropriado (dinâmico se disponível, senão estático)
 */
export function getActiveClient(): SupabaseClient<unknown> {
  return (usingCustomConfig && dynamicClientInstance) ? dynamicClientInstance : staticClient;
}

/**
 * Verifica se o cliente dinâmico está carregado
 */
export function isConfigLoaded(): boolean {
  return configLoaded;
}

/**
 * Verifica se está usando configuração customizada
 */
export function isUsingCustomConfig(): boolean {
  return usingCustomConfig;
}

/**
 * Força recarregar as configurações
 */
export function resetDynamicClient(): void {
  console.log('🔄 Resetando cliente dinâmico...');
  configLoaded = false;
  dynamicClientInstance = null;
  usingCustomConfig = false;
}

/**
 * Retorna informações sobre qual configuração está sendo usada
 */
export function getDynamicClientInfo(): { 
  loaded: boolean; 
  usingCustom: boolean; 
  url: string;
} {
  return {
    loaded: configLoaded,
    usingCustom: usingCustomConfig,
    url: usingCustomConfig && dynamicClientInstance ? 'custom' : SUPABASE_URL
  };
}