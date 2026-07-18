// Adaptador legado: todos os imports antigos compartilham o cliente canônico.
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_URL,
  supabase,
} from '@/core/lib/supabase';

export { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL };

/**
 * Compatibilidade para consumidores do antigo cliente estático.
 * Retorna o singleton canônico para impedir múltiplas instâncias GoTrueClient.
 */
export function getStaticClient(): SupabaseClient<unknown> {
  return supabase as SupabaseClient<unknown>;
}

/**
 * Alias legado do singleton canônico.
 */
export const staticClient = supabase as SupabaseClient<unknown>;



















