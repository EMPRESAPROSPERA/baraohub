
import { BaseRepository } from "@/core/repositories/BaseRepository";
import { TABLES } from "@/core/utils/supabase-tables";

export interface ThemeColors {
  primary: string; // HSL value, e.g. "217 91% 60%"
  primaryForeground: string;
  radius: string;
}

export interface CompanyThemeSettings {
  colors: ThemeColors;
  gradientStyle: 'horizontal' | 'diagonal' | 'none';
}

export class ThemeRepository extends BaseRepository {
  private static RESOURCES = {
    SETTINGS: TABLES.SETTINGS // 'core_settings'
  };

  /**
   * Buscar configurações de tema da empresa.
   * Por enquanto, retorna um mock se não encontrar no banco, mas a estrutura está pronta.
   */
  async getThemeSettings(companyId: string): Promise<CompanyThemeSettings | null> {
    
    // Tenta buscar no banco
    const { data, error } = await this.client
        .from(ThemeRepository.RESOURCES.SETTINGS)
        .select('value')
        .eq('hub_company_id', companyId)
        .eq('key', 'design_system')
        .single();

    if (error || !data) {
        // Fallback/Mock se não configurado
        console.warn("[ThemeRepository] Usando tema padrão (configuração não encontrada).");
        return null;
    }

    return data.value as CompanyThemeSettings;
  }

  async saveThemeSettings(companyId: string, settings: CompanyThemeSettings): Promise<void> {
    const { error } = await this.client
        .from(ThemeRepository.RESOURCES.SETTINGS)
        .upsert({
            hub_company_id: companyId,
            key: 'design_system',
            value: settings,
            updated_at: new Date().toISOString()
        }, { onConflict: 'hub_company_id, key' });

    if (error) {
        throw error;
    }
  }
}

export const themeRepository = new ThemeRepository(TABLES.SETTINGS);
