// Cliente Supabase Dinâmico - Busca credenciais da tabela settings
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { DatabasePlus } from "@/integrations/supabase/database-plus";
import { staticClient, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './staticClient';

// Estado do cliente dinâmico
let dynamicClientInstance: SupabaseClient<DatabasePlus> | null = null;
let configLoaded = false;
let usingCustomConfig = false;

/**
 * Inicializa o cliente com credenciais da tabela settings (se disponíveis)
 */
export async function initializeDynamicClient(): Promise<void> {
  if (configLoaded) return;
  
  try {
    console.log('🔍 Verificando credenciais personalizadas...');
    
    // Buscar configurações usando cliente estático
    const { data, error } = await staticClient
      .from('core_settings')
      .select('value')
      .eq('category', 'supabase')
      .eq('key', 'supabase_config')
      .maybeSingle();

    if (error || !data) {
      console.log('📋 Usando credenciais hardcoded (padrão)');
      configLoaded = true;
      return;
    }

    const config = (data as any).value as any;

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
    console.log('✅ Usando credenciais personalizadas da tabela settings');
    console.log(`   URL: ${config.url}`);
    
    dynamicClientInstance = createClient<DatabasePlus>(config.url, config.anon_key, {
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
export function getActiveClient(): SupabaseClient<DatabasePlus> {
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