
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';

export interface DREData {
  month: string;
  receita_bruta: number;
  custos_diretos: number;
  lucro_bruto: number;
  despesas_operacionais: number;
  lucro_liquido: number;
}

export interface CashFlowData {
  month: string;
  entradas: number;
  saidas: number;
  saldo_mensal: number;
  saldo_acumulado: number;
}

export interface CostCenterData {
  centro_custo: string;
  month: string;
  receitas: number;
  despesas: number;
  resultado: number;
}

export const useDREReports = (startDate?: string, endDate?: string) => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['dre-reports', user?.id, startDate, endDate],
    queryFn: async (): Promise<DREData[]> => {
      if (!user) throw new Error('User not authenticated');

      let query = supabase
        .from('view_dre_monthly')
        .select('*')
        .eq('user_id', user.id)
        .order('month', { ascending: false });

      if (startDate) {
        query = query.gte('month', startDate);
      }
      if (endDate) {
        query = query.lte('month', endDate);
      }

      const { data, error } = await query;
      if (error) throw error;

      return data.map(row => ({
        month: new Date(row.month).toLocaleDateString('pt-BR', { 
          year: 'numeric', 
          month: 'long' 
        }),
        receita_bruta: Number(row.receita_bruta) || 0,
        custos_diretos: Number(row.custos_diretos) || 0,
        lucro_bruto: Number(row.lucro_bruto) || 0,
        despesas_operacionais: Number(row.despesas_operacionais) || 0,
        lucro_liquido: Number(row.lucro_liquido) || 0,
      }));
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    enabled: !!user,
  });
};

export const useCashFlowReports = (startDate?: string, endDate?: string) => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['cash-flow-reports', user?.id, startDate, endDate],
    queryFn: async (): Promise<CashFlowData[]> => {
      if (!user) throw new Error('User not authenticated');

      let query = supabase
        .from('view_cash_flow')
        .select('*')
        .eq('user_id', user.id)
        .order('month', { ascending: true });

      if (startDate) {
        query = query.gte('month', startDate);
      }
      if (endDate) {
        query = query.lte('month', endDate);
      }

      const { data, error } = await query;
      if (error) throw error;

      return data.map(row => ({
        month: new Date(row.month).toLocaleDateString('pt-BR', { 
          year: 'numeric', 
          month: 'short' 
        }),
        entradas: Number(row.entradas) || 0,
        saidas: Number(row.saidas) || 0,
        saldo_mensal: Number(row.saldo_mensal) || 0,
        saldo_acumulado: Number(row.saldo_acumulado) || 0,
      }));
    },
    staleTime: 1000 * 60 * 5,
    enabled: !!user,
  });
};

export const useCostCenterAnalysis = (startDate?: string, endDate?: string) => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['cost-center-analysis', user?.id, startDate, endDate],
    queryFn: async (): Promise<CostCenterData[]> => {
      if (!user) throw new Error('User not authenticated');

      let query = supabase
        .from('view_cost_center_analysis')
        .select('*')
        .eq('user_id', user.id)
        .order('month', { ascending: false });

      if (startDate) {
        query = query.gte('month', startDate);
      }
      if (endDate) {
        query = query.lte('month', endDate);
      }

      const { data, error } = await query;
      if (error) throw error;

      return data.map(row => ({
        centro_custo: row.centro_custo || 'Sem Centro de Custo',
        month: new Date(row.month).toLocaleDateString('pt-BR', { 
          year: 'numeric', 
          month: 'short' 
        }),
        receitas: Number(row.receitas) || 0,
        despesas: Number(row.despesas) || 0,
        resultado: Number(row.resultado) || 0,
      }));
    },
    staleTime: 1000 * 60 * 5,
    enabled: !!user,
  });
};
