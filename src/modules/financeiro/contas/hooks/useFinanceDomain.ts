import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";

export interface FinanceAccountType {
  id: string;
  code: string;
  label: string;
}

export interface FinanceTransactionStatus {
  id: string;
  code: string;
  label: string;
  color: string;
  is_final: boolean;
}

export const useFinanceAccountTypes = () => {
  return useQuery({
    queryKey: ['finance-account-types'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(TABLES.FINANCE_ACCOUNT_TYPES)
        .select('*')
        .order('label', { ascending: true });
      
      if (error) throw error;
      return data as FinanceAccountType[];
    },
    staleTime: 1000 * 60 * 60,
  });
};

export const useFinanceTransactionStatuses = () => {
  return useQuery({
    queryKey: ['finance-transaction-statuses'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(TABLES.FINANCE_TRANSACTION_STATUSES)
        .select('*')
        .order('label', { ascending: true });
      
      if (error) throw error;
      return data as FinanceTransactionStatus[];
    },
    staleTime: 1000 * 60 * 60,
  });
};
