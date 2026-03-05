/**
 * Hook para gerenciar Negócios (CRM)
 * Convertido de negociosService.ts para padrão React hooks
 */

import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';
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

export function useNegocios() {
  const { companyId } = useCompanyScope();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const findByFunnel = useCallback(
    async (funnelId: string, specificCompanyId?: string): Promise<Negocio[]> => {
      console.log('🔍 useNegocios: Buscando negócios para funil:', funnelId);

      if (!funnelId || funnelId.trim() === '' || funnelId === 'all') {
        console.log('⚠️ Funil não selecionado, retornando array vazio');
        return [];
      }

      try {
        setLoading(true);
        let query = supabase
          .from(TABLES.DEALS)
          .select('*')
          .eq('funnel_id', funnelId);

        if (specificCompanyId) {
          query = query.eq('hub_company_id', specificCompanyId);
        } else if (companyId) {
          query = query.eq('hub_company_id', companyId);
        }

        const { data: negociosData, error: negociosError } = await query.order(
          'created_at',
          { ascending: false }
        );

        if (negociosError) throw negociosError;

        const negociosUnificados: Negocio[] = (negociosData || []).map(
          (negocio) => ({
            ...negocio,
            user_id: negocio.created_by,
            is_proposta: false,
            proposta_data: null,
            companies: null,
            assigned_user: null,
          })
        );

        setError(null);
        return negociosUnificados;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erro ao buscar negócios';
        setError(message);
        console.error('❌ Erro ao buscar negócios:', err);
        return [];
      } finally {
        setLoading(false);
      }
    },
    [companyId]
  );

  const create = useCallback(async (data: CreateNegocioData): Promise<Negocio | null> => {
    try {
      setLoading(true);
      const { data: negocioResult, error: negocioError } = await supabase
        .from(TABLES.DEALS)
        .insert([
          {
            title: data.title,
            description: data.description,
            value: data.value,
            stage: data.stage,
            priority: data.priority,
            funnel_id: data.funnel_id,
            hub_company_id: data.hub_company_id || companyId,
            assigned_to: data.assigned_to,
            created_by: data.created_by,
            estimated_close_date: data.estimated_close_date,
          },
        ])
        .select()
        .single();

      if (negocioError) throw negocioError;

      setError(null);
      return {
        ...negocioResult,
        user_id: negocioResult.created_by,
        is_proposta: false,
        proposta_data: data.proposta_data,
      } as Negocio;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao criar negócio';
      setError(message);
      console.error('❌ Erro ao criar negócio:', err);
      return null;
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  const update = useCallback(
    async (id: string, updates: UpdateNegocioData): Promise<Negocio | null> => {
      try {
        setLoading(true);
        const { data: negocioResult, error: negocioError } = await supabase
          .from(TABLES.DEALS)
          .update({
            title: updates.title,
            description: updates.description,
            value: updates.value,
            stage: updates.stage,
            priority: updates.priority,
            hub_company_id: updates.hub_company_id || companyId,
            assigned_to: updates.assigned_to,
            estimated_close_date: updates.estimated_close_date,
            actual_close_date: updates.actual_close_date,
          })
          .eq('id', id)
          .select()
          .single();

        if (negocioError) throw negocioError;

        setError(null);
        return {
          ...negocioResult,
          user_id: negocioResult.created_by,
          is_proposta: false,
          proposta_data: updates.proposta_data,
        } as Negocio;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erro ao atualizar negócio';
        setError(message);
        console.error('❌ Erro ao atualizar negócio:', err);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [companyId]
  );

  const delete_ = useCallback(async (id: string): Promise<boolean> => {
    try {
      setLoading(true);
      const { error: negocioError } = await supabase
        .from(TABLES.DEALS)
        .delete()
        .eq('id', id);

      if (negocioError) throw negocioError;

      setError(null);
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao deletar negócio';
      setError(message);
      console.error('❌ Erro ao deletar negócio:', err);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const findById = useCallback(async (id: string): Promise<Negocio | null> => {
    try {
      setLoading(true);
      const { data: negocioData, error: negocioError } = await supabase
        .from(TABLES.DEALS)
        .select(
          `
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
        `
        )
        .eq('id', id)
        .maybeSingle();

      if (negocioError) throw negocioError;

      if (negocioData) {
        return {
          ...negocioData,
          user_id: negocioData.created_by,
          is_proposta: false,
          proposta_data: null,
        } as Negocio;
      }

      return null;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao buscar negócio';
      setError(message);
      console.error('❌ Erro ao buscar negócio:', err);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    error,
    findByFunnel,
    create,
    update,
    delete: delete_,
    findById,
  };
}
