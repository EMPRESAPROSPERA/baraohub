/**
 * useFinanceMutations Hook
 * Centralized hook for all financial data mutations
 *
 * Suporta dois modos:
 * - API Backend (quando VITE_API_URL configurada)
 * - Supabase direto (fallback quando backend não disponível)
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/core/ui/hooks/useToast';
import { api, HAS_BACKEND } from '@/services/api';
import { supabase } from '@/integrations/supabase/client';
import type { CashEntryForm, BankAccountForm, PaymentRule, PaymentConfig } from '../types/finance';

interface UseFinanceMutationsParams {
  companyId: string | null;
  paymentRules: PaymentRule[];
  paymentConfigs: PaymentConfig[];
}

const nullableUuid = (value?: string | null) => {
  const trimmed = typeof value === 'string' ? value.trim() : value;
  return trimmed ? trimmed : null;
};

export const useFinanceMutations = ({
  companyId,
  paymentRules,
  paymentConfigs
}: UseFinanceMutationsParams) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // ========== CREATE CASH ENTRY ==========
  const createCashEntryMutation = useMutation({
    mutationFn: async (data: CashEntryForm) => {
      if (!companyId) throw new Error('Empresa não selecionada');

      const rule = paymentRules.find(r => r.id === data.payment_rule_id);
      const installments = rule?.installments || 1;
      const intervalDays = rule?.days_interval || 30;

      const config = paymentConfigs.find((c: any) =>
        c.payment_method_id === data.payment_method_id &&
        c.payment_rule_id === data.payment_rule_id &&
        (c.card_brand_id === data.card_brand_id || (!c.card_brand_id && !data.card_brand_id))
      );

      const interestRate = config?.interest_rate || 0;
      const anticipationRate = config?.anticipation_rate || 0;
      const allocation = config?.interest_allocation || 'internal';

      let totalAmount = data.amount;
      if (allocation === 'customer' && interestRate > 0) {
        totalAmount = totalAmount * (1 + interestRate / 100);
      }

      const installmentAmount = totalAmount / installments;
      const operatorFeeAmount = (data.amount * interestRate) / 100;
      const anticipationFeeAmount = (data.amount * anticipationRate) / 100;

      const entries = [];

      for (let i = 0; i < installments; i++) {
        const paymentDate = data.payment_date ? new Date(data.payment_date) : new Date(data.date);
        paymentDate.setDate(paymentDate.getDate() + i * intervalDays);

        const description =
          installments > 1
            ? `${data.description || 'Sem descrição'} - Parcela ${i + 1}/${installments}`
            : data.description || 'Sem descrição';

        entries.push({
          type: data.type === 'in' ? 'receita' : 'despesa',
          chart_account_id: nullableUuid(data.chart_account_id),
          cost_center_id: nullableUuid(data.cost_center_id),
          bank_account_id: nullableUuid(data.bank_account_id),
          payment_method_id: nullableUuid(data.payment_method_id),
          payment_rule_id: nullableUuid(data.payment_rule_id),
          amount: installmentAmount,
          description,
          account: description,
          date: data.date,
          payment_date: paymentDate.toISOString().split('T')[0],
          status: data.status,
          document_number: data.document_number,
          customer_supplier_id: nullableUuid(data.customer_supplier_id),
          // NOTE: card_brand_id, installment_index e total_installments NÃO existem
          // em vw_mod_finance_transactions. card_brand_id é usado apenas para resolver
          // a configuração de juros acima.
        });
      }

      if (HAS_BACKEND) {
        const { data: result } = await api.post('/finance/transactions', { entries });
        return result;
      }

      // Fallback Supabase: insert entries directly
      const inserts = entries.map(e => ({
        ...e,
        hub_company_id: companyId,
      }));

      const { data: result, error } = await supabase
        .schema('mod_finance')
        .from('cash_entries')
        .insert(inserts)
        .select();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      toast({ title: 'Lançamento criado', description: 'A movimentação foi registrada com sucesso.' });
      queryClient.invalidateQueries({ queryKey: ['cash-entries', companyId] });
    },
    onError: (error: unknown) => {
      toast({ title: 'Erro ao criar lançamento', description: (error as any).message || 'Erro desconhecido', variant: 'destructive' });
    }
  });

  // ========== UPDATE CASH ENTRY ==========
  const updateCashEntryMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: CashEntryForm }) => {
      if (!companyId) throw new Error('Empresa não selecionada');

      const validData = {
        type: data.type === 'in' ? 'receita' : 'despesa',
        chart_account_id: nullableUuid(data.chart_account_id),
        cost_center_id: nullableUuid(data.cost_center_id),
        bank_account_id: nullableUuid(data.bank_account_id),
        payment_method_id: nullableUuid(data.payment_method_id),
        payment_rule_id: nullableUuid(data.payment_rule_id),
        amount: data.amount,
        description: data.description,
        date: data.date,
        payment_date: data.payment_date,
        status: data.status,
        document_number: data.document_number,
        customer_supplier_id: nullableUuid(data.customer_supplier_id),
        // card_brand_id removido: não existe na view vw_mod_finance_transactions
      };

      try {
        if (HAS_BACKEND) {
          const { data: result } = await api.put(`/finance/transactions/${id}`, validData);
          return result;
        }

        const { data: result, error } = await supabase
          .schema('mod_finance')
          .from('cash_entries')
          .update(validData)
          .eq('id', id)
          .select()
          .single();

        if (error) throw error;
        return result;
      } catch (error) {
        console.error('[Financeiro] ❌ Erro ao atualizar lançamento:', error);
        throw error;
      }
    },
    onSuccess: () => {
      toast({ title: 'Lançamento atualizado', description: 'As alterações foram salvas com sucesso.' });
      queryClient.invalidateQueries({ queryKey: ['cash-entries', companyId] });
    },
    onError: (error: unknown) => {
      toast({ title: 'Erro ao atualizar lançamento', description: (error as any).message || 'Erro desconhecido', variant: 'destructive' });
    }
  });

  // ========== DELETE CASH ENTRY ==========
  const deleteCashEntryMutation = useMutation({
    mutationFn: async (id: string) => {
      try {
        if (HAS_BACKEND) {
          const { data } = await api.delete(`/finance/transactions/${id}`);
          return data;
        }

        const { error } = await supabase
          .schema('mod_finance')
          .from('cash_entries')
          .delete()
          .eq('id', id);

        if (error) throw error;
        return { success: true };
      } catch (error) {
        console.error('[Financeiro] ❌ Erro ao excluir lançamento:', error);
        throw error;
      }
    },
    onSuccess: () => {
      toast({ title: 'Lançamento excluído', description: 'O lançamento foi excluído com sucesso.' });
      queryClient.invalidateQueries({ queryKey: ['cash-entries', companyId] });
    },
    onError: (error: unknown) => {
      toast({ title: 'Erro ao excluir lançamento', description: (error as any).message || 'Erro desconhecido', variant: 'destructive' });
    }
  });

  // ========== SETTLE CASH ENTRY ==========
  const settleCashEntryMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!companyId) throw new Error('Empresa não selecionada');

      const today = new Date();
      const todayDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

      try {
        if (HAS_BACKEND) {
          const { data } = await api.put(`/finance/transactions/${id}`, { status: 'pago', payment_date: todayDate });
          return data;
        }

        const { data, error } = await supabase
          .schema('mod_finance')
          .from('cash_entries')
          .update({ status: 'pago', payment_date: todayDate })
          .eq('id', id)
          .select()
          .single();

        if (error) throw error;
        return data;
      } catch (error) {
        console.error('[Financeiro] ❌ Erro ao dar baixa no lançamento:', error);
        throw error;
      }
    },
    onSuccess: () => {
      toast({ title: 'Baixa realizada', description: 'O lançamento foi marcado como pago com sucesso.' });
      queryClient.invalidateQueries({ queryKey: ['cash-entries', companyId] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-metrics'] });
    },
    onError: (error: unknown) => {
      toast({ title: 'Erro ao dar baixa', description: (error as any).message || 'Erro desconhecido', variant: 'destructive' });
    }
  });

  // ========== CREATE BANK ACCOUNT ==========
  const createBankAccountMutation = useMutation({
    mutationFn: async (data: BankAccountForm) => {
      try {
        if (HAS_BACKEND) {
          const { data: result } = await api.post('/finance/bank-accounts', data);
          return result;
        }

        const { data: result, error } = await supabase
          .schema('mod_finance')
          .from('bank_accounts')
          .insert({ ...data, hub_company_id: companyId })
          .select()
          .single();

        if (error) throw error;
        return result;
      } catch (error) {
        console.error('[Financeiro] ❌ Erro ao criar conta bancária:', error);
        throw error;
      }
    },
    onSuccess: () => {
      toast({ title: 'Conta bancária criada', description: 'A nova conta foi registrada com sucesso.' });
      queryClient.invalidateQueries({ queryKey: ['bank-accounts', companyId] });
    },
    onError: (error: unknown) => {
      toast({ title: 'Erro ao criar conta bancária', description: (error as any).message || 'Erro desconhecido', variant: 'destructive' });
    }
  });

  // ========== RESET FINANCIAL DATA ==========
  const resetFinancialDataMutation = useMutation({
    mutationFn: async () => {
      if (!companyId) throw new Error('Empresa não selecionada');
      console.log('[Financeiro] 🗑️ ZERANDO FINANCEIRO PARA:', companyId);

      try {
        if (HAS_BACKEND) {
          const { data } = await api.delete('/finance/transactions');
          return data;
        }

        const { error } = await supabase
          .schema('mod_finance')
          .from('cash_entries')
          .delete()
          .eq('hub_company_id', companyId);

        if (error) throw error;
        return { success: true };
      } catch (error) {
        console.error('[Financeiro] ❌ Erro ao zerar financeiro:', error);
        throw error;
      }
    },
    onSuccess: () => {
      toast({ title: 'Financeiro zerado com sucesso!', description: 'Todos os lançamentos foram removidos.' });
      queryClient.invalidateQueries({ queryKey: ['cash-entries'] });
      queryClient.invalidateQueries({ queryKey: ['financial-metrics'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-metrics'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-totals'] });
    },
    onError: (error: unknown) => {
      toast({ title: 'Erro ao zerar financeiro', description: (error as any).message || 'Erro desconhecido', variant: 'destructive' });
    }
  });

  return {
    createCashEntryMutation,
    updateCashEntryMutation,
    deleteCashEntryMutation,
    settleCashEntryMutation,
    createBankAccountMutation,
    resetFinancialDataMutation
  };
};
