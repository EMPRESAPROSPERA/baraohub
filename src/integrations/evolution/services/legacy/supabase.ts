// src/services/api/evolution/services/legacy/supabase.ts
import { supabase } from '@/integrations/supabase/client';

/**
 * Tipo local e mínimo para a tabela `whatsapp_integrations`.
 * (evita erros "Cannot find name 'WhatsAppIntegration'")
 * Ajuste os campos se sua tabela tiver colunas extras.
 */
export interface WhatsAppIntegration {
  id: string;
  api_url: string;
  api_key: string;
  instance_name?: string | null;
  is_active: boolean;
  created_at?: string | null;
  updated_at?: string | null;
}

/**
 * Supabase service for WhatsApp Integration persistence
 * Handles CRUD operations for Evolution API configurations
 */
export class SupabaseService {
  private supabase;

  constructor() {
    // Usa o client global já configurado no projeto
    this.supabase = supabase;
  }

  /**
   * Get all WhatsApp integrations
   */
  async getIntegrations(): Promise<WhatsAppIntegration[]> {
    const { data, error } = await this.supabase
      .from('mod_comercial_atendimento_whatsapp_integrations')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Erro ao buscar integrações: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Get active WhatsApp integration
   */
  async getActiveIntegration(): Promise<WhatsAppIntegration | null> {
    const { data, error } = await this.supabase
      .from('mod_comercial_atendimento_whatsapp_integrations')
      .select('*')
      .eq('is_active', true)
      .maybeSingle(); // evita erro quando não existe ativo

    if (error) {
      throw new Error(`Erro ao buscar integração ativa: ${error.message}`);
    }

    return data ?? null;
  }

  /**
   * Create new WhatsApp integration
   */
  async createIntegration(
    integration: Omit<WhatsAppIntegration, 'id' | 'created_at' | 'updated_at'>
  ): Promise<WhatsAppIntegration> {
    // Se essa integração já entra como ativa, desativa as outras
    if (integration.is_active) {
      await this.deactivateAllIntegrations();
    }

    const { data, error } = await this.supabase
      .from('mod_comercial_atendimento_whatsapp_integrations')
      .insert([integration])
      .select()
      .single();

    if (error) {
      throw new Error(`Erro ao criar integração: ${error.message}`);
    }

    return data as WhatsAppIntegration;
  }

  /**
   * Update WhatsApp integration
   */
  async updateIntegration(
    id: string,
    updates: Partial<WhatsAppIntegration>
  ): Promise<WhatsAppIntegration> {
    if (updates.is_active) {
      await this.deactivateAllIntegrations();
    }

    const { data, error } = await this.supabase
      .from('mod_comercial_atendimento_whatsapp_integrations')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Erro ao atualizar integração: ${error.message}`);
    }

    return data as WhatsAppIntegration;
  }

  /**
   * Delete WhatsApp integration
   */
  async deleteIntegration(id: string): Promise<void> {
    const { error } = await this.supabase
      .from('mod_comercial_atendimento_whatsapp_integrations')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Erro ao deletar integração: ${error.message}`);
    }
  }

  /**
   * Deactivate all integrations
   */
  async deactivateAllIntegrations(): Promise<void> {
    const { error } = await this.supabase
      .from('mod_comercial_atendimento_whatsapp_integrations')
      .update({ is_active: false })
      .neq('id', '00000000-0000-0000-0000-000000000000'); // aplica em todas

    if (error) {
      throw new Error(`Erro ao desativar integrações: ${error.message}`);
    }
  }

  /**
   * ⚠️ DEPRECATED: migrou para LoggingService
   * Mantido por compatibilidade. Tolerante a variações de export:
   * - loggingService.logActivity(...)
   * - LoggingService.getInstance().logActivity(...)
   */
  async logActivity(log: {
    integration_id?: string;
    type: 'info' | 'success' | 'warning' | 'error';
    message: string;
    data?: unknown;
  }): Promise<void> {
    console.warn(
      '⚠️ SupabaseService.logActivity() DEPRECATED. Use LoggingService em vez disso.'
    );
    try {
      // import dinâmico evita dependência circular
      const mod: unknown = await import('./LoggingService');

      if (mod?.loggingService?.logActivity) {
        await mod.loggingService.logActivity(log);
        return;
      }

      if (mod?.LoggingService?.getInstance) {
        const inst = mod.LoggingService.getInstance();
        if (inst?.logActivity) {
          await inst.logActivity(log);
          return;
        }
      }

      console.warn('LoggingService não possui método logActivity — ignorando log.');
    } catch (e) {
      console.warn('LoggingService indisponível — ignorando log.', e);
    }
  }

  /**
   * Get recent logs
   */
  async getLogs(limit = 50): Promise<unknown[]> {
    const { data, error } = await this.supabase
      .from('whatsapp_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error(`Erro ao buscar logs: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Subscribe to real-time updates
   */
  subscribeToIntegrations(callback: (payload: unknown) => void) {
    return this.supabase
      .channel('whatsapp_integrations')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'whatsapp_integrations' },
        callback
      )
      .subscribe();
  }

  /**
   * Subscribe to real-time logs
   */
  subscribeToLogs(callback: (payload: unknown) => void) {
    return this.supabase
      .channel('whatsapp_logs')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'whatsapp_logs' },
        callback
      )
      .subscribe();
  }
}
