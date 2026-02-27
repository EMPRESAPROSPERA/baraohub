/**
 * Serviço de Negócios - Adaptado para padrão hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

export interface Negocio {
  id: string;
  title: string;
  description?: string;
  value?: number;
  stage?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  funnel_id: string;
  hub_company_id?: string;
  assigned_to?: string;
  created_by?: string;
  estimated_close_date?: string;
  actual_close_date?: string;
  created_at?: string;
  updated_at?: string;
  user_id?: string;
  is_proposta?: boolean;
  proposta_data?: unknown;
  companies?: {
    id: string;
    name: string;
    email?: string;
    phone?: string;
    document?: string;
    type?: string;
    status?: string;
    tags?: string[];
  };
  assigned_user?: {
    id: string;
    first_name?: string;
    last_name?: string;
    email?: string;
  };
}

export interface CreateNegocioData {
  title: string;
  description?: string;
  value?: number;
  stage?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  funnel_id: string;
  hub_company_id?: string;
  assigned_to: string;
  created_by: string;
  estimated_close_date?: string;
  tipo_pessoa?: 'fisica' | 'juridica';
  proposta_data?: unknown;
}

export interface UpdateNegocioData {
  title?: string;
  description?: string;
  value?: number;
  stage?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  hub_company_id?: string;
  assigned_to?: string;
  estimated_close_date?: string;
  actual_close_date?: string;
  proposta_data?: unknown;
}

export class NegociosService {
  /**
   * Busca negócios por funil com filtro de hub_company_id
   */
  static async findByFunnel(funnelId: string, companyId?: string): Promise<Negocio[]> {
    console.log('🔍 NegociosService: Buscando negócios para funil:', funnelId, 'empresa:', companyId);
    
    if (!funnelId || funnelId.trim() === '' || funnelId === 'all') {
      console.log('⚠️ Funil não selecionado, retornando array vazio');
      return [];
    }

    try {
      let query = supabase
        .from(TABLES.DEALS)
        .select('*')
        .eq('funnel_id', funnelId);

      // Aplicar filtro de empresa se fornecido
      if (companyId) {
        query = query.eq('hub_company_id', companyId);
      }

      const { data: negociosData, error: negociosError } = await query
        .order('created_at', { ascending: false });

      if (negociosError) {
        console.error('❌ Erro ao buscar negócios:', negociosError);
        throw negociosError;
      }

      console.log('📊 Negócios encontrados:', negociosData?.length || 0);

      // Mapear para formato Negocio
      const negociosUnificados: Negocio[] = (negociosData || []).map(negocio => ({
        ...negocio,
        user_id: negocio.created_by,
        is_proposta: false,
        proposta_data: null,
        companies: null,
        assigned_user: null
      } as Negocio));

      console.log('✅ Total de negócios unificados:', negociosUnificados.length);
      
      return negociosUnificados;

    } catch (error) {
      console.error('❌ Erro ao buscar negócios unificados:', error);
      return [];
    }
  }

  /**
   * Cria negócio com hub_company_id
   */
  static async create(data: CreateNegocioData): Promise<Negocio> {
    console.log('🚀 NegociosService: Criando negócio:', data);
    
    const { data: negocioResult, error: negocioError } = await supabase
      .from(TABLES.DEALS)
      .insert([{
        title: data.title,
        description: data.description,
        value: data.value,
        stage: data.stage,
        priority: data.priority,
        funnel_id: data.funnel_id,
        hub_company_id: data.hub_company_id, // Usar hub_company_id para compatibilidade
        assigned_to: data.assigned_to,
        created_by: data.created_by,
        estimated_close_date: data.estimated_close_date
      }])
      .select()
      .single();

    if (negocioError) {
      console.error('❌ Erro ao criar negócio:', negocioError);
      throw negocioError;
    }

    console.log('✅ Negócio criado:', negocioResult);

    return {
      ...negocioResult,
      user_id: negocioResult.created_by,
      is_proposta: false,
      proposta_data: data.proposta_data
    } as Negocio;
  }

  /**
   * Atualiza negócio
   */
  static async update(id: string, updates: UpdateNegocioData): Promise<Negocio> {
    console.log('🔄 NegociosService: Atualizando negócio:', id, updates);
    
    const { data: negocioResult, error: negocioError } = await supabase
      .from(TABLES.DEALS)
      .update({
        title: updates.title,
        description: updates.description,
        value: updates.value,
        stage: updates.stage,
        priority: updates.priority,
        hub_company_id: updates.hub_company_id, // Usar hub_company_id para compatibilidade
        assigned_to: updates.assigned_to,
        estimated_close_date: updates.estimated_close_date,
        actual_close_date: updates.actual_close_date
      })
      .eq('id', id)
      .select()
      .single();

    if (negocioError) {
      console.error('❌ Erro ao atualizar negócio:', negocioError);
      throw negocioError;
    }

    return {
      ...negocioResult,
      user_id: negocioResult.created_by,
      is_proposta: false,
      proposta_data: updates.proposta_data
    } as Negocio;
  }

  /**
   * Deleta negócio
   */
  static async delete(id: string): Promise<void> {
    console.log('🗑️ NegociosService: Deletando negócio:', id);
    
    const { error: negocioError } = await supabase
      .from(TABLES.DEALS)
      .delete()
      .eq('id', id);

    if (negocioError) {
      console.error('❌ Erro ao deletar negócio:', negocioError);
      throw negocioError;
    }

    console.log('✅ Negócio deletado:', id);
  }

  /**
   * Deleta negócios em lote
   */
  static async bulkDelete(ids: string[]): Promise<void> {
    console.log('🗑️ NegociosService: Deletando negócios em lote:', ids);
    
    const { error: negocioError } = await supabase
      .from(TABLES.DEALS)
      .delete()
      .in('id', ids);

    if (negocioError) {
      console.error('❌ Erro ao deletar negócios:', negocioError);
      throw negocioError;
    }

    console.log('✅ Total deletados:', ids.length);
  }

  /**
   * Busca negócio por ID
   */
  static async findById(id: string): Promise<Negocio | null> {
    console.log('🔍 NegociosService: Buscando negócio por ID:', id);

    try {
      const { data: negocioData, error: negocioError } = await supabase
        .from(TABLES.DEALS)
        .select(`
          *,
          companies:${TABLES.COMPANIES}!negocios_hub_company_id_fkey (
            id,
            trade_name,
            legal_name,
            cnpj
          ),
          assigned_user:core_profiles!negocios_assigned_to_fkey (
            id,
            first_name,
            last_name,
            email
          )
        `)
        .eq('id', id)
        .maybeSingle();

      if (negocioError) {
        console.error('❌ Erro ao buscar negócio:', negocioError);
        throw negocioError;
      }

      if (negocioData) {
        return {
          ...negocioData,
          user_id: negocioData.created_by,
          is_proposta: false,
          proposta_data: null
        } as Negocio;
      }

      console.log('⚠️ Negócio não encontrado para ID:', id);
      return null;

    } catch (error) {
      console.error('❌ Erro ao buscar negócio unificado:', error);
      throw error;
    }
  }
}

