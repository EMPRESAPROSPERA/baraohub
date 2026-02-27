/**
 * Cliente Supabase Auto-Contido do Core
 * 
 * Este arquivo cria uma instância do cliente Supabase usando
 * as variáveis de ambiente do projeto.
 * 
 * @module core/lib/supabase
 */

import { createClient } from '@supabase/supabase-js';

// Validar variáveis de ambiente
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('[Core Supabase] Variáveis de ambiente não configuradas:');
  console.error('- VITE_SUPABASE_URL:', supabaseUrl ? '✓' : '✗');
  console.error('- VITE_SUPABASE_ANON_KEY:', supabaseAnonKey ? '✓' : '✗');
  
  throw new Error(
    'Core: Variáveis de ambiente do Supabase não configuradas. ' +
    'Verifique VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo .env'
  );
}

/**
 * Cliente Supabase compartilhado
 * Singleton para todas as operações do core
 */
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
});

/**
 * Tipo do cliente para uso em hooks e serviços
 */
export type SupabaseClient = typeof supabase;

/**
 * Helper para testar conexão
 */
export async function testSupabaseConnection(): Promise<{
  success: boolean;
  message: string;
}> {
  try {
    const { error } = await supabase
      .from('vw_core_profiles')
      .select('count')
      .limit(1);
    
    if (error && error.code !== 'PGRST116') {
      return {
        success: false,
        message: `Erro na conexão: ${error.message}`,
      };
    }
    
    return {
      success: true,
      message: 'Conexão com Supabase estabelecida com sucesso!',
    };
  } catch (error: unknown) {
    return {
      success: false,
      message: `Falha ao conectar: ${error.message || 'Erro desconhecido'}`,
    };
  }
}

