/**
 * Cliente Supabase Auto-Contido do Core
 * 
 * Este arquivo cria uma instância do cliente Supabase usando
 * as variáveis de ambiente do projeto.
 * 
 * @module core/lib/supabase
 */

import { createClient } from '@supabase/supabase-js';
import {
  SUPABASE_PUBLISHABLE_KEY as STATIC_SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_URL as STATIC_SUPABASE_URL,
} from '@/integrations/supabase/staticClient';

// Validar variáveis de ambiente
const envSupabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const envSupabaseAnonKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ??
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
)?.trim();

const supabaseUrl = envSupabaseUrl || STATIC_SUPABASE_URL;
const supabaseAnonKey = envSupabaseAnonKey || STATIC_SUPABASE_PUBLISHABLE_KEY;

if (!envSupabaseUrl || !envSupabaseAnonKey) {
  console.warn('[Core Supabase] Variáveis de ambiente ausentes no preview; usando fallback estático.');
  console.warn('- VITE_SUPABASE_URL:', envSupabaseUrl ? '✓' : '✗');
  console.warn('- VITE_SUPABASE_ANON_KEY/PUBLISHABLE_KEY:', envSupabaseAnonKey ? '✓' : '✗');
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
  } catch (err: unknown) {
    return {
      success: false,
      message: `Falha ao conectar: ${err instanceof Error ? err.message : 'Erro desconhecido'}`,
    };
  }
}

