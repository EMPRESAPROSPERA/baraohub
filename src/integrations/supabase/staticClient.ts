// Cliente Supabase com credenciais HARDCODED (fallback)
import { SupabaseClient, createClient } from '@supabase/supabase-js';

// Credenciais hardcoded (fallback)
export const SUPABASE_URL = "https://soaajmlthzewgdqlcwuj.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNvYWFqbWx0aHpld2dkcWxjd3VqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTcxNzEwNTUsImV4cCI6MjA3Mjc0NzA1NX0.QTTgyLaTAm-qm4wZerRSN9cKEhGRw9iasLQEd8uuQT8";

/**
 * Cliente Supabase Estático (Lazy-loaded)
 * Sempre usa credenciais hardcoded
 * Tipado como any para evitar erros de tipo com tabelas não mapeadas
 * Lazy-loaded para evitar múltiplas instâncias GoTrueClient
 */
let cachedStaticClient: SupabaseClient<unknown> | null = null;

export function getStaticClient(): SupabaseClient<unknown> {
  if (!cachedStaticClient) {
    cachedStaticClient = createClient<unknown>(
      SUPABASE_URL,
      SUPABASE_PUBLISHABLE_KEY,
      {
        auth: {
          storage: localStorage,
          persistSession: true,
          autoRefreshToken: true,
        }
      }
    );
  }
  return cachedStaticClient;
}

/**
 * Lazy singleton export - só cria quando primeiro acessado
 */
export const staticClient = new Proxy<unknown>({}, {
  get(target, prop) {
    const client = getStaticClient();
    return Reflect.get(client, prop);
  }
}) as SupabaseClient<unknown>;






















