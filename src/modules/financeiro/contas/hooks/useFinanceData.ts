/**
 * useFinanceData Hook
 * Centralized hook for all financial data queries
 *
 * Suporta dois modos:
 * - API Backend (quando VITE_API_URL configurada)
 * - Supabase direto (fallback quando backend não disponível)
 */

import { useQuery } from '@tanstack/react-query';
import { useCallback } from 'react';
import { api, HAS_BACKEND } from '@/services/api';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';
import type {
  ChartOfAccount,
  CostCenter,
  PaymentMethod,
  BankAccount,
  PaymentRule,
  CardBrand,
  PaymentConfig,
  Supplier,
  CashEntry
} from '../types/finance';

const REFETCH_INTERVAL = 30000;
const CASH_ENTRIES_INTERVAL = 10000;

interface UseFinanceDataOptions {
  enabled?: boolean;
}

/**
 * Fetch all chart of accounts (plano de contas)
 */
export const useChartOfAccounts = (companyId: string | null, options?: UseFinanceDataOptions) => {
  return useQuery<ChartOfAccount[]>({
    queryKey: ['chart-of-accounts', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      try {
        if (HAS_BACKEND) {
          const { data } = await api.get('/finance/chart-accounts');
          return data || [];
        }
        const { data, error } = await supabase
          .from('vw_mod_finance_chart_of_accounts')
          .select('*')
          .eq('hub_company_id', companyId)
          .order('code');
        if (error) throw error;
        return data || [];
      } catch (error) {
        console.error('[Financeiro] ❌ Erro ao buscar plano de contas:', error);
        return [];
      }
    },
    enabled: !!companyId && (options?.enabled !== false),
    staleTime: 0,
    refetchInterval: REFETCH_INTERVAL,
    refetchOnWindowFocus: true
  });
};

/**
 * Fetch all cost centers (centros de custo)
 */
export const useCostCenters = (companyId: string | null, options?: UseFinanceDataOptions) => {
  return useQuery<CostCenter[]>({
    queryKey: ['cost-centers', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      try {
        if (HAS_BACKEND) {
          const { data } = await api.get('/finance/cost-centers');
          return data || [];
        }
        const { data, error } = await supabase
          .from('vw_mod_finance_cost_centers')
          .select('*')
          .eq('hub_company_id', companyId)
          .order('name');
        if (error) throw error;
        return data || [];
      } catch (error) {
        console.error('[Financeiro] ❌ Erro ao buscar centros de custo:', error);
        return [];
      }
    },
    enabled: !!companyId && (options?.enabled !== false),
    staleTime: 0,
    refetchInterval: REFETCH_INTERVAL,
    refetchOnWindowFocus: true
  });
};

/**
 * Fetch all payment methods (formas de pagamento)
 */
export const usePaymentMethods = (companyId: string | null, options?: UseFinanceDataOptions) => {
  return useQuery<PaymentMethod[]>({
    queryKey: ['payment-methods', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      try {
        if (HAS_BACKEND) {
          const { data } = await api.get('/finance/payment-methods');
          return data || [];
        }
        const { data, error } = await supabase
          .from('vw_mod_finance_payment_methods')
          .select('*')
          .eq('hub_company_id', companyId)
          .order('name');
        if (error) throw error;
        return data || [];
      } catch (error) {
        console.error('[Financeiro] ❌ Erro ao buscar métodos de pagamento:', error);
        return [];
      }
    },
    enabled: !!companyId && (options?.enabled !== false),
    staleTime: 0,
    refetchInterval: REFETCH_INTERVAL,
    refetchOnWindowFocus: true
  });
};

/**
 * Fetch all bank accounts (contas bancárias)
 */
export const useBankAccounts = (companyId: string | null, options?: UseFinanceDataOptions) => {
  return useQuery<BankAccount[]>({
    queryKey: ['bank-accounts', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      try {
        if (HAS_BACKEND) {
          const { data } = await api.get('/finance/bank-accounts');
          return data || [];
        }
        const { data, error } = await supabase
          .from('vw_mod_finance_bank_accounts')
          .select('*')
          .eq('hub_company_id', companyId)
          .order('bank_name');
        if (error) throw error;
        return data || [];
      } catch (error) {
        console.error('[Financeiro] ❌ Erro ao buscar contas bancárias:', error);
        return [];
      }
    },
    enabled: !!companyId && (options?.enabled !== false),
    staleTime: 0,
    refetchInterval: REFETCH_INTERVAL,
    refetchOnWindowFocus: true
  });
};

/**
 * Fetch all payment rules (regras de pagamento)
 */
export const usePaymentRules = (companyId: string | null, options?: UseFinanceDataOptions) => {
  return useQuery<PaymentRule[]>({
    queryKey: ['payment-rules', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      try {
        if (HAS_BACKEND) {
          const { data } = await api.get('/finance/payment-rules');
          return data || [];
        }
        const { data, error } = await supabase
          .from('vw_mod_finance_payment_rules')
          .select('*')
          .eq('hub_company_id', companyId)
          .order('name');
        if (error) throw error;
        return data || [];
      } catch (error) {
        console.error('[Financeiro] ❌ Erro ao buscar regras de pagamento:', error);
        return [];
      }
    },
    enabled: !!companyId && (options?.enabled !== false),
    staleTime: 0,
    refetchInterval: REFETCH_INTERVAL,
    refetchOnWindowFocus: true
  });
};

/**
 * Fetch all card brands (marcas de cartão)
 */
export const useCardBrands = (companyId: string | null, options?: UseFinanceDataOptions) => {
  return useQuery<CardBrand[]>({
    queryKey: ['card-brands', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      try {
        if (HAS_BACKEND) {
          const { data } = await api.get('/finance/card-brands');
          return data || [];
        }
        const { data, error } = await supabase
          .from('vw_mod_finance_card_brands')
          .select('*')
          .order('name');
        if (error) throw error;
        return data || [];
      } catch (error) {
        console.error('[Financeiro] ❌ Erro ao buscar marcas de cartão:', error);
        return [];
      }
    },
    enabled: !!companyId && (options?.enabled !== false),
    staleTime: 0
  });
};

/**
 * Fetch payment configurations (configurações de pagamento)
 */
export const usePaymentConfigs = (companyId: string | null, options?: UseFinanceDataOptions) => {
  return useQuery<PaymentConfig[]>({
    queryKey: ['payment-configs', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      try {
        if (HAS_BACKEND) {
          const { data } = await api.get('/finance/payment-configurations');
          return data || [];
        }
        const { data, error } = await supabase
          .from('vw_mod_finance_payment_configurations')
          .select('*')
          .eq('hub_company_id', companyId);
        if (error) throw error;
        return data || [];
      } catch (error) {
        console.error('[Financeiro] ❌ Erro ao buscar configurações de pagamento:', error);
        return [];
      }
    },
    enabled: !!companyId && (options?.enabled !== false),
    staleTime: 0
  });
};

/**
 * Fetch suppliers (fornecedores)
 */
export const useSuppliers = (
  companyId: string | null,
  sisterCompanyIds: string[],
  options?: UseFinanceDataOptions
) => {
  return useQuery<Supplier[]>({
    queryKey: ['suppliers', companyId, sisterCompanyIds],
    queryFn: async () => {
      if (!companyId) return [];
      try {
        const { data, error } = await supabase
          .from(TABLES.SUPPLIERS)
          .select('*')
          .in('hub_company_id', sisterCompanyIds.length > 0 ? sisterCompanyIds : [companyId])
          .order('name');

        if (error) throw error;
        return data || [];
      } catch (error) {
        console.error('[Financeiro] ❌ Erro ao buscar fornecedores:', error);
        return [];
      }
    },
    enabled: !!companyId && (options?.enabled !== false),
    staleTime: 0,
    refetchInterval: REFETCH_INTERVAL,
    refetchOnWindowFocus: true
  });
};

/**
 * Fetch cash entries (lançamentos de caixa)
 */
export const useCashEntries = (companyId: string | null, options?: UseFinanceDataOptions) => {
  return useQuery<CashEntry[]>({
    queryKey: ['cash-entries', companyId],
    queryFn: async () => {
      if (!companyId) {
        console.warn('[Financeiro] ⚠️ effectiveCompanyId está vazio!');
        return [];
      }

      try {
        if (HAS_BACKEND) {
          const { data } = await api.get('/finance/transactions');
          return Array.isArray(data) ? data : (data?.data || []);
        }
        const { data, error } = await supabase
          .from('vw_mod_finance_transactions')
          .select('*')
          .eq('hub_company_id', companyId)
          .order('date', { ascending: false })
          .limit(500);
        if (error) throw error;
        return data || [];
      } catch (error) {
        console.error('[Financeiro] ❌ Erro ao buscar lançamentos de caixa:', error);
        return [];
      }
    },
    enabled: !!companyId && (options?.enabled !== false),
    staleTime: 0,
    gcTime: 0,
    refetchInterval: CASH_ENTRIES_INTERVAL,
    refetchOnWindowFocus: true,
    retry: 2,
    retryDelay: 1000
  });
};

/**
 * Fetch sister companies (empresas irmãs do mesmo grupo)
 */
export const useSisterCompanies = (companyId: string | null, options?: UseFinanceDataOptions) => {
  return useQuery<string[]>({
    queryKey: ['sister-companies', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      return [companyId];
    },
    enabled: !!companyId && (options?.enabled !== false),
    staleTime: 5 * 60 * 1000
  });
};

/**
 * Composite hook that fetches all financial data at once
 */
export const useAllFinanceData = (companyId: string | null) => {
  const chartOfAccounts = useChartOfAccounts(companyId);
  const costCenters = useCostCenters(companyId);
  const paymentMethods = usePaymentMethods(companyId);
  const bankAccounts = useBankAccounts(companyId);
  const paymentRules = usePaymentRules(companyId);
  const cardBrands = useCardBrands(companyId);
  const paymentConfigs = usePaymentConfigs(companyId);
  const suppliers = useSuppliers(companyId, []);
  const sisterCompanies = useSisterCompanies(companyId);
  const cashEntries = useCashEntries(companyId);

  const isLoading =
    chartOfAccounts.isLoading ||
    costCenters.isLoading ||
    paymentMethods.isLoading ||
    bankAccounts.isLoading ||
    paymentRules.isLoading ||
    cardBrands.isLoading ||
    paymentConfigs.isLoading ||
    suppliers.isLoading ||
    sisterCompanies.isLoading ||
    cashEntries.isLoading;

  const isError =
    chartOfAccounts.isError ||
    costCenters.isError ||
    paymentMethods.isError ||
    bankAccounts.isError ||
    paymentRules.isError ||
    cardBrands.isError ||
    paymentConfigs.isError ||
    suppliers.isError ||
    sisterCompanies.isError ||
    cashEntries.isError;

  return {
    chartOfAccounts: chartOfAccounts.data || [],
    costCenters: costCenters.data || [],
    paymentMethods: paymentMethods.data || [],
    bankAccounts: bankAccounts.data || [],
    paymentRules: paymentRules.data || [],
    cardBrands: cardBrands.data || [],
    paymentConfigs: paymentConfigs.data || [],
    suppliers: suppliers.data || [],
    sisterCompanyIds: sisterCompanies.data || [],
    cashEntries: cashEntries.data || [],
    isLoading,
    isError,
    cashEntriesLoading: cashEntries.isLoading,
    cashEntriesError: cashEntries.error
  };
};
