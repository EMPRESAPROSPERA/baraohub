/**
 * Cliente Supabase Auto-Contido do Core
 * 
 * Este arquivo cria uma instância do cliente Supabase usando
 * as variáveis de ambiente do projeto.
 * 
 * @module core/lib/supabase
 */

import { processLock } from '@supabase/auth-js';
import { createClient } from '@supabase/supabase-js';
// Credenciais públicas do projeto usadas apenas como fallback quando o host
// de publicação não injeta as variáveis VITE_*. Manter a configuração neste
// módulo evita que o cliente canônico dependa do adaptador legado.
export const SUPABASE_URL = "https://soaajmlthzewgdqlcwuj.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNvYWFqbWx0aHpld2dkcWxjd3VqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTcxNzEwNTUsImV4cCI6MjA3Mjc0NzA1NX0.QTTgyLaTAm-qm4wZerRSN9cKEhGRw9iasLQEd8uuQT8";
export const SUPABASE_AUTH_LOCK_TIMEOUT_MS = 5_000;

// O cliente Supabase chama o lock interno com timeout -1. A opção
// `lockAcquireTimeout` não faz parte da API do auth-js e era ignorada.
// Este adaptador aplica o limite de forma efetiva a todas as aquisições.
export const boundedProcessLock = <R>(
  name: string,
  _acquireTimeout: number,
  operation: () => Promise<R>,
): Promise<R> => processLock(name, SUPABASE_AUTH_LOCK_TIMEOUT_MS, operation);

// Validar variáveis de ambiente
const envSupabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const envSupabaseAnonKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ??
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
)?.trim();

const supabaseUrl = envSupabaseUrl || SUPABASE_URL;
const supabaseAnonKey = envSupabaseAnonKey || SUPABASE_PUBLISHABLE_KEY;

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
    // Web Locks podem ficar órfãos após suspensão/retomada da aba e bloquear
    // signIn antes da rede. O lock de processo mantém serialização no cliente
    // sem depender do Navigator LockManager do navegador.
    lock: boundedProcessLock,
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
