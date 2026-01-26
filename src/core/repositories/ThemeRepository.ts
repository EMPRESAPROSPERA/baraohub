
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
    SETTINGS: 'core_module_tenant_configs' // Moved from core.settings to tenant configs
  };

  /**
   * Buscar configurações de tema da empresa.
   * Por enquanto, retorna um mock se não encontrar no banco, mas a estrutura está pronta.
   */
  async getThemeSettings(companyId: string): Promise<CompanyThemeSettings | null> {
    
    // Tenta buscar no banco
    const { data, error } = await this.client
        .from(ThemeRepository.RESOURCES.SETTINGS)
        .select('config')
        .eq('company_id', companyId) // Using company_id as per schema
        .eq('module_id', 'design_system')
        .limit(1);

    if (error || !data || data.length === 0) {
        // Fallback/Mock se não configurado
        console.warn("[ThemeRepository] Usando tema padrão (configuração não encontrada).");
        return null;
    }

    return data[0].config as CompanyThemeSettings;
  }

  async saveThemeSettings(companyId: string, settings: CompanyThemeSettings): Promise<void> {
    const { error } = await this.client
        .from(ThemeRepository.RESOURCES.SETTINGS)
        .upsert({
            company_id: companyId,
            module_id: 'design_system',
            config: settings,
            updated_at: new Date().toISOString()
        }, { onConflict: 'company_id, module_id' });

    if (error) {
        throw error;
    }
  }
}

export const themeRepository = new ThemeRepository(TABLES.SETTINGS);
