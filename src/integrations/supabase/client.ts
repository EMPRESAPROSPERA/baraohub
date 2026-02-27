/**
 * Supabase Client - Wrapper para Core
 * 
 * Este arquivo foi originalmente gerado pelo Lovable.
 * Agora serve como wrapper para o cliente oficial do Core.
 * 
 * IMPORTANTE: O cliente real está em @/core/lib/supabase
 * Este arquivo mantém compatibilidade com imports existentes.
 * 
 * Original do Lovable: client.lovable-original.ts
 */

import { supabase as coreSupabase } from '@/core/lib/supabase';
import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Cliente Supabase - Usa implementação do Core
 * 
 * @deprecated Prefira importar diretamente de @/core/lib/supabase
 * Este wrapper existe apenas para manter compatibilidade com código legado.
 */
export const supabase: SupabaseClient = coreSupabase;

// Re-exportar para compatibilidade
export type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Helper para testar conexão (compatibilidade)
 */
export async function testSupabaseConnection() {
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

// Variáveis de ambiente (para compatibilidade com código Lovable)
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
export const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
