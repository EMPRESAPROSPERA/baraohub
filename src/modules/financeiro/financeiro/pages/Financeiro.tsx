import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Checkbox } from "@/core/ui/library/checkbox";
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle, 
  AlertDialogTrigger 
} from "@/core/ui/library/alert-dialog";
import { Controller, useForm } from "react-hook-form";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { 
  AlertCircle, ArrowLeft, ArrowLeftRight, ArrowRight, BarChart3, 
  Building2, Calendar, CheckCircle2, ChevronRight, CreditCard, DollarSign, 
  Edit, FileText, Filter, MousePointerClick, Plus, Search, Target, 
  Trash2, TrendingDown, TrendingUp, Users, X 
} from "lucide-react";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { DashboardGerencial } from "@/modules/financeiro/financeiro/components/DashboardGerencial";
import { ConfiguracoesFinanceiras } from "@/modules/financeiro/financeiro/components/ConfiguracoesFinanceiras";
import { PlanejamentoFinanceiro } from "@/modules/financeiro/financeiro/components/PlanejamentoFinanceiro";
import { DREGerencial } from "@/modules/financeiro/financeiro/components/DREGerencial";
import { DREProjetada } from "@/modules/financeiro/financeiro/components/DREProjetada";
import { FluxoCaixaVisualizado } from "@/modules/financeiro/financeiro/components/FluxoCaixaVisualizado";
import { ImportadorFinanceiroCompleto } from "@/modules/financeiro/financeiro/components/ImportadorFinanceiroCompleto";
import { useHasRole } from "@/modules/financeiro/financeiro/lib/users/useUserRole";
import { useFinanceAccountTypes, useFinanceTransactionStatuses } from "@/modules/financeiro/financeiro/hooks/useFinanceDomain";
import { PaymentTermsSelect } from "@/modules/comercial/comum/financeiro/components/PaymentTermsSelect";

interface CashEntryForm {
  type: "in" | "out";
  chart_account_id: string;
  cost_center_id: string;
  bank_account_id?: string;
  payment_method_id: string;
  payment_rule_id: string;
  card_brand_id?: string;
  amount: number;
  description?: string;
  date: string;
  payment_date?: string;
  status: string;
  document_number?: string;
  customer_supplier_id?: string;
  installments?: number;
  installment_interval_days?: number;
}

interface BankAccountForm {
  bank_name: string;
  account_number: string;
  account_type: string;
  initial_balance: number;
  bank_code?: string;
  agency?: string;
}

  const Financeiro = () => {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    
    // URL-based Tab State
    const currentTab = searchParams.get('tab') || 'dashboard';
    const setTab = (value: string) => {
      setSearchParams(prev => {
        prev.set('tab', value);
        return prev;
      });
    };
    const { toast } = useToast();
    const queryClient = useQueryClient();
    
  
  
  // Obter data atual no timezone local
  const getTodayDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };
  
  const { register, handleSubmit, reset, watch, setValue, control } = useForm<CashEntryForm>({
    defaultValues: {
      date: getTodayDate(),
    }
  });
  const { register: registerBank, handleSubmit: handleSubmitBank, reset: resetBank, control: controlBank } = useForm<BankAccountForm>({
    defaultValues: {
      account_type: "corrente",
      initial_balance: 0
    }
  });
  const { data: companyData, isAdmin, companies, setCompanyId } = useCompanyScope();
  const [editingEntry, setEditingEntry] = useState<unknown>(null);
  const [selectedTransaction, setSelectedTransaction] = useState<unknown>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [keepValues, setKeepValues] = useState(false);
  
  // Hooks de Domínio (Enterprise)
  const { data: dynamicAccountTypes, isLoading: isLoadingAccountTypes } = useFinanceAccountTypes();
  const { data: dynamicStatuses, isLoading: isLoadingStatuses } = useFinanceTransactionStatuses();

  // bank_accounts.account_type possui CHECK constraint no banco
  // Valores aceitos: corrente | poupanca | investimento
  const allowedBankAccountTypes = new Set(['corrente', 'poupanca', 'investimento']);
  const bankAccountTypeOptions = (dynamicAccountTypes ?? []).filter((t: unknown) =>
    allowedBankAccountTypes.has(t.code)
  );
  const bankAccountTypeOptionsResolved =
    bankAccountTypeOptions.length > 0
      ? bankAccountTypeOptions
      : [
          { id: 'corrente', code: 'corrente', label: 'Conta Corrente' },
          { id: 'poupanca', code: 'poupanca', label: 'Poupança' },
          { id: 'investimento', code: 'investimento', label: 'Investimento' },
        ];
  
  // States para filtros
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");

  const { hasRole: isSuperAdmin } = useHasRole('superadmin');

  // console.log('🛡️ [Financeiro] SuperAdmin Check:', { isSuperAdmin });
  // SEMPRE usar companyId do hook - não permitir override local
  const effectiveCompanyId = companyData.companyId;

  // Queries para dados financeiros com refetch automático
  const { data: chartOfAccounts = [] } = useQuery({
    queryKey: ['chart-of-accounts', effectiveCompanyId],
    queryFn: async () => {
      
      if (!effectiveCompanyId) return [];
      
      // 📌 NOTA: chart_of_accounts usa company_id (tabela de configuração, não multi-tenant ainda)
      const { data, error } = await supabase
        .from('vw_mod_finance_chart_of_accounts')
        .select('*')
        .eq('hub_company_id', effectiveCompanyId)
        //.eq('is_active', true)
        .order('code');
      
      if (error) {
        console.error('[Financeiro] ❌ Erro ao buscar plano de contas:', error);
        throw error;
      }
      
      return data;
    },
    enabled: !!effectiveCompanyId,
    staleTime: 0, // Sempre considerar dados como stale para refetch
    refetchInterval: 30000, // Refetch a cada 30 segundos
    refetchOnWindowFocus: true // Refetch quando voltar à janela
  });

  const { data: costCenters = [] } = useQuery({
    queryKey: ['cost-centers', effectiveCompanyId],
    queryFn: async () => {
      if (!effectiveCompanyId) return [];
      
      // 📌 NOTA: cost_centers usa company_id (tabela de configuração)
      const { data, error } = await supabase
        .from('vw_mod_finance_cost_centers')
        .select('*')
        .eq('hub_company_id', effectiveCompanyId)
        //.eq('is_active', true)
        .order('name');
      
      if (error) {
        console.error('[Financeiro] ❌ Erro ao buscar centros de custo:', error);
        throw error;
      }
      
      return data;
    },
    enabled: !!effectiveCompanyId,
    staleTime: 0,
    refetchInterval: 30000,
    refetchOnWindowFocus: true
  });

  const { data: paymentMethods = [] } = useQuery({
    queryKey: ['payment-methods', effectiveCompanyId],
    queryFn: async () => {
      if (!effectiveCompanyId) return [];
      
      // ? NOTA: payment_methods usa company_id (tabela de configurao)
      const { data, error } = await supabase
        .from('vw_mod_finance_payment_methods')
        .select('*')
        .eq('hub_company_id', effectiveCompanyId)
        .eq('is_active', true)
        .order('name');
      
      if (error) {
        console.error('[Financeiro] ? Erro ao buscar mtodos de pagamento:', error);
        throw error;
      }
      
      return data;
    },
    enabled: !!effectiveCompanyId,
    staleTime: 0,
    refetchInterval: 30000,
    refetchOnWindowFocus: true
  });

  const { data: bankAccounts = [] } = useQuery({
    queryKey: ['bank-accounts', effectiveCompanyId],
    queryFn: async () => {
      if (!effectiveCompanyId) return [];
      
      // 📌 NOTA: bank_accounts usa company_id (tabela de configuração)
      const { data, error } = await supabase
        .from('vw_mod_finance_bank_accounts')
        .select('*')
        .eq('company_id', effectiveCompanyId)
        .eq('is_active', true)
        .order('bank_name');
      
      if (error) {
        console.error('[Financeiro] ❌ Erro ao buscar contas bancárias:', error);
        throw error;
      }
      
      return data;
    },
    enabled: !!effectiveCompanyId,
    staleTime: 0,
    refetchInterval: 30000,
    refetchOnWindowFocus: true
  });

  const { data: paymentRules = [] } = useQuery({
    queryKey: ['payment-rules', effectiveCompanyId],
    queryFn: async () => {
      if (!effectiveCompanyId) return [];
      const { data, error } = await supabase
        .from('vw_mod_finance_payment_rules')
        .select('*')
        .eq('hub_company_id', effectiveCompanyId)
        .eq('is_active', true)
        .order('name');
      if (error) {
        console.error('[Financeiro] ❌ Erro ao buscar regras de pagamento:', error);
        throw error;
      }
      return data;
    },
    enabled: !!effectiveCompanyId,
    staleTime: 0,
    refetchInterval: 30000,
    refetchOnWindowFocus: true
  });

  const { data: cardBrands = [] } = useQuery({
    queryKey: ['card-brands', effectiveCompanyId],
    queryFn: async () => {
      if (!effectiveCompanyId) return [];
      const { data, error } = await supabase
        .from('vw_mod_finance_card_brands' as unknown)
        .select('*')
        .eq('hub_company_id', effectiveCompanyId)
        .eq('is_active', true)
        .order('name');
      if (error) return [];
      return data;
    },
    enabled: !!effectiveCompanyId
  });

  const { data: paymentConfigs = [] } = useQuery({
    queryKey: ['payment-configs', effectiveCompanyId],
    queryFn: async () => {
      if (!effectiveCompanyId) return [];
      const { data, error } = await supabase
        .from('vw_mod_finance_payment_configurations')
        .select('*')
        .eq('hub_company_id', effectiveCompanyId);
      if (error) throw error;
      return data;
    },
    enabled: !!effectiveCompanyId
  });

  const { data: suppliers = [] } = useQuery({
    queryKey: ['suppliers', effectiveCompanyId],
    queryFn: async () => {
      if (!effectiveCompanyId) return [];
      const { data, error } = await supabase
        .from(TABLES.SUPPLIERS)
        .select('*')
        .in('hub_company_id', sisterCompanyIds.length > 0 ? sisterCompanyIds : [effectiveCompanyId])
        .order('name');
      if (error) throw error;
      return data;
    },
    enabled: !!effectiveCompanyId,
    staleTime: 0,
    refetchInterval: 30000,
    refetchOnWindowFocus: true
  });

  // Buscar empresas do mesmo grupo (Sister Companies)
  const { data: sisterCompanyIds = [] } = useQuery({
    queryKey: ['sister-companies', effectiveCompanyId],
    queryFn: async () => {
      if (!effectiveCompanyId) return [];
      
      const { data: currentCompany } = await supabase
        .from('vw_core_companies')
        .select('org_group_id')
        .eq('id', effectiveCompanyId)
        .maybeSingle();
        
      if (!currentCompany?.org_group_id) return [effectiveCompanyId];
      
      const { data: sisters } = await supabase
        .from('vw_core_companies')
        .select('id')
        .eq('org_group_id', currentCompany.org_group_id)
        .eq('status', 'active');
        
      const ids = sisters?.map(c => c.id) || [];
      return ids.length > 0 ? ids : [effectiveCompanyId];
    },
    enabled: !!effectiveCompanyId,
    staleTime: 5 * 60 * 1000 
  });



  const { data: cashEntries = [], isLoading: isLoadingCashEntries, error: cashEntriesError } = useQuery({
    queryKey: ['cash-entries', effectiveCompanyId, sisterCompanyIds],
    queryFn: async () => {
      
      if (!effectiveCompanyId) {
        console.warn('[Financeiro] ⚠️ effectiveCompanyId está vazio! Não é possível buscar lançamentos.');
        return [];
      }

      // Diagnóstico: Verificar se há dados na tabela antiga (deprecated)
      try {
        const { data: oldData, count: oldCount } = await supabase
          .from('vw_mod_finance_transactions')
          .select('*', { count: 'exact', head: true })
          .eq('company_id', effectiveCompanyId);
        
      } catch (oldError) {
        console.warn('[Financeiro] ⚠️ Não foi possível verificar tabela antiga:', oldError);
      }



      // Query principal sem JOINs (views não suportam hints de FK)
      const { data, error, count } = await supabase
        .from('vw_mod_finance_transactions')
        .select('*', { count: 'exact' })
        .in('hub_company_id', sisterCompanyIds.length > 0 ? sisterCompanyIds : [effectiveCompanyId])
        .order('date', { ascending: false });
      
      if (error) {
        console.error('[Financeiro] ❌ Erro ao buscar lançamentos de caixa:', error);
        throw error;
      }
      
      return data || [];
      
      return data || [];
    },
    enabled: !!effectiveCompanyId,
    staleTime: 0, // Dados financeiros sempre frescos
    gcTime: 0, // Não manter em cache
    refetchInterval: 10000, // Refetch a cada 10 segundos para lançamentos
    refetchOnWindowFocus: true,
    retry: 2, // Tentar 2 vezes em caso de erro
    retryDelay: 1000 // Esperar 1 segundo entre tentativas
  });



  // Realtime subscriptions para atualizações instantâneas
  useEffect(() => {
    if (!effectiveCompanyId) {
      console.log('[Financeiro] ⏸️ Realtime: effectiveCompanyId vazio, não criando subscription');
      return;
    }

    console.log('[Financeiro] 📡 Criando subscription realtime para company:', effectiveCompanyId);
    console.log('[Financeiro] 📋 Tabela:', TABLES.FINANCEIRO_LANCAMENTOS_CAIXA);

    const channel = supabase
      .channel(`financial-changes-${effectiveCompanyId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'mod_finance',
          table: 'cash_entries',
          filter: `hub_company_id=eq.${effectiveCompanyId}`
        },
        (payload) => {
          console.log('[Financeiro] 🔔 Realtime: Mudança detectada em transactions:', payload.eventType);
          queryClient.invalidateQueries({ queryKey: ['cash-entries', effectiveCompanyId] });
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'mod_finance',
          table: 'bank_accounts',
          filter: `company_id=eq.${effectiveCompanyId}`
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['bank-accounts', effectiveCompanyId] });
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'mod_finance',
          table: 'chart_of_accounts',
          filter: `hub_company_id=eq.${effectiveCompanyId}`
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['chart-of-accounts', effectiveCompanyId] });
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'mod_finance',
          table: 'cost_centers',
          filter: `hub_company_id=eq.${effectiveCompanyId}`
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['cost-centers', effectiveCompanyId] });
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'mod_finance',
          table: 'payment_methods',
          filter: `hub_company_id=eq.${effectiveCompanyId}`
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['payment-methods', effectiveCompanyId] });
        }
      )
      .subscribe((status) => {
        console.log('[Financeiro] 📡 Status da subscription:', status);
        if (status === 'SUBSCRIBED') {
          console.log('[Financeiro] ✅ Subscription ativa!');
        } else if (status === 'CHANNEL_ERROR') {
          console.error('[Financeiro] ❌ Erro na subscription realtime');
        }
      });

    return () => {
      console.log('[Financeiro] 🛑 Removendo subscription realtime');
      supabase.removeChannel(channel);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveCompanyId]);

  const calculateProgress = (current: number, target: number) => {
    return Math.min((current / target) * 100, 100);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  // Mutações
  const createCashEntryMutation = useMutation({
    mutationFn: async (data: CashEntryForm) => {
      if (!effectiveCompanyId) throw new Error("Empresa não selecionada");

      // 1. Buscar a regra para saber o parcelamento
      const rule = paymentRules.find(r => r.id === data.payment_rule_id);
      const installments = rule?.installments || 1;
      const intervalDays = rule?.days_interval || 30;

      // 2. Buscar a configuração da matriz para taxas
      const config = paymentConfigs.find((c: unknown) => 
        c.payment_method_id === data.payment_method_id && 
        c.payment_rule_id === data.payment_rule_id &&
        (c.card_brand_id === data.card_brand_id || (!c.card_brand_id && !data.card_brand_id))
      );

      const interestRate = config?.interest_rate || 0;
      const anticipationRate = config?.anticipation_rate || 0;
      const allocation = config?.interest_allocation || 'internal';

      // 3. Aplicar juros se for alocado ao cliente
      let totalAmount = data.amount;
      if (allocation === 'customer' && interestRate > 0) {
        totalAmount = totalAmount * (1 + interestRate / 100);
      }

      const installmentAmount = totalAmount / installments;
      
      // 4. Calcular valor líquido e taxas para projeção
      const operatorFeeAmount = (data.amount * interestRate) / 100;
      const anticipationFeeAmount = (data.amount * anticipationRate) / 100;
      const netAmountPerInstallment = (data.amount / installments) - (operatorFeeAmount / installments) - (anticipationFeeAmount / installments);

      const entries = [];
      
      // 5. Criar os lançamentos parcelados
      for (let i = 0; i < installments; i++) {
        const paymentDate = data.payment_date ? new Date(data.payment_date) : new Date(data.date);
        paymentDate.setDate(paymentDate.getDate() + (i * intervalDays));
        
        const description = installments > 1 
          ? `${data.description || 'Sem descrição'} - Parcela ${i + 1}/${installments}`
          : data.description || 'Sem descrição';
        
        entries.push({
          type: data.type === 'in' ? 'receita' : 'despesa',
          chart_account_id: data.chart_account_id,
          cost_center_id: data.cost_center_id,
          bank_account_id: data.bank_account_id,
          payment_method_id: data.payment_method_id,
          amount: installmentAmount,
          description,
          account: description,
          date: data.date,
          payment_date: paymentDate.toISOString().split('T')[0],
          status: data.status,
          document_number: data.document_number ? `${data.document_number}${installments > 1 ? `-${i + 1}` : ''}` : null,
          customer_supplier_id: data.customer_supplier_id,
          hub_company_id: effectiveCompanyId
        });
      }

      const { error } = await supabase
        .schema('mod_finance')
        .from('transactions')
        .insert(entries);

      if (error) throw error;
      
      return { installments };
    },
    onSuccess: (result) => {
      const installmentsCount = result?.installments || 1;
      toast({
        title: "Lançamento criado",
        description: installmentsCount > 1 
          ? `${installmentsCount} parcelas foram adicionadas com sucesso.`
          : "O lançamento foi adicionado com sucesso.",
      });
      
      if (!keepValues) {
        reset({
          date: getTodayDate(),
          payment_method_id: "",
          payment_rule_id: ""
        });
      }

      queryClient.invalidateQueries({ queryKey: ['cash-entries', effectiveCompanyId] });
    },
    onError: (error: unknown) => {
      toast({
        title: "Erro ao criar lançamento",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const createBankAccountMutation = useMutation({
    mutationFn: async (data: BankAccountForm) => {
      if (!effectiveCompanyId) throw new Error("Empresa não selecionada");

      const { error } = await supabase
        .schema('mod_finance')
        .from('bank_accounts')
        .insert([{
          ...data,
          company_id: effectiveCompanyId,
          hub_company_id: effectiveCompanyId,
          current_balance: data.initial_balance
        }]);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Conta bancária criada",
        description: "A conta foi adicionada com sucesso.",
      });
      resetBank();
      queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
    },
    onError: (error: unknown) => {
      toast({
        title: "Erro ao criar conta",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const updateCashEntryMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: CashEntryForm }) => {
      if (!effectiveCompanyId) throw new Error("Empresa não selecionada");

      // Extrair apenas campos válidos da tabela (remover campos de controle do formulário)
      const { installments, installment_interval_days, ...validData } = data;

      // Montar payload APENAS com colunas reais de mod_finance.transactions
      const updatePayload = {
        hub_company_id: effectiveCompanyId,
        date: validData.date,
        payment_date: validData.payment_date,
        type: validData.type === 'in' ? 'receita' : 'despesa',
        amount: validData.amount,
        description: validData.description,
        account: validData.description || 'Sem descrição',
        chart_account_id: validData.chart_account_id,
        cost_center_id: validData.cost_center_id,
        bank_account_id: validData.bank_account_id,
        payment_method_id: validData.payment_method_id,
        status: validData.status,
        document_number: validData.document_number,
        customer_supplier_id: validData.customer_supplier_id,
      };

      const { error } = await supabase
        .schema('mod_finance')
        .from('transactions')
        .update(updatePayload)
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Lançamento atualizado",
        description: "As alterações foram salvas com sucesso.",
      });
      setEditDialogOpen(false);
      setEditingEntry(null);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['cash-entries', effectiveCompanyId] });
    },
    onError: (error: unknown) => {
      toast({
        title: "Erro ao atualizar lançamento",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const deleteCashEntryMutation = useMutation({
    mutationFn: async (id: string) => {
      // Usar tabela base para DELETE, não a view
      const { error } = await supabase
        .schema('mod_finance')
        .from('transactions')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Lançamento excluído",
        description: "O lançamento foi excluído com sucesso.",
      });
      queryClient.invalidateQueries({ queryKey: ['cash-entries', effectiveCompanyId] });
    },
    onError: (error: unknown) => {
      toast({
        title: "Erro ao excluir lançamento",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const settleCashEntryMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!effectiveCompanyId) throw new Error("Empresa não selecionada");

      const { error } = await supabase
        .schema('mod_finance')
        .from('transactions')
        .update({
          status: 'pago',
          payment_date: getTodayDate()
        })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Baixa realizada",
        description: "O lançamento foi marcado como pago com sucesso.",
      });
      queryClient.invalidateQueries({ queryKey: ['cash-entries', effectiveCompanyId] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-metrics'] });
    },
    onError: (error: unknown) => {
      toast({
        title: "Erro ao dar baixa",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Sincronizar selectedTransaction com os dados atualizados do cashEntries
  // Isso garante que após edição ou mudança de status, a seleção permaneça no item com dados novos.
  useEffect(() => {
    if (selectedTransaction && cashEntries.length > 0) {
      const updated = cashEntries.find((e: unknown) => e.id === selectedTransaction.id);
      if (updated && JSON.stringify(updated) !== JSON.stringify(selectedTransaction)) {
        setSelectedTransaction(updated);
      }
    }
  }, [cashEntries, selectedTransaction]);

  // Helper para formatar data ISO sem conversão de timezone
  const formatISODate = (dateString: string): string => {
    if (!dateString) return 'N/A';
    const [year, month, day] = dateString.split('T')[0].split('-');
    return `${day}/${month}/${year}`;
  };

  const filteredEntries = cashEntries.filter(entry => {
    const searchLower = searchQuery.toLowerCase();
    const entryDesc = (entry.description || "").toLowerCase();
    const entryDoc = (entry.document_number || "").toLowerCase();
    
    const matchesSearch = !searchQuery || 
      entryDesc.includes(searchLower) || 
      entryDoc.includes(searchLower);
      
    const matchesStatus = statusFilter === "all" || entry.status === statusFilter;
    const entryTypeNormalized = (entry.type === 'receita' || entry.type === 'in') ? 'in' : 'out';
    const matchesType = typeFilter === "all" || entryTypeNormalized === typeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });

  const onSubmit = (data: CashEntryForm) => {
    if (editingEntry) {
      updateCashEntryMutation.mutate({ id: editingEntry.id, data });
    } else {
      createCashEntryMutation.mutate(data);
    }
  };

  const onSubmitBankAccount = (data: BankAccountForm) => {
    createBankAccountMutation.mutate(data);
  };

  const handleEditEntry = (entry: unknown) => {
    setEditingEntry(entry);
    
    // Preenche o formulário com os dados existentes, convertendo de receita/despesa para in/out
    setValue("type", (entry.type === 'receita' ? 'in' : 'out') as "in" | "out");
    setValue("chart_account_id", entry.chart_account_id);
    setValue("cost_center_id", entry.cost_center_id);
    setValue("bank_account_id", entry.bank_account_id);
    setValue("payment_method_id", entry.payment_method_id);
    setValue("amount", parseFloat(entry.amount.toString()));
    setValue("description", entry.description);
    setValue("date", entry.date);
    setValue("payment_date", entry.payment_date);
    setValue("status", entry.status);
    setValue("document_number", entry.document_number);
    setValue("customer_supplier_id", entry.customer_supplier_id);
    setValue("card_brand_id", entry.card_brand_id);
    
    setEditDialogOpen(true);
  };

  const handleDeleteEntry = (id: string) => {
    if (confirm('Tem certeza que deseja excluir este lançamento?')) {
      deleteCashEntryMutation.mutate(id);
    }
  };

  const handleSettleEntry = (id: string) => {
    if (confirm('Confirma a baixa deste lançamento?')) {
      settleCashEntryMutation.mutate(id);
    }
  };

  const resetForm = () => {
    reset();
    setEditingEntry(null);
  };

  // Calcular totais
  const totals = cashEntries.reduce((acc, entry) => {
    const amount = parseFloat(entry.amount.toString()) || 0;
    
    // Suportar ambos os formatos: in/out e receita/despesa
    if (entry.type === 'in' || entry.type === 'receita') {
      acc.receitas += amount;
    } else if (entry.type === 'out' || entry.type === 'despesa') {
      acc.despesas += amount;
    } else {
      // Log apenas tipos desconhecidos para diagnóstico
      console.warn('[Financeiro] ⚠️ Tipo desconhecido encontrado:', {
        type: entry.type,
        entry_id: entry.id,
        description: entry.description?.substring(0, 50)
      });
    }
    
    acc.saldo = acc.receitas - acc.despesas;
    return acc;
  }, { receitas: 0, despesas: 0, saldo: 0 });

  // Log APÓS cálculo (apenas quando houver dados)
  if (cashEntries.length > 0) {
    const tiposEncontrados = [...new Set(cashEntries.map(e => e.type))];
    const tiposCount = cashEntries.reduce((acc, e) => {
      acc[e.type] = (acc[e.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    console.log('[Financeiro] 📊 Totais calculados:', {
      'total_entradas': cashEntries.length,
      'receitas': totals.receitas,
      'despesas': totals.despesas,
      'saldo': totals.saldo,
      'tipos_encontrados': tiposEncontrados,
      'distribuicao': tiposCount
    });
    
    // Alerta se receitas estão zeradas mas há despesas
    if (totals.receitas === 0 && totals.despesas > 0) {
      console.warn('[Financeiro] ⚠️ ATENÇÃO: Receitas zeradas mas há despesas!', {
        despesas_total: totals.despesas,
        tipos_presentes: tiposEncontrados,
        mensagem: 'Verifique se os tipos estão corretos (deve ser "receita" ou "in")'
      });
    }
  }

  const resetFinancialDataMutation = useMutation({
    mutationFn: async () => {
      if (!effectiveCompanyId) throw new Error("Empresa não selecionada");
      console.log('[Financeiro] 🗑️ ZERANDO FINANCEIRO PARA:', effectiveCompanyId);
      
      const { error } = await supabase
        .schema('mod_finance')
        .from('vw_mod_finance_transactions')
        .delete()
        .eq('hub_company_id', effectiveCompanyId);

      if (error) {
        console.error('[Financeiro] ❌ Erro ao zerar financeiro:', error);
        throw error;
      }
    },
    onSuccess: () => {
      toast({ 
        title: "Financeiro zerado com sucesso!", 
        description: "Todos os lançamentos foram removidos." 
      });
      setResetDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ['cash-entries'] });
      queryClient.invalidateQueries({ queryKey: ['financial-metrics'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-metrics'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-totals'] });
    },
    onError: (error: unknown) => {
      toast({ 
        title: "Erro ao zerar financeiro", 
        description: error.message, 
        variant: "destructive" 
      });
    }
  });

  const contasVencidas = cashEntries.filter(entry => 
    entry.status === 'pendente' && 
    entry.payment_date && 
    new Date(entry.payment_date) < new Date()
  ).reduce((sum, entry) => sum + (parseFloat(entry.amount.toString()) || 0), 0);

  const currentCompany = companies.find(c => c.id === effectiveCompanyId);

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => navigate('/home')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Sistema Financeiro</h1>
            <p className="text-muted-foreground">
              {currentCompany ? `${currentCompany.name} - Gestão financeira integrada` : 'Controle financeiro robusto'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {isAdmin && (
            <Select value={effectiveCompanyId || ''} onValueChange={setCompanyId}>
              <SelectTrigger className="w-[200px]">
                <Building2 className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Selecionar empresa" />
              </SelectTrigger>
              <SelectContent>
                {companies.map((company) => (
                  <SelectItem key={company.id} value={company.id}>
                    {company.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {isSuperAdmin && (
            <AlertDialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
              <AlertDialogTrigger asChild>
                <Button 
                  variant="destructive" 
                  className="h-12 px-6 py-3 rounded-2xl shadow-md hover:shadow-lg transition-all duration-300"
                  disabled={resetFinancialDataMutation.isPending}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  {resetFinancialDataMutation.isPending ? "Limpando..." : "Zerar Financeiro"}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle className="text-destructive flex items-center gap-2">
                    <Trash2 className="h-5 w-5" />
                    Zerar Todos os Dados Financeiros?
                  </AlertDialogTitle>
                  <AlertDialogDescription className="space-y-3">
                    <p>Esta ação é <strong>irreversível</strong>. Todos os lançamentos de caixa desta empresa serão permanentemente removidos.</p>
                    <div className="p-3 bg-destructive/10 text-destructive text-sm rounded-lg font-medium border border-destructive/20">
                      Você está prestes a limpar os dados da empresa: <br/>
                      <span className="text-lg font-bold underline">{currentCompany?.name}</span>
                    </div>
                    <p>Tem certeza absoluta que deseja continuar?</p>
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Não, manter dados</AlertDialogCancel>
                  <AlertDialogAction 
                    onClick={() => resetFinancialDataMutation.mutate()}
                    className="bg-destructive hover:bg-destructive/90 text-white"
                  >
                    Sim, zerar agora
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}

          <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => setEditingEntry(null)}>
                <Plus className="h-4 w-4 mr-2" />
                Novo Lançamento
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl">
              <DialogHeader>
                <DialogTitle>
                  {editingEntry ? 'Editar Lançamento Financeiro' : 'Novo Lançamento Financeiro'}
                </DialogTitle>
                <DialogDescription>
                  {editingEntry 
                    ? 'Atualize as informações da movimentação financeira.' 
                    : 'Registre uma nova movimentação financeira completa com todas as informações necessárias.'
                  }
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="type">Tipo *</Label>
                    <Select 
                      onValueChange={(value) => {
                        setValue("type", value as "in" | "out");
                        setValue("chart_account_id", "");
                      }}
                      value={watch("type")}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="in">💰 Entrada</SelectItem>
                        <SelectItem value="out">💸 Saída</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="date">Data Lançamento *</Label>
                    <Input 
                      {...register("date", { required: true })} 
                      type="date"
                    />
                  </div>
                  <div>
                    <Label htmlFor="payment_date">Data Vencimento/Pagamento *</Label>
                    <Input 
                      {...register("payment_date", { required: true })} 
                      type="date"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="chart_account_id">Plano de Contas *</Label>
                    <Select onValueChange={(value) => setValue("chart_account_id", value)} value={watch("chart_account_id")}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione a conta" />
                      </SelectTrigger>
                      <SelectContent>
                        {chartOfAccounts.map((account) => (
                          <SelectItem key={account.id} value={account.id}>
                            {account.code} - {account.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="cost_center_id">Centro de Custo *</Label>
                    <Select onValueChange={(value) => setValue("cost_center_id", value)} value={watch("cost_center_id")}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        {costCenters.map((center) => (
                          <SelectItem key={center.id} value={center.id}>
                            {center.code} - {center.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-4">
                  <Controller
                    name="payment_rule_id"
                    control={control}
                    render={({ field }) => (
                      <PaymentTermsSelect
                        value={field.value}
                        onValueChange={field.onChange}
                        methodId={watch("payment_method_id")}
                        onMethodChange={(id) => {
                          setValue("payment_method_id", id);
                          const method = paymentMethods.find(m => m.id === id);
                          if (!method?.name.toLowerCase().includes('cartão')) {
                            setValue("card_brand_id", undefined);
                          }
                        }}
                        companyId={effectiveCompanyId || undefined}
                      />
                    )}
                  />

                  {/* Seleção de Bandeira (Condicional) */}
                  {paymentMethods.find(m => m.id === watch("payment_method_id"))?.name.toLowerCase().includes('cartão') && (
                    <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                      <Label htmlFor="card_brand_id">Bandeira do Cartão *</Label>
                      <Select 
                        onValueChange={(value) => setValue("card_brand_id", value)} 
                        value={watch("card_brand_id")}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione a bandeira" />
                        </SelectTrigger>
                        <SelectContent>
                          {cardBrands.map((brand: unknown) => (
                            <SelectItem key={brand.id} value={brand.id}>
                              {brand.name}
                            </SelectItem>
                          ))}
                          {cardBrands.length === 0 && (
                            <SelectItem value="none" disabled>Nenhuma bandeira cadastrada</SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                      <p className="text-[10px] text-muted-foreground mt-1">
                        As taxas e juros serão aplicados com base na bandeira selecionada.
                      </p>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <Label htmlFor="bank_account_id">Conta Bancária</Label>
                    <Select onValueChange={(value) => setValue("bank_account_id", value)} value={watch("bank_account_id")}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        {bankAccounts.map((account) => (
                          <SelectItem key={account.id} value={account.id}>
                            {account.bank_name} - {account.account_number}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="customer_supplier_id" className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      Fornecedor (Opcional)
                    </Label>
                    <Select 
                      onValueChange={(value) => setValue("customer_supplier_id", value)} 
                      value={watch("customer_supplier_id") || undefined}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione (opcional)" />
                      </SelectTrigger>
                      <SelectContent className="bg-background z-50">
                        {suppliers
                          .filter(supplier => supplier.id)
                          .map((supplier) => (
                            <SelectItem key={supplier.id} value={supplier.id}>
                              {supplier.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="amount">Valor *</Label>
                    <Input 
                      {...register("amount", { required: true, valueAsNumber: true })} 
                      type="number" 
                      step="0.01" 
                      placeholder="0,00" 
                    />
                  </div>
                  <div>
                    <Label htmlFor="status">Status *</Label>
                    <Select onValueChange={(value) => setValue("status", value as unknown)} value={watch("status")}>
                      <SelectTrigger>
                        <SelectValue placeholder={isLoadingStatuses ? "Carregando..." : "Selecione"} />
                      </SelectTrigger>
                      <SelectContent>
                        {dynamicStatuses?.map((s) => (
                          <SelectItem key={s.id} value={s.code}>
                            {s.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-4">
                  <div className="col-span-4">
                    <Label htmlFor="document_number">Nº Documento</Label>
                    <Input {...register("document_number")} placeholder="NF, boleto, etc." />
                  </div>
                </div>

                <div>
                  <Label htmlFor="description">Descrição</Label>
                  <Textarea {...register("description")} placeholder="Detalhes adicionais do lançamento..." />
                </div>

                <div className="flex items-center space-x-2 border p-3 rounded-lg bg-muted/20">
                  <Checkbox 
                    id="keepValues" 
                    checked={keepValues} 
                    onCheckedChange={(checked) => setKeepValues(!!checked)} 
                  />
                  <div className="grid gap-1.5 leading-none">
                    <label
                      htmlFor="keepValues"
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    >
                      Manter dados após salvar
                    </label>
                    <p className="text-xs text-muted-foreground">
                      Útil para realizar vários lançamentos seguidos com informações similares.
                    </p>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-4 border-t">
                  <Button type="button" variant="outline" onClick={resetForm}>
                    Limpar
                  </Button>
                  <Button type="submit" disabled={createCashEntryMutation.isPending || updateCashEntryMutation.isPending}>
                    {createCashEntryMutation.isPending || updateCashEntryMutation.isPending 
                      ? "Salvando..." 
                      : editingEntry 
                        ? "✓ Atualizar Lançamento" 
                        : "✓ Salvar Lançamento"
                    }
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">
                <CreditCard className="h-4 w-4 mr-2" />
                Nova Conta Bancária
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Nova Conta Bancária</DialogTitle>
                <DialogDescription>
                  Adicione uma nova conta bancária para controle de fluxo de caixa.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmitBank(onSubmitBankAccount)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="bank_name">Nome do Banco *</Label>
                    <Input {...registerBank("bank_name", { required: true })} placeholder="Ex: Banco do Brasil" />
                  </div>
                  <div>
                    <Label htmlFor="account_type">Tipo de Conta *</Label>
                    <Controller
                      name="account_type"
                      control={controlBank}
                      rules={{ required: true }}
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione" />
                          </SelectTrigger>
                          <SelectContent>
                            {bankAccountTypeOptionsResolved.map((t: unknown) => (
                              <SelectItem key={t.id} value={t.code}>
                                {t.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="agency">Agência</Label>
                    <Input {...registerBank("agency")} placeholder="0000" />
                  </div>
                  <div>
                    <Label htmlFor="account_number">Conta *</Label>
                    <Input {...registerBank("account_number", { required: true })} placeholder="00000-0" />
                  </div>
                  <div>
                    <Label htmlFor="initial_balance">Saldo Inicial *</Label>
                    <Input 
                      {...registerBank("initial_balance", { required: true, valueAsNumber: true })} 
                      type="number" 
                      step="0.01" 
                      placeholder="0,00" 
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="submit" disabled={createBankAccountMutation.isPending}>
                    {createBankAccountMutation.isPending ? "Salvando..." : "Salvar Conta"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>
      {/* Dashboard KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Saldo Atual</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${totals.saldo >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {formatCurrency(totals.saldo)}
            </div>
            <p className="text-xs text-muted-foreground">
              {cashEntries.length > 0 ? `${cashEntries.length} movimentações` : 'Nenhum movimento registrado'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Receitas</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {formatCurrency(totals.receitas)}
            </div>
            <p className="text-xs text-muted-foreground">
              {totals.receitas > 0 ? 'Entradas registradas' : 'Nenhuma receita registrada'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Despesas</CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {formatCurrency(totals.despesas)}
            </div>
            <p className="text-xs text-muted-foreground">
              {totals.despesas > 0 ? 'Saídas registradas' : 'Nenhuma despesa registrada'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Contas Vencidas</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {formatCurrency(contasVencidas)}
            </div>
            <p className="text-xs text-muted-foreground">
              {contasVencidas > 0 ? 'Valores em atraso' : 'Nenhuma conta vencida'}
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs 
        value={currentTab} 
        onValueChange={setTab}
        className="space-y-4"
      >
        <TabsList className="grid w-full grid-cols-9">
          <TabsTrigger value="dashboard">
            <BarChart3 className="h-4 w-4 mr-2" />
            Dashboard
          </TabsTrigger>
          <TabsTrigger value="dre-gerencial">
            <FileText className="h-4 w-4 mr-2" />
            DRE Gerencial
          </TabsTrigger>
          <TabsTrigger value="dre-projetada">
            <Target className="h-4 w-4 mr-2" />
            DRE Projetada
          </TabsTrigger>
          <TabsTrigger value="fluxo-visualizado">
            <DollarSign className="h-4 w-4 mr-2" />
            Fluxo de Caixa
          </TabsTrigger>
          <TabsTrigger value="planejamento">
            <Target className="h-4 w-4 mr-2" />
            Planejamento
          </TabsTrigger>
          <TabsTrigger value="importar-completo">
            <FileText className="h-4 w-4 mr-2" />
            Importar Completo
          </TabsTrigger>
          <TabsTrigger value="fluxo-caixa">
            <DollarSign className="h-4 w-4 mr-2" />
            Lançamentos
          </TabsTrigger>
          <TabsTrigger value="contas">
            <FileText className="h-4 w-4 mr-2" />
            Contas
          </TabsTrigger>
          <TabsTrigger value="configuracoes">
            <Building2 className="h-4 w-4 mr-2" />
            Configurações
          </TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard" className="space-y-4">
          <DashboardGerencial 
            companyId={effectiveCompanyId || ''} 
            companyName={currentCompany?.name}
            sisterCompanyIds={sisterCompanyIds}
          />
        </TabsContent>

        <TabsContent value="dre-gerencial" className="space-y-4">
          <DREGerencial sisterCompanyIds={sisterCompanyIds} />
        </TabsContent>

        <TabsContent value="dre-projetada" className="space-y-4">
          <DREProjetada sisterCompanyIds={sisterCompanyIds} />
        </TabsContent>

        <TabsContent value="fluxo-visualizado" className="space-y-4">
          <FluxoCaixaVisualizado sisterCompanyIds={sisterCompanyIds} />
        </TabsContent>

        <TabsContent value="planejamento" className="space-y-4">
          <PlanejamentoFinanceiro 
            companyId={effectiveCompanyId || ''} 
            companyName={currentCompany?.name}
            sisterCompanyIds={sisterCompanyIds}
          />
        </TabsContent>

        <TabsContent value="importar-completo" className="space-y-4">
          <ImportadorFinanceiroCompleto companyId={effectiveCompanyId || ''} />
        </TabsContent>

        <TabsContent value="fluxo-caixa" className="space-y-6">
          {/* Header de Filtros */}
          <Card className="border-none shadow-sm bg-muted/20">
            <CardContent className="p-4">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Buscar por descrição ou documento..." 
                    className="pl-9 bg-background border-muted-foreground/20"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Select value={typeFilter} onValueChange={setTypeFilter}>
                    <SelectTrigger className="w-[140px] bg-background">
                      <div className="flex items-center gap-2">
                        <Filter className="h-3.5 w-3.5 text-muted-foreground" />
                        <SelectValue placeholder="Tipo" />
                      </div>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos os Tipos</SelectItem>
                      <SelectItem value="in">💰 Receitas</SelectItem>
                      <SelectItem value="out">💸 Despesas</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-[140px] bg-background">
                      <div className="flex items-center gap-2">
                        <Filter className="h-3.5 w-3.5 text-muted-foreground" />
                        <SelectValue placeholder={isLoadingStatuses ? "Carregando..." : "Status"} />
                      </div>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos Status</SelectItem>
                      {dynamicStatuses?.map((s) => (
                        <SelectItem key={s.id} value={s.code}>
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {(searchQuery || typeFilter !== "all" || statusFilter !== "all") && (
                    <Button variant="ghost" size="sm" onClick={() => {
                      setSearchQuery("");
                      setTypeFilter("all");
                      setStatusFilter("all");
                    }} className="text-xs h-9">
                      <X className="h-3 w-3 mr-2" />
                      Limpar
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 min-h-[600px]">
            {/* Coluna da Esquerda: Lista */}
            <div className="md:col-span-4 lg:col-span-4 space-y-3 overflow-y-auto max-h-[700px] pr-2 scrollbar-thin scrollbar-thumb-muted">
              {isLoadingCashEntries ? (
                <div className="flex flex-col items-center justify-center h-64 border rounded-xl bg-muted/5">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-3"></div>
                  <p className="text-sm text-muted-foreground font-medium">Carregando...</p>
                </div>
              ) : cashEntriesError ? (
                <div className="p-6 border rounded-xl bg-destructive/5 text-center">
                  <AlertCircle className="h-8 w-8 mx-auto text-destructive mb-2" />
                  <p className="text-sm font-semibold">Erro ao carregar</p>
                </div>
              ) : filteredEntries.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 border border-dashed rounded-xl bg-muted/5 text-center p-6">
                  <DollarSign className="h-10 w-10 text-muted-foreground/30 mb-3" />
                  <p className="text-sm text-muted-foreground font-medium">Nenhum lançamento encontrado</p>
                  <p className="text-xs text-muted-foreground mt-1">Tente ajustar seus filtros</p>
                </div>
              ) : (
                filteredEntries.map((entry) => (
                  <Card 
                    key={entry.id} 
                    className={`cursor-pointer transition-all border-l-4 group hover:shadow-md ${
                      selectedTransaction?.id === entry.id 
                        ? 'border-primary shadow-sm bg-primary/5' 
                        : (entry.type === 'in' || entry.type === 'receita') ? 'border-l-green-500' : 'border-l-red-500 hover:border-l-red-600'
                    }`}
                    onClick={() => setSelectedTransaction(entry)}
                  >
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start mb-1">
                        <h4 className="font-semibold text-sm truncate flex-1 pr-2 group-hover:text-primary transition-colors">
                          {entry.description || 'Sem descrição'}
                        </h4>
                        <Badge variant={entry.status === 'pago' ? 'default' : entry.status === 'pendente' ? 'secondary' : 'destructive'} className="text-[10px] h-4 px-1">
                           {entry.status === 'pago' ? 'PAGO' : entry.status === 'pendente' ? 'PEND' : 'CANC'}
                        </Badge>
                      </div>
                      <div className="flex justify-between items-center text-xs">
                        <div className="flex items-center gap-1.5 text-muted-foreground">
                          <Calendar className="h-3 w-3" />
                          {formatISODate(entry.date)}
                        </div>
                        <div className={`font-bold ${(entry.type === 'in' || entry.type === 'receita') ? 'text-green-600' : 'text-red-600'}`}>
                          {(entry.type === 'in' || entry.type === 'receita') ? '+' : '-'}{formatCurrency(entry.amount)}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>

            {/* Coluna da Direita: Detalhes */}
            <div className="md:col-span-8 lg:col-span-8">
              {selectedTransaction ? (
                <Card className="h-full border-primary/10 shadow-lg border-2 overflow-hidden flex flex-col">
                  <div className={`h-1.5 w-full ${(selectedTransaction.type === 'in' || selectedTransaction.type === 'receita') ? 'bg-green-500' : 'bg-red-500'}`} />
                  <CardHeader className="bg-muted/30 border-b pb-4">
                    <div className="flex justify-between items-start gap-4">
                      <div className="min-w-0">
                        <Badge variant="outline" className="mb-2 bg-background/50">
                          {selectedTransaction.id.slice(0, 8)}...
                        </Badge>
                        <CardTitle className="text-xl sm:text-2xl font-bold truncate leading-tight">
                          {selectedTransaction.description || 'Sem descrição'}
                        </CardTitle>
                        <CardDescription className="flex items-center gap-2 mt-2 font-medium">
                          <Calendar className="h-3.5 w-3.5 text-primary" />
                          Movimentação em {formatISODate(selectedTransaction.date)}
                        </CardDescription>
                      </div>
                      <div className="flex shrink-0 gap-1.5 pt-1">
                        <Button variant="outline" size="sm" onClick={() => handleEditEntry(selectedTransaction)} className="h-8 w-8 p-0">
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="sm" className="h-8 w-8 p-0 text-destructive border-destructive/20 hover:bg-destructive/5" onClick={() => handleDeleteEntry(selectedTransaction.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                        <Button variant="secondary" size="sm" onClick={() => setSelectedTransaction(null)} className="h-8 w-8 p-0">
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1 overflow-y-auto pt-6 space-y-6">
                    {/* Grid de Valores e Status */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="p-4 rounded-xl bg-muted/20 border border-muted-foreground/10 flex flex-col gap-1">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Valor Total</span>
                        <p className={`text-xl font-black ${(selectedTransaction.type === 'in' || selectedTransaction.type === 'receita') ? 'text-green-600' : 'text-red-600'}`}>
                          {formatCurrency(selectedTransaction.amount)}
                        </p>
                      </div>
                      <div className="p-4 rounded-xl bg-muted/20 border border-muted-foreground/10 flex flex-col gap-1">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Vencimento</span>
                        <p className="text-base font-bold flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-primary/70" />
                          {formatISODate(selectedTransaction.payment_date)}
                        </p>
                      </div>
                      <div className="p-4 rounded-xl bg-muted/20 border border-muted-foreground/10 flex flex-col gap-1">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Situação</span>
                        <div>
                          <Badge 
                            variant={selectedTransaction.status === 'pago' ? 'default' : selectedTransaction.status === 'pendente' ? 'secondary' : 'destructive'} 
                            className="w-full justify-center py-1 mt-1"
                          >
                            {selectedTransaction.status === 'pago' ? 'CONCLUÍDO' : selectedTransaction.status === 'pendente' ? 'AGUARDANDO' : 'CANCELADO'}
                          </Badge>
                        </div>
                      </div>
                      <div className="p-4 rounded-xl bg-muted/20 border border-muted-foreground/10 flex flex-col gap-1">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Documento</span>
                        <p className="text-sm font-bold truncate mt-1">
                          {selectedTransaction.document_number || 'S/ INFO'}
                        </p>
                      </div>
                    </div>

                    {/* Detalhamento Técnico */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                       <div className="space-y-4">
                        <div className="flex items-center gap-2 pb-2 border-b">
                          <ArrowLeftRight className="h-4 w-4 text-primary" />
                          <h5 className="text-xs font-bold uppercase tracking-widest">Classificação</h5>
                        </div>
                        <div className="space-y-4">
                          <div className="flex flex-col gap-1">
                            <span className="text-xs text-muted-foreground">Plano de Contas</span>
                            <div className="p-3 rounded-lg bg-background border flex justify-between items-center group">
                               <span className="text-sm font-semibold">{chartOfAccounts.find((c: unknown) => c.id === selectedTransaction.chart_account_id)?.name || 'N/A'}</span>
                               <Badge variant="outline" className="text-[10px] font-mono">{chartOfAccounts.find((c: unknown) => c.id === selectedTransaction.chart_account_id)?.code}</Badge>
                            </div>
                          </div>
                          <div className="flex flex-col gap-1">
                            <span className="text-xs text-muted-foreground">Centro de Custo</span>
                            <div className="p-3 rounded-lg bg-background border">
                               <span className="text-sm font-semibold">{costCenters.find((c: unknown) => c.id === selectedTransaction.cost_center_id)?.name || 'N/A'}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="flex items-center gap-2 pb-2 border-b">
                          <CreditCard className="h-4 w-4 text-primary" />
                          <h5 className="text-xs font-bold uppercase tracking-widest">Liquidamento</h5>
                        </div>
                        <div className="space-y-4">
                          <div className="flex flex-col gap-1">
                            <span className="text-xs text-muted-foreground">Forma de Pagamento</span>
                            <div className="p-3 rounded-lg bg-background border">
                               <span className="text-sm font-semibold">{paymentMethods.find((p: unknown) => p.id === selectedTransaction.payment_method_id)?.name || 'N/A'}</span>
                            </div>
                          </div>
                          <div className="flex flex-col gap-1">
                            <span className="text-xs text-muted-foreground">Conta de Origem/Destino</span>
                            <div className="p-3 rounded-lg bg-background border flex items-center gap-2">
                               <Building2 className="h-4 w-4 text-muted-foreground" />
                               <span className="text-sm font-semibold">{bankAccounts.find((b: unknown) => b.id === selectedTransaction.bank_account_id)?.bank_name || 'N/A'}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {selectedTransaction.status === 'pendente' && (
                      <div className="pt-4">
                         <Button
                          className="w-full h-12 bg-green-600 hover:bg-green-700 text-base font-bold shadow-lg shadow-green-900/10"
                          onClick={() => handleSettleEntry(selectedTransaction.id)}
                          disabled={settleCashEntryMutation.isPending}
                        >
                          <CheckCircle2 className="h-5 w-5 mr-2" />
                          MARCAR COMO PAGO / RECEBIDO
                        </Button>
                      </div>
                    )}

                    {selectedTransaction.description && (
                      <div className="pt-4 pb-4">
                         <div className="flex items-center gap-2 pb-2 border-b mb-3">
                          <FileText className="h-4 w-4 text-primary" />
                          <h5 className="text-xs font-bold uppercase tracking-widest">Observações</h5>
                        </div>
                        <div className="p-4 rounded-xl bg-muted/10 border border-dashed border-muted-foreground/20 italic text-muted-foreground text-sm">
                          "{selectedTransaction.description}"
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ) : (
                <div className="h-full min-h-[500px] flex flex-col items-center justify-center text-center p-12 border-2 border-dashed rounded-3xl bg-muted/5 group">
                  <div className="w-20 h-20 bg-muted/30 rounded-full flex items-center justify-center mb-6 shadow-inner group-hover:scale-110 transition-transform">
                    <MousePointerClick className="w-10 h-10 text-muted-foreground/40" />
                  </div>
                  <h3 className="text-xl font-bold text-muted-foreground/80">Selecione um lançamento</h3>
                  <p className="text-sm text-muted-foreground max-w-[320px] mt-2 leading-relaxed">
                    Escolha um item da lista à esquerda para expandir todos os detalhes financeiros, histórico e ações rápidas.
                  </p>
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="contas" className="space-y-4">
          <div className="grid md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-green-600" />
                  Contas a Receber
                </CardTitle>
                <CardDescription>Valores pendentes de clientes - {currentCompany?.name}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {cashEntries.filter(e => (e.type === 'in' || e.type === 'receita') && e.status === 'pendente').length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">
                      Nenhuma conta a receber pendente
                    </p>
                  ) : (
                    cashEntries
                      .filter(e => (e.type === 'in' || e.type === 'receita') && e.status === 'pendente')
                      .map(entry => (
                        <div key={entry.id} className="flex justify-between items-center p-3 border rounded-lg">
                          <div className="flex-1">
                            <p className="font-medium">{entry.description}</p>
                            <p className="text-sm text-muted-foreground">
                              Venc: {entry.payment_date ? formatISODate(entry.payment_date) : 'N/A'}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <p className="font-bold text-green-600">{formatCurrency(parseFloat(entry.amount.toString()))}</p>
                            <Button
                              size="sm"
                              variant="default"
                              className="bg-green-600 hover:bg-green-700"
                              onClick={() => handleSettleEntry(entry.id)}
                              disabled={settleCashEntryMutation.isPending}
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingDown className="h-5 w-5 text-red-600" />
                  Contas a Pagar
                </CardTitle>
                <CardDescription>Valores pendentes para fornecedores - {currentCompany?.name}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {cashEntries.filter(e => (e.type === 'out' || e.type === 'despesa') && e.status === 'pendente').length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">
                      Nenhuma conta a pagar pendente
                    </p>
                  ) : (
                    cashEntries
                      .filter(e => (e.type === 'out' || e.type === 'despesa') && e.status === 'pendente')
                      .map(entry => (
                        <div key={entry.id} className="flex justify-between items-center p-3 border rounded-lg">
                          <div className="flex-1">
                            <p className="font-medium">{entry.description}</p>
                            <p className="text-sm text-muted-foreground">
                              Venc: {entry.payment_date ? formatISODate(entry.payment_date) : 'N/A'}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <p className="font-bold text-red-600">{formatCurrency(parseFloat(entry.amount.toString()))}</p>
                            <Button
                              size="sm"
                              variant="default"
                              className="bg-green-600 hover:bg-green-700"
                              onClick={() => handleSettleEntry(entry.id)}
                              disabled={settleCashEntryMutation.isPending}
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5 text-primary" />
                  Contas Pagas
                </CardTitle>
                <CardDescription>Valores já quitados - {currentCompany?.name}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {cashEntries.filter(e => e.status === 'pago').length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">
                      Nenhuma conta paga registrada
                    </p>
                  ) : (
                    cashEntries
                      .filter(e => e.status === 'pago')
                      .slice(0, 5)
                      .map(entry => (
                        <div key={entry.id} className="flex justify-between items-center p-3 border rounded-lg">
                          <div>
                            <p className="font-medium">{entry.description}</p>
                            <p className="text-sm text-muted-foreground">
                              Pago em: {entry.payment_date ? formatISODate(entry.payment_date) : formatISODate(entry.date)}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className={`font-bold ${(entry.type === 'in' || entry.type === 'receita') ? 'text-green-600' : 'text-red-600'}`}>
                              {formatCurrency(parseFloat(entry.amount.toString()))}
                            </p>
                          </div>
                        </div>
                      ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="bancos" className="space-y-4">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {bankAccounts.length === 0 ? (
              <div className="col-span-full text-center py-12">
                <CreditCard className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">Nenhuma conta bancária cadastrada</h3>
                <p className="text-muted-foreground mb-6">
                  Adicione suas contas bancárias para controle de fluxo de caixa
                </p>
              </div>
            ) : (
              bankAccounts.map((account) => (
                <Card key={account.id}>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <CreditCard className="h-5 w-5" />
                      {account.bank_name}
                    </CardTitle>
                    <CardDescription>
                      Conta {account.account_type} - {account.account_number}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Saldo atual:</span>
                        <span className={`font-bold ${parseFloat(account.current_balance.toString()) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {formatCurrency(parseFloat(account.current_balance.toString()))}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Saldo inicial:</span>
                        <span className="text-sm">{formatCurrency(parseFloat(account.initial_balance.toString()))}</span>
                      </div>
                      {account.agency && (
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">Agência:</span>
                          <span className="text-sm">{account.agency}</span>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="plano-contas" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Plano de Contas - {currentCompany?.name}
              </CardTitle>
              <CardDescription>
                Estrutura de contas cont�beis da empresa
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {chartOfAccounts.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    Nenhuma conta cadastrada
                  </p>
                ) : (
                  chartOfAccounts.map((account) => (
                    <div key={account.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">{account.code} - {account.name}</p>
                        <p className="text-sm text-muted-foreground">{account.category}</p>
                      </div>
                      <Badge variant={account.account_type === 'receita' ? 'default' : 'secondary'}>
                        {account.account_type === 'receita' ? '?? Receita' : 
                         account.account_type === 'despesa' ? '?? Despesa' : 
                         account.account_type === 'ativo' ? '?? Ativo' : '?? Passivo'}
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="centros-custo" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Centros de Custo - {currentCompany?.name}
              </CardTitle>
              <CardDescription>
                Departamentos e projetos para aloca��o de custos
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {costCenters.length === 0 ? (
                  <div className="col-span-full text-center py-8">
                    <p className="text-muted-foreground">
                      Nenhum centro de custo cadastrado
                    </p>
                  </div>
                ) : (
                  costCenters.map((center) => (
                    <Card key={center.id}>
                      <CardHeader>
                        <CardTitle className="text-lg">{center.code}</CardTitle>
                        <CardDescription>{center.name}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground">
                          {center.description || 'Sem descrição'}
                        </p>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="dre" className="space-y-4">
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  DRE Gerencial - {currentCompany?.name}
                </CardTitle>
                <CardDescription>Demonstrativo de Resultado do Exerc�cio</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                    <span className="font-medium">Receitas Operacionais</span>
                    <span className="font-bold text-green-600">{formatCurrency(totals.receitas)}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
                    <span className="font-medium">Despesas Operacionais</span>
                    <span className="font-bold text-red-600">({formatCurrency(totals.despesas)})</span>
                  </div>
                  <div className="border-t pt-3">
                    <div className="flex justify-between items-center p-3 bg-muted/30 dark:bg-muted/20 rounded-lg">
                      <span className="font-bold">Resultado L�quido</span>
                      <span className={`font-bold text-xl ${totals.saldo >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {formatCurrency(totals.saldo)}
                      </span>
                    </div>
                  </div>
                  <div className="text-sm text-muted-foreground text-center mt-4">
                    Base: {cashEntries.length} lan�amentos registrados
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>An�lise por Categoria</CardTitle>
                <CardDescription>Distribui��o por tipo de conta</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {chartOfAccounts
                    .reduce((acc: unknown[], account) => {
                      const entries = cashEntries.filter(e => e.chart_account_id === account.id);
                      const total = entries.reduce((sum, entry) => sum + parseFloat(entry.amount.toString()), 0);
                      if (total > 0) {
                        acc.push({ name: account.name, total, type: account.account_type });
                      }
                      return acc;
                    }, [])
                    .map((item, index) => (
                      <div key={index} className="flex justify-between items-center p-2 border rounded">
                        <span className="text-sm">{item.name}</span>
                        <span className={`font-medium ${item.type === 'receita' ? 'text-green-600' : 'text-red-600'}`}>
                          {formatCurrency(item.total)}
                        </span>
                      </div>
                    ))}
                  {chartOfAccounts.length === 0 && (
                    <p className="text-center text-muted-foreground py-4">
                      Configure o plano de contas para an�lise detalhada
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="configuracoes" className="space-y-4">
          {(() => {
            console.log('🏗️ [Financeiro] Rendering TabsContent: configuracoes');
            return null;
          })()}
          <ConfiguracoesFinanceiras 
            companyId={effectiveCompanyId || ''} 
            companyName={currentCompany?.name}
            sisterCompanyIds={sisterCompanyIds}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Financeiro;