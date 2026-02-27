import { supabase } from "@/core/lib/supabase";
import { Database } from "@/integrations/supabase/database.extensions";
import { SupabaseClient } from "@supabase/supabase-js";

// Cast supabase client to use our extended types
const db = supabase as unknown as SupabaseClient<Database>;

export interface ChatwootConfig {
  api_access_token: string;
  account_id: number;
  base_url: string;
}

export interface EvolutionConfig {
  instance_id: string;
  token: string;
  base_url?: string;
}

export type ProviderType = 'crm' | 'gateway';
export type ProviderCode = 'chatwoot' | 'evolution';

export class CommunicationProviderManager {
  
  /**
   * Fetches the Chatwoot configuration for a specific tenant (company).
   * It merges the Provider default URL with Tenant overrides.
   */
  static async getChatwootConfig(companyId: string): Promise<ChatwootConfig | null> {
    const { data, error } = await db
      .schema('mod_attendance')
      .from('tenant_configs')
      .select(`
        config,
        provider:provider_code (
          base_url
        )
      `)
      .eq('hub_company_id', companyId)
      .eq('provider_code', 'chatwoot')
      .maybeSingle();

      // Note: Supabase JS sometimes struggles with simple join filtering. 
      // Safest query is just querying tenant_configs by company + code, then expanding provider.

    if (error) {
      console.error('[CommunicationProviderManager] Error fetching Chatwoot config:', error);
      return null;
    }

    if (!data) return null;

    const providerDefaults = data.provider as unknown; // Cast for safety if types are complex join types
    const rawConfig = data.config as unknown;

    return {
      api_access_token: rawConfig.api_access_token,
      account_id: Number(rawConfig.account_id || 1),
      base_url: rawConfig.base_url || providerDefaults?.base_url
    };
  }

  /**
   * Only for internal use or admin debugging
   */
  static async getAllProviders() {
    return await db.schema('mod_attendance').from('providers').select('*');
  }
}
