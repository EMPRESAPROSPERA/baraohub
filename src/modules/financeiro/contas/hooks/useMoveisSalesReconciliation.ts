/**
 * Conciliação Venda ↔ Parcelas (Barão dos Móveis).
 *
 * Lê a view somente-leitura `vw_mod_finance_moveis_reconciliation`, que compara
 * por orçamento: valor do pedido, valor do lançamento de venda (título),
 * total das parcelas e total recebido.
 *
 * Uso exclusivo da Barão dos Móveis — a view já filtra pela empresa.
 */
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { COMPANY_IDS } from '@/core/constants/companies';

export type ReconciliationStatus =
  | 'ok'
  | 'valor_divergente'
  | 'sem_parcelas'
  | 'sem_lancamento'
  | 'receita_duplicada';

export interface SalesReconciliationRow {
  quote_id: string;
  quote_number: string | null;
  quote_status: string | null;
  quote_amount: number;
  cash_entry_id: string | null;
  entry_date: string | null;
  entry_amount: number;
  entry_status: string | null;
  installments_count: number;
  installments_total: number;
  received_total: number;
  duplicated_entries: number;
  duplicated_amount: number;
  reconciliation_status: ReconciliationStatus;
}

export function useMoveisSalesReconciliation(companyId?: string | null) {
  const enabled = companyId === COMPANY_IDS.MOVEIS;

  return useQuery({
    queryKey: ['moveis-sales-reconciliation', companyId],
    enabled,
    queryFn: async (): Promise<SalesReconciliationRow[]> => {
      const { data, error } = await (supabase as any)
        .from('vw_mod_finance_moveis_reconciliation')
        .select('*')
        .order('entry_date', { ascending: false });

      if (error) throw error;

      return (data || []).map((row: any) => ({
        quote_id: row.quote_id,
        quote_number: row.quote_number,
        quote_status: row.quote_status,
        quote_amount: Number(row.quote_amount || 0),
        cash_entry_id: row.cash_entry_id,
        entry_date: row.entry_date,
        entry_amount: Number(row.entry_amount || 0),
        entry_status: row.entry_status,
        installments_count: Number(row.installments_count || 0),
        installments_total: Number(row.installments_total || 0),
        received_total: Number(row.received_total || 0),
        duplicated_entries: Number(row.duplicated_entries || 0),
        duplicated_amount: Number(row.duplicated_amount || 0),
        reconciliation_status: row.reconciliation_status as ReconciliationStatus,
      }));
    },
  });
}

/**
 * Mapa quote_id -> resumo de parcelas, usado para exibir "X/Y parcelas recebidas"
 * ao lado do lançamento de venda na aba Lançamentos.
 */
export function useMoveisInstallmentSummary(companyId?: string | null) {
  const { data } = useMoveisSalesReconciliation(companyId);

  const map: Record<
    string,
    { count: number; total: number; received: number }
  > = {};

  (data || []).forEach((row) => {
    if (row.installments_count > 0) {
      map[row.quote_id] = {
        count: row.installments_count,
        total: row.installments_total,
        received: row.received_total,
      };
    }
  });

  return map;
}
