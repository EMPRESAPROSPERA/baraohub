/**
 * Serviço para gerenciamento de negócios
 * Implementa operações específicas do módulo CRM
 */

import { BaseApiService } from './BaseApiService';
import { supabase } from '@/integrations/supabase/client';
import type { ApiResponse, BaseFilters } from "@/core/types/shared";
import type { Negocio } from '@/modules/comercial/crm/nicho/madereira/hooks/useNegocios';

export interface NegocioFilters extends BaseFilters {
  funnel_id?: string;
  stage?: string;
  assigned_to?: string;
  priority?: string;
  value_min?: number;
  value_max?: number;
}

export class NegocioService extends BaseApiService {
  constructor() {
    super('negocios');
  }

  /**
   * Busca todos os negócios com relacionamentos
   */
  async findAll(filters?: NegocioFilters): Promise<ApiResponse<Negocio[]>> {
    try {
      let query = this.createQuery().select(`
        *,
        companies (*),
        assigned_user:profiles!negocios_assigned_to_fkey (
          id,
          first_name,
          last_name,
          email
        ),
        funnel:funnels (
          id,
          name,
          type
        )
      `);

      // Filtros específicos de negócios
      if (filters?.search) {
        query = query.or(`title.ilike.%${filters.search}%,companies.name.ilike.%${filters.search}%`);
      }

      if (filters?.status) {
        query = query.eq('stage', filters.status);
      }

      if (filters?.funnel_id) {
        query = query.eq('funnel_id', filters.funnel_id);
      }

      if (filters?.stage) {
        query = query.eq('stage', filters.stage);
      }

      if (filters?.assigned_to) {
        query = query.eq('assigned_to', filters.assigned_to);
      }

      if (filters?.priority) {
        query = query.eq('priority', filters.priority);
      }

      if (filters?.value_min) {
        query = query.gte('value', filters.value_min);
      }

      if (filters?.value_max) {
        query = query.lte('value', filters.value_max);
      }

      if (filters?.dateFrom) {
        query = query.gte('created_at', filters.dateFrom);
      }

      if (filters?.dateTo) {
        query = query.lte('created_at', filters.dateTo);
      }

      query = query.order('created_at', { ascending: false });

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching negocios:', error);
        return { success: false, error: error.message };
      }

      return { success: true, data };
    } catch (error) {
      console.error('Unexpected error in negocios findAll:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Erro desconhecido' 
      };
    }
  }

  /**
   * Busca negócios por stage
   */
  async findByStage(stage: string): Promise<ApiResponse<Negocio[]>> {
    return this.findAll({ stage });
  }

  /**
   * Busca negócios por funil  
   */
  async findByFunnel(funnelId: string): Promise<ApiResponse<Negocio[]>> {
    return this.findAll({ funnel_id: funnelId });
  }

  /**
   * Busca negócios do usuário atual
   */
  async findMyNegocios(): Promise<ApiResponse<Negocio[]>> {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) {
        return { success: false, error: 'Usuário não autenticado' };
      }

      return this.findAll({ assigned_to: user.user.id });
    } catch (error) {
      console.error('Error fetching my negocios:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Erro desconhecido' 
      };
    }
  }

  /**
   * Atualiza stage de um negócio
   */
  async updateStage(id: string, newStage: string): Promise<ApiResponse<Negocio>> {
    return this.update(id, { stage: newStage });
  }

  /**
   * Atribui negócio a um usuário
   */
  async assignToUser(id: string, userId: string): Promise<ApiResponse<Negocio>> {
    return this.update(id, { assigned_to: userId });
  }

  /**
   * Obtém estatísticas simples de negócios (implementação básica)
   */
  async getStats(): Promise<ApiResponse<{
    total: number;
    won: number;
    lost: number;
    active: number;
    totalValue: number;
  }>> {
    try {
      // Implementação simplificada usando queries básicas
      const allNegocios = await this.findAll();
      
      if (!allNegocios.success || !allNegocios.data) {
        return { success: false, error: 'Erro ao buscar negócios' };
      }

      const negocios = allNegocios.data;
      const stats = {
        total: negocios.length,
        won: negocios.filter(n => {
          const stage = typeof n.stage === 'string' ? n.stage : (n.stage as unknown)?.id || (n.stage as unknown)?.name || '';
          return stage === 'won';
        }).length,
        lost: negocios.filter(n => {
          const stage = typeof n.stage === 'string' ? n.stage : (n.stage as unknown)?.id || (n.stage as unknown)?.name || '';
          return stage === 'lost';
        }).length,
        active: negocios.filter(n => {
          const stage = typeof n.stage === 'string' ? n.stage : (n.stage as unknown)?.id || (n.stage as unknown)?.name || '';
          return !['won', 'lost'].includes(stage);
        }).length,
        totalValue: negocios.reduce((sum, n) => sum + (n.value || 0), 0)
      };

      return { success: true, data: stats };
    } catch (error) {
      console.error('Unexpected error in negocios getStats:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Erro desconhecido' 
      };
    }
  }
}

// Singleton instance
export const negocioService = new NegocioService();