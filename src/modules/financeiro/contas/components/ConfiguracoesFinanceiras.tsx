import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Badge } from "@/core/ui/library/badge";
import { Checkbox } from "@/core/ui/library/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { useForm } from "react-hook-form";
import { useToast } from "@/core/ui/hooks/useToast";
import { HAS_BACKEND, api } from "@/services/api";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";

import { AlertTriangle, Building2, CheckSquare, CreditCard, DollarSign, Edit, Link2, List, Plus, Settings, Target, Trash2, Users } from "lucide-react";

interface ConfiguracoesFinanceirasProps {
  companyId: string;
  companyName?: string;
  sisterCompanyIds?: string[];
  onClearFinancialData?: () => void;
  isClearingData?: boolean;
  isSuperAdmin?: boolean;
}
// Interfaces ... (ChartAccountForm, CostCenterForm, etc. - Keep unchanged or use ...rest if possible, but replace needs full block usually)


interface ChartAccountForm {
  code: string;
  name: string;
  type: string;
  category_id?: string;
  subcategory_id?: string;
  description?: string;
  parent_id?: string;
}

interface CostCenterForm {
  code: string;
  name: string;
  description?: string;
  parent_id?: string;
}

interface MonthlyTargetForm {
  month: number;
  year: number;
  revenue_target?: number;
  sales_target?: number;
  leads_target?: number;
}

interface PaymentMethodForm {
  code: string;
  name: string;
  description?: string;
  requires_bank_account?: boolean;
}

interface BankAccountForm {
  bank_name: string;
  bank_code?: string;
  agency?: string;
  account_number: string;
  account_type: string;
  initial_balance?: number;
}

interface PaymentRuleForm {
  id?: string;
  code?: string;
  name: string;
  installments: number;
  days_interval: number;
  display_name?: string;
  interest_rate?: number;
  description?: string;
  observation?: string;
}

interface CardBrandForm {
  name: string;
  is_active?: boolean;
}

interface MatrixCellConfig {
  is_active: boolean;
  interest_rate: number;
  anticipation_rate: number;
  interest_allocation: 'internal' | 'customer';
  card_brand_id?: string;
}

interface CompanyLookup {
  id: string;
  legal_name: string;
  trade_name: string;
}

const normalizeFinanceText = (value?: string | null) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const deriveChartAccountGroups = (
  account: ChartAccountForm,
  category?: { name?: string | null; account_type?: string | null },
  subcategory?: { name?: string | null }
) => {
  const type = normalizeFinanceText(account.type);
  const name = normalizeFinanceText(account.name);
  const categoryName = normalizeFinanceText(category?.name);
  const subcategoryName = normalizeFinanceText(subcategory?.name);
  const text = `${name} ${categoryName} ${subcategoryName}`;

  if (type === 'receita') {
    const isDeduction = [
      'deducao',
      'desconto',
      'devolucao',
      'cancelamento',
      'imposto',
      'taxa',
      'icms',
      'pis',
      'cofins',
    ].some((term) => text.includes(term));

    return {
      dre_group: isDeduction ? 'Deduções da Receita' : 'Receita Bruta',
      cashflow_group: 'Operacional',
    };
  }

  if (type === 'despesa') {
    const isCost = [
      'custo',
      'compra',
      'materia prima',
      'mercadoria',
      'produto vendido',
      'frete sobre compras',
      'montagem terceirizada',
      'embalagem',
      'perda',
      'avaria',
    ].some((term) => text.includes(term));
    const isFinancial = [
      'financeir',
      'bancari',
      'juros',
      'multa',
      'iof',
      'maquininha',
    ].some((term) => text.includes(term));

    return {
      dre_group: isCost ? 'Custos' : isFinancial ? 'Resultado Financeiro' : 'Despesas Operacionais',
      cashflow_group: isFinancial ? 'Financeiro' : 'Operacional',
    };
  }

  if (type === 'transferencia') {
    return {
      dre_group: null,
      cashflow_group: 'Transferência',
    };
  }

  return {
    dre_group: null,
    cashflow_group: 'Balanço Patrimonial',
  };
};

const CHART_ACCOUNT_TYPE_PREFIX: Record<string, string> = {
  ativo: '1',
  passivo: '2',
  receita: '3',
  despesa: '4',
  transferencia: '5',
};

const CHART_ACCOUNT_TYPE_LABEL: Record<string, string> = {
  ativo: 'Ativo',
  passivo: 'Passivo',
  receita: 'Receita',
  despesa: 'Despesa',
  transferencia: 'Transferência entre Empresas',
};

type ChartCategoryOption = {
  id: string;
  name?: string | null;
  account_type?: string | null;
};

type ChartSubcategoryOption = {
  id: string;
  name?: string | null;
  category_id?: string | null;
};

type ChartAccountOption = {
  code?: string | null;
  type?: string | null;
  category_id?: string | null;
};

type SmartChartClassification = {
  type: string;
  category_id: string;
  subcategory_id?: string;
  code: string;
  confidence: 'alta' | 'media' | 'baixa';
  reason: string;
};

const containsAnyFinanceTerm = (text: string, terms: string[]) =>
  terms.some((term) => text.includes(normalizeFinanceText(term)));

const scoreFinanceName = (name: string | null | undefined, terms: string[]) => {
  const normalizedName = normalizeFinanceText(name);
  return terms.reduce((score, term) => (
    normalizedName.includes(normalizeFinanceText(term)) ? score + 1 : score
  ), 0);
};

const inferChartAccountType = (text: string) => {
  if (containsAnyFinanceTerm(text, ['transferencia', 'transferência', 'entre contas', 'caixa para banco', 'banco para caixa', 'movimentacao bancaria'])) {
    return { type: 'transferencia', confidence: 'alta' as const, reason: 'identificada como movimentação entre contas' };
  }

  if (containsAnyFinanceTerm(text, ['venda', 'receita', 'faturamento', 'servico prestado', 'serviço prestado', 'entrada de cliente', 'comissao recebida'])) {
    return { type: 'receita', confidence: 'alta' as const, reason: 'identificada como entrada/receita operacional' };
  }

  if (containsAnyFinanceTerm(text, ['caixa', 'banco', 'conta corrente', 'aplicacao', 'aplicação', 'estoque', 'receber', 'cartao a receber', 'cartão a receber'])) {
    return { type: 'ativo', confidence: 'media' as const, reason: 'identificada como conta patrimonial de ativo' };
  }

  if (containsAnyFinanceTerm(text, ['emprestimo', 'empréstimo', 'financiamento', 'pagar', 'fornecedor a pagar', 'obrigacao', 'obrigação', 'imposto a recolher'])) {
    return { type: 'passivo', confidence: 'media' as const, reason: 'identificada como obrigação/passivo' };
  }

  return { type: 'despesa', confidence: 'media' as const, reason: 'classificada como despesa por padrão operacional' };
};

const getClassifierTerms = (type: string, text: string) => {
  if (type === 'receita') {
    return ['venda', 'receita', 'faturamento', 'servico', 'serviço', 'cliente', 'produto'];
  }

  if (type === 'transferencia') {
    return ['transferencia', 'transferência', 'banco', 'caixa', 'conta'];
  }

  if (type === 'ativo') {
    return ['caixa', 'banco', 'receber', 'estoque', 'aplicacao', 'aplicação'];
  }

  if (type === 'passivo') {
    return ['pagar', 'fornecedor', 'emprestimo', 'empréstimo', 'financiamento', 'imposto'];
  }

  if (containsAnyFinanceTerm(text, ['salario', 'salário', 'folha', 'ferias', 'férias', 'decimo', 'décimo', 'inss', 'fgts'])) {
    return ['folha', 'salario', 'salário', 'pessoal', 'rh', 'encargo'];
  }
  if (containsAnyFinanceTerm(text, ['imposto', 'tributo', 'simples', 'icms', 'pis', 'cofins', 'iss'])) {
    return ['imposto', 'tributo', 'fiscal', 'taxa'];
  }
  if (containsAnyFinanceTerm(text, ['juros', 'multa', 'tarifa', 'banco', 'maquininha', 'cartao', 'cartão', 'iof'])) {
    return ['financeira', 'bancaria', 'bancária', 'juros', 'tarifa', 'taxa'];
  }
  if (containsAnyFinanceTerm(text, ['compra', 'fornecedor', 'mercadoria', 'materia prima', 'matéria prima', 'produto', 'custo'])) {
    return ['custo', 'compra', 'fornecedor', 'mercadoria', 'produto'];
  }
  if (containsAnyFinanceTerm(text, ['frete', 'entrega', 'transporte'])) {
    return ['frete', 'logistica', 'logística', 'transporte', 'entrega'];
  }
  if (containsAnyFinanceTerm(text, ['marketing', 'trafego', 'tráfego', 'anuncio', 'anúncio', 'publicidade'])) {
    return ['marketing', 'publicidade', 'comercial', 'venda'];
  }
  if (containsAnyFinanceTerm(text, ['aluguel', 'energia', 'agua', 'água', 'internet', 'telefone', 'manutencao', 'manutenção'])) {
    return ['administrativa', 'operacional', 'estrutura', 'ocupacao', 'ocupação'];
  }

  return ['despesa', 'operacional', 'administrativa'];
};

const chooseBestChartCategory = (
  type: string,
  text: string,
  categories: ChartCategoryOption[]
) => {
  const terms = getClassifierTerms(type, text);
  const categoryType = type === 'transferencia' ? 'ativo' : type;
  const candidates = categories.filter((category) => category.account_type === categoryType);
  if (candidates.length === 0) return undefined;

  const ranked = candidates
    .map((category) => ({ category, score: scoreFinanceName(category.name, terms) }))
    .sort((a, b) => b.score - a.score || String(a.category.name || '').localeCompare(String(b.category.name || '')));

  return ranked[0]?.category;
};

const chooseBestChartSubcategory = (
  text: string,
  categoryId: string,
  subcategories: ChartSubcategoryOption[]
) => {
  const terms = [
    ...text.split(/\s+/).filter((part) => part.length > 3),
    'venda',
    'compra',
    'imposto',
    'salario',
    'salário',
    'frete',
    'banco',
    'marketing',
  ];
  const candidates = subcategories.filter((subcategory) => subcategory.category_id === categoryId);
  if (candidates.length === 0) return undefined;

  const ranked = candidates
    .map((subcategory) => ({ subcategory, score: scoreFinanceName(subcategory.name, terms) }))
    .sort((a, b) => b.score - a.score || String(a.subcategory.name || '').localeCompare(String(b.subcategory.name || '')));

  return ranked[0]?.score > 0 ? ranked[0].subcategory : undefined;
};

const generateNextChartAccountCode = (
  type: string,
  categoryId: string,
  accounts: ChartAccountOption[]
) => {
  const basePrefix = CHART_ACCOUNT_TYPE_PREFIX[type] || '9';
  const usedCodes = new Set(accounts.map((account) => String(account.code || '').trim()).filter(Boolean));
  const sameCategoryAccounts = accounts.filter((account) => account.type === type && account.category_id === categoryId);
  const allTypeAccounts = accounts.filter((account) => account.type === type);

  const existingCategoryNumber = sameCategoryAccounts
    .map((account) => String(account.code || '').match(new RegExp(`^${basePrefix}\\.(\\d+)\\.`))?.[1])
    .find(Boolean);

  const usedCategoryNumbers = allTypeAccounts
    .map((account) => Number(String(account.code || '').match(new RegExp(`^${basePrefix}\\.(\\d+)\\.`))?.[1] || 0))
    .filter((value) => Number.isFinite(value) && value > 0);

  const categoryNumber = Number(existingCategoryNumber || 0) || (Math.max(0, ...usedCategoryNumbers) + 1);
  const codePrefix = `${basePrefix}.${categoryNumber}`;
  const nextNumber = sameCategoryAccounts.reduce((max, account) => {
    const code = String(account.code || '');
    const match = code.match(new RegExp(`^${codePrefix.replace('.', '\\.')}\\.(\\d+)$`));
    return Math.max(max, Number(match?.[1] || 0));
  }, 0) + 1;

  let sequence = nextNumber;
  let candidate = `${codePrefix}.${String(sequence).padStart(2, '0')}`;
  while (usedCodes.has(candidate)) {
    sequence += 1;
    candidate = `${codePrefix}.${String(sequence).padStart(2, '0')}`;
  }

  return candidate;
};

const classifyChartAccount = (
  rawText: string,
  categories: ChartCategoryOption[],
  subcategories: ChartSubcategoryOption[],
  accounts: ChartAccountOption[]
): SmartChartClassification | null => {
  const text = normalizeFinanceText(rawText);
  if (text.length < 3) return null;

  const typeResult = inferChartAccountType(text);
  const category = chooseBestChartCategory(typeResult.type, text, categories);
  if (!category?.id) return null;

  const subcategory = chooseBestChartSubcategory(text, category.id, subcategories);
  const code = generateNextChartAccountCode(typeResult.type, category.id, accounts);

  return {
    type: typeResult.type,
    category_id: category.id,
    subcategory_id: subcategory?.id,
    code,
    confidence: category ? typeResult.confidence : 'baixa',
    reason: typeResult.reason,
  };
};

export const ConfiguracoesFinanceiras = ({ 
  companyId, 
  companyName, 
  sisterCompanyIds,
  onClearFinancialData,
  isClearingData,
  isSuperAdmin = false
}: ConfiguracoesFinanceirasProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  
  const selectedTab = searchParams.get('config_tab') || "plano-contas";
  const setSelectedTab = (value: string) => {
    setSearchParams(prev => {
      prev.set('config_tab', value);
      return prev;
    });
  };

  const [editingItem, setEditingItem] = useState<unknown>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [resetConfirmation, setResetConfirmation] = useState("");
  
  // Matrix Local State
  // Stores "methodId|ruleId|brandId" -> Config
  const [matrixState, setMatrixState] = useState<Map<string, MatrixCellConfig>>(new Map());
  const [hasChanges, setHasChanges] = useState(false);

  // 🔒 Isolamento vs Compartilhamento
  // Para configurações estruturais (Categorias, Subcategorias), queremos ver o Grupo todo (Shared).
  // Para dados operacionais (Contas Bancárias), queremos ver apenas a empresa atual.
  const sharedScopeIds = sisterCompanyIds && sisterCompanyIds.length > 0 
    ? Array.from(new Set([...sisterCompanyIds, companyId])) 
    : [companyId];

  // Forms
  const { register: registerAccount, handleSubmit: handleSubmitAccount, reset: resetAccount, setValue: setAccountValue, watch: watchAccount } = useForm<ChartAccountForm>();
  const { register: registerCenter, handleSubmit: handleSubmitCenter, reset: resetCenter } = useForm<CostCenterForm>();
  const { register: registerTarget, handleSubmit: handleSubmitTarget, reset: resetTarget, setValue: setTargetValue } = useForm<MonthlyTargetForm>();
  const { register: registerPayment, handleSubmit: handleSubmitPayment, reset: resetPayment } = useForm<PaymentMethodForm>();
  const { register: registerBank, handleSubmit: handleSubmitBank, reset: resetBank, setValue: setBankValue, watch: watchBank } = useForm<BankAccountForm>({
    defaultValues: {
      account_type: 'corrente',
      initial_balance: 0
    }
  });
  
  // Cache de nomes de empresas para exibição
  const { data: companiesMap = {} } = useQuery({
    queryKey: ['companies-map', sharedScopeIds],
    queryFn: async () => {
      try {
        if (HAS_BACKEND) {
          const { data } = await api.get('/companies/lookup', {
            params: { ids: sharedScopeIds.join(',') }
          });

          const map: Record<string, { legal_name: string; trade_name: string }> = {};
          data?.forEach((c: CompanyLookup) => {
            map[c.id] = c;
          });
          return map;
        }

        const { data, error } = await supabase
          .from('vw_core_companies')
          .select('id, legal_name, trade_name')
          .in('id', sharedScopeIds);
        if (error) throw error;

        const map: Record<string, { legal_name: string; trade_name: string }> = {};
        data?.forEach((c: CompanyLookup) => {
          map[c.id] = c;
        });
        return map;
      } catch (error) {
        console.error('Error fetching companies map:', error);
        return {};
      }
    },
    enabled: sharedScopeIds.length > 0
  });

  const { register: registerRule, handleSubmit: handleSubmitRule, reset: resetRule } = useForm<PaymentRuleForm>({
    defaultValues: { code: '', name: '', installments: 1, days_interval: 0, interest_rate: 0, display_name: '', description: '', observation: '' }
  });

  const { register: registerBrand, handleSubmit: handleSubmitBrand, reset: resetBrand } = useForm<CardBrandForm>();

  // Local state for Category Standard Management
  const [newCatName, setNewCatName] = useState("");
  const [newCatType, setNewCatType] = useState("receita");
  const [newSubName, setNewSubName] = useState("");
  const [selectedCatId, setSelectedCatId] = useState("");
  const selectedAccountType = watchAccount("type");
  const selectedAccountCategoryId = watchAccount("category_id");
  const watchedAccountName = watchAccount("name");
  const watchedAccountDescription = watchAccount("description");

  // Queries - ✅ ATUALIZADO: Buscar configurações do grupo (sisterCompanyIds)
  const { data: chartOfAccounts = [], isLoading: loadingAccounts } = useQuery({
    queryKey: ['chart-of-accounts', sharedScopeIds],
    queryFn: async () => {
      try {
        if (HAS_BACKEND) {
          const { data } = await api.get('/finance/chart-accounts');
          return data;
        }
        const { data, error } = await supabase
          .from('vw_mod_finance_chart_of_accounts')
          .select('*')
          .in('hub_company_id', sharedScopeIds)
          .order('code');
        if (error) throw error;
        return data || [];
      } catch (error) {
        console.error('Error fetching chart accounts:', error);
        return [];
      }
    },
    enabled: !!companyId
  });

  const { data: costCenters = [] } = useQuery({
    queryKey: ['cost-centers', sharedScopeIds],
    queryFn: async () => {
      try {
        if (HAS_BACKEND) {
          const { data } = await api.get('/finance/cost-centers');
          return data;
        }
        const { data, error } = await supabase
          .from('vw_mod_finance_cost_centers')
          .select('*')
          .in('hub_company_id', sharedScopeIds)
          .order('name');
        if (error) throw error;
        return data || [];
      } catch (error) {
        console.error('Error fetching cost centers:', error);
        return [];
      }
    },
    enabled: !!companyId
  });

  const { data: monthlyTargets = [] } = useQuery({
    queryKey: ['monthly-targets', sharedScopeIds],
    queryFn: async () => {
      try {
        if (HAS_BACKEND) {
          const { data } = await api.get('/finance/monthly-targets');
          return data;
        }
        const { data, error } = await supabase
          .from('vw_mod_finance_monthly_targets')
          .select('*')
          .in('hub_company_id', sharedScopeIds)
          .order('year', { ascending: false });
        if (error) throw error;
        return data ?? [];
      } catch (error) {
        console.error('Error fetching monthly targets:', error);
        return [];
      }
    },
    enabled: !!companyId
  });

  const { data: paymentMethods = [] } = useQuery({
    queryKey: ['payment-methods', companyId],
    queryFn: async () => {
      try {
        if (HAS_BACKEND) {
          const { data } = await api.get('/finance/payment-methods');
          return data;
        }
        const { data, error } = await supabase
          .from('vw_mod_finance_payment_methods')
          .select('*')
          .eq('hub_company_id', companyId)
          .order('name');
        if (error) throw error;
        return data || [];
      } catch (error) {
        console.error('Error fetching payment methods:', error);
        return [];
      }
    },
    enabled: !!companyId
  });

  const { data: bankAccounts = [] } = useQuery({
    queryKey: ['bank-accounts', companyId],
    queryFn: async () => {
      try {
        if (HAS_BACKEND) {
          const { data } = await api.get('/finance/bank-accounts');
          return data;
        }
        const { data, error } = await supabase
          .from('vw_mod_finance_bank_accounts')
          .select('*')
          .eq('hub_company_id', companyId)
          .order('bank_name');
        if (error) throw error;
        return data || [];
      } catch (error) {
        console.error('Error fetching bank accounts:', error);
        return [];
      }
    },
    enabled: !!companyId,
  });

  const { data: paymentRules = [] } = useQuery({
    queryKey: ['payment-rules', companyId],
    queryFn: async () => {
      try {
        if (HAS_BACKEND) {
          const { data } = await api.get('/finance/payment-rules');
          return data;
        }
        const { data, error } = await supabase
          .from('vw_mod_finance_payment_rules')
          .select('*')
          .eq('hub_company_id', companyId)
          .order('name');
        if (error) throw error;
        return data || [];
      } catch (error) {
        console.error('Error fetching payment rules:', error);
        return [];
      }
    },
    enabled: !!companyId
  });

  const { data: paymentConfigs = [] } = useQuery({
    queryKey: ['payment-configs', companyId],
    queryFn: async () => {
      try {
        if (HAS_BACKEND) {
          const { data } = await api.get('/finance/payment-configurations');
          return data;
        }
        const { data, error } = await supabase
          .from('vw_mod_finance_payment_configurations')
          .select('*')
          .eq('hub_company_id', companyId);
        if (error) throw error;
        return data || [];
      } catch (error) {
        console.error('Error fetching payment configurations:', error);
        return [];
      }
    },
    enabled: !!companyId
  });

  const { data: cardBrands = [] } = useQuery({
    queryKey: ['card-brands', companyId],
    queryFn: async () => {
      try {
        if (HAS_BACKEND) {
          const { data } = await api.get('/finance/card-brands');
          return data;
        }
        const { data, error } = await supabase
          .from('vw_mod_finance_card_brands')
          .select('*')
          .order('name');
        if (error) throw error;
        return data || [];
      } catch (error) {
        console.error('Error fetching card brands:', error);
        return []; // Fallback if table doesn't exist yet
      }
    },
    enabled: !!companyId
  });

  const { data: chartCategories = [] } = useQuery({
    queryKey: ['chart-categories', sharedScopeIds],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vw_mod_finance_chart_categories')
        .select('*')
        .in('hub_company_id', sharedScopeIds)
        .order('name', { ascending: true });
      if (error) { console.error('Error fetching chart categories:', error); throw error; }
      return data || [];
    },
    enabled: !!companyId
  });

  const { data: chartSubcategories = [] } = useQuery({
    queryKey: ['chart-subcategories', sharedScopeIds],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vw_mod_finance_chart_subcategories')
        .select('*')
        .in('hub_company_id', sharedScopeIds)
        .order('name', { ascending: true });
      if (error) { console.error('Error fetching chart subcategories:', error); throw error; }
      return data || [];
    },
    enabled: !!companyId
  });

  const filteredChartCategories = useMemo(() => {
    if (!selectedAccountType) return chartCategories;
    return chartCategories.filter((cat: { account_type?: string | null }) => cat.account_type === selectedAccountType);
  }, [chartCategories, selectedAccountType]);

  const filteredChartSubcategories = useMemo(() => {
    if (!selectedAccountCategoryId) return [];
    return chartSubcategories.filter((sub: { category_id?: string | null }) => sub.category_id === selectedAccountCategoryId);
  }, [chartSubcategories, selectedAccountCategoryId]);

  const smartAccountClassification = useMemo(() => {
    return classifyChartAccount(
      `${watchedAccountName || ''} ${watchedAccountDescription || ''}`,
      chartCategories,
      chartSubcategories,
      chartOfAccounts
    );
  }, [watchedAccountName, watchedAccountDescription, chartCategories, chartSubcategories, chartOfAccounts]);

  useEffect(() => {
    if (editingItem?.itemKind === 'account' || !smartAccountClassification) return;

    setAccountValue("type", smartAccountClassification.type);
    setAccountValue("category_id", smartAccountClassification.category_id);
    setAccountValue("subcategory_id", smartAccountClassification.subcategory_id || "");
    setAccountValue("code", smartAccountClassification.code);
  }, [smartAccountClassification, setAccountValue, editingItem]);

  const buildChartAccountPayload = (data: ChartAccountForm) => {
    const category = chartCategories.find((cat: { id: string }) => cat.id === data.category_id);
    const subcategory = chartSubcategories.find((sub: { id: string }) => sub.id === data.subcategory_id);
    const groups = deriveChartAccountGroups(data, category, subcategory);
    return {
      ...data,
      subcategory_id: data.subcategory_id || null,
      ...groups,
    };
  };

  // Sync Matrix State when data loads
  useEffect(() => {
    if (paymentConfigs && !hasChanges && matrixState.size === 0 && paymentConfigs.length > 0) {
      const active = new Map<string, MatrixCellConfig>();
      paymentConfigs.forEach((c: unknown) => {
        const key = `${c.payment_method_id}|${c.payment_rule_id}|${c.card_brand_id || 'none'}`;
        active.set(key, {
          is_active: c.is_active,
          interest_rate: c.interest_rate || 0,
          anticipation_rate: c.anticipation_rate || 0,
          interest_allocation: c.interest_allocation || 'internal',
          card_brand_id: c.card_brand_id
        });
      });
      setMatrixState(active);
    }
  }, [paymentConfigs, hasChanges, matrixState.size]);

  // Note: Realtime subscriptions for chart of accounts/categories/subcategories
  // are no longer needed since we're using API-first architecture with React Query
  // invalidation on mutations


  // Mutations
  const handleCreateSmartAccount = (data: ChartAccountForm) => {
    const classification = smartAccountClassification || classifyChartAccount(
      `${data.name || ''} ${data.description || ''}`,
      chartCategories,
      chartSubcategories,
      chartOfAccounts
    );

    if (!classification) {
      toast({
        title: "Não consegui classificar esta conta",
        description: "Revise o nome/descrição ou cadastre uma categoria padronizada compatível antes de salvar.",
        variant: "destructive",
      });
      return;
    }

    createAccountMutation.mutate({
      ...data,
      type: classification.type,
      category_id: classification.category_id,
      subcategory_id: classification.subcategory_id || "",
      code: classification.code,
    });
  };

  const createAccountMutation = useMutation({
    mutationFn: async (data: ChartAccountForm) => {
      const payload = buildChartAccountPayload(data);
      if (HAS_BACKEND) {
        const { data: result } = await api.post('/finance/chart-accounts', payload);
        return result;
      }
      const { data: result, error } = await supabase
        .schema('mod_finance')
        .from('chart_of_accounts')
        .insert({ ...payload, hub_company_id: companyId })
        .select()
        .single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      toast({ title: "Conta criada com sucesso!" });
      resetAccount();
      queryClient.invalidateQueries({ queryKey: ['chart-of-accounts'] });
    },
    onError: (error: unknown) => {
      toast({ title: "Erro ao criar conta", description: (error as Error).message, variant: "destructive" });
    }
  });

  const createCategoryMutation = useMutation({
    mutationFn: async (data: { name: string; account_type: string }) => {
      const { data: result, error } = await supabase
        .from('vw_mod_finance_chart_categories')
        .insert([{ ...data, hub_company_id: companyId }])
        .select()
        .single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      toast({ title: "Categoria criada!" });
      queryClient.invalidateQueries({ queryKey: ['chart-categories'] });
    },
    onError: (e: unknown) => toast({ title: "Erro", description: (e as Error).message, variant: "destructive" })
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('vw_mod_finance_chart_categories')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Categoria removida" });
      queryClient.invalidateQueries({ queryKey: ['chart-categories'] });
    },
    onError: (e: unknown) => toast({ title: "Erro", description: (e as Error).message, variant: "destructive" })
  });

  const createSubcategoryMutation = useMutation({
    mutationFn: async (data: { name: string; category_id: string }) => {
      const { data: result, error } = await supabase
        .from('vw_mod_finance_chart_subcategories')
        .insert([{ ...data, hub_company_id: companyId }])
        .select()
        .single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      toast({ title: "Subcategoria criada!" });
      queryClient.invalidateQueries({ queryKey: ['chart-subcategories'] });
    },
    onError: (e: unknown) => toast({ title: "Erro", description: (e as Error).message, variant: "destructive" })
  });

  const deleteSubcategoryMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('vw_mod_finance_chart_subcategories')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Subcategoria removida" });
      queryClient.invalidateQueries({ queryKey: ['chart-subcategories'] });
    },
    onError: (e: unknown) => toast({ title: "Erro", description: (e as Error).message, variant: "destructive" })
  });

  const createCostCenterMutation = useMutation({
    mutationFn: async (data: CostCenterForm) => {
      if (HAS_BACKEND) {
        const { data: result } = await api.post('/finance/cost-centers', data);
        return result;
      }
      const { data: result, error } = await supabase.from('vw_mod_finance_cost_centers').insert({ ...data, hub_company_id: companyId }).select().single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      toast({ title: "Centro de custo criado com sucesso!" });
      resetCenter();
      queryClient.invalidateQueries({ queryKey: ['cost-centers'] });
    },
    onError: (error: unknown) => {
      toast({ title: "Erro ao criar centro de custo", description: (error as Error).message, variant: "destructive" });
    }
  });

  const createTargetMutation = useMutation({
    mutationFn: async (data: MonthlyTargetForm) => {
      if (HAS_BACKEND) {
        const { data: result } = await api.post('/finance/monthly-targets', data);
        return result;
      }
      const { data: result, error } = await supabase
        .from('vw_mod_finance_monthly_targets')
        .insert({ ...data, id: crypto.randomUUID(), hub_company_id: companyId })
        .select()
        .single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      toast({ title: "Meta criada com sucesso!" });
      resetTarget();
      queryClient.invalidateQueries({ queryKey: ['monthly-targets'] });
    },
    onError: (error: unknown) => {
      toast({ title: "Erro ao criar meta", description: (error as Error).message, variant: "destructive" });
    }
  });
  const createPaymentMethodMutation = useMutation({
    mutationFn: async (data: PaymentMethodForm) => {
      if (HAS_BACKEND) {
        const { data: result } = await api.post('/finance/payment-methods', data);
        return result;
      }
      const { data: result, error } = await supabase.from('vw_mod_finance_payment_methods').insert({ ...data, hub_company_id: companyId }).select().single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      toast({ title: "Forma de pagamento criada com sucesso!" });
      resetPayment();
      queryClient.invalidateQueries({ queryKey: ['payment-methods'] });
      queryClient.invalidateQueries({ queryKey: ['payment-methods', companyId] });
    },
    onError: (error: unknown) => {
      toast({ title: "Erro ao criar forma de pagamento", description: (error as Error).message, variant: "destructive" });
    }
  });

  const createBankAccountMutation = useMutation({
    mutationFn: async (data: BankAccountForm) => {
      if (HAS_BACKEND) {
        const { data: result } = await api.post('/finance/bank-accounts', data);
        return result;
      }
      const { data: result, error } = await supabase.from('vw_mod_finance_bank_accounts').insert({ ...data, hub_company_id: companyId, company_id: companyId }).select().single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      toast({ title: "Conta bancária criada com sucesso!" });
      resetBank();
      queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : 'Erro desconhecido';
      toast({ title: "Erro ao criar conta bancária", description: message, variant: "destructive" });
    },
  });

  const createPaymentRuleMutation = useMutation({
    mutationFn: async (data: PaymentRuleForm) => {
      // Cálculo robusto do próximo código: Max(code) + 1
      const numericCodes = paymentRules
        .map((r: unknown) => parseInt(r.code || "0", 10))
        .filter((n: number) => !isNaN(n));

      const maxCode = numericCodes.length > 0 ? Math.max(...numericCodes) : 0;
      const nextCode = String(maxCode + 1).padStart(3, '0');

      const payload = { ...data, code: data.code || nextCode };
      if (HAS_BACKEND) {
        const { data: result } = await api.post('/finance/payment-rules', payload);
        return result;
      }
      const { data: result, error } = await supabase.from('vw_mod_finance_payment_rules').insert({ ...payload, hub_company_id: companyId }).select().single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      toast({ title: "Regra criada!" });
      resetRule();
      queryClient.invalidateQueries({ queryKey: ['payment-rules'] });
    },
    onError: (e: unknown) => toast({ title: "Erro", description: (e as Error).message, variant: "destructive" })
  });

  const createCardBrandMutation = useMutation({
    mutationFn: async (data: CardBrandForm) => {
      if (HAS_BACKEND) {
        const { data: result } = await api.post('/finance/card-brands', data);
        return result;
      }
      const { data: result, error } = await supabase.from('vw_mod_finance_card_brands').insert({ ...data, hub_company_id: companyId, is_active: true }).select().single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      toast({ title: "Bandeira criada!" });
      resetBrand();
      queryClient.invalidateQueries({ queryKey: ['card-brands'] });
    },
    onError: (e: unknown) => toast({ title: "Erro", description: (e as Error).message, variant: "destructive" })
  });

  const saveMatrixMutation = useMutation({
    mutationFn: async () => {
      const updates: unknown[] = [];
      // Iterate all combinations: Method x Rule x Brand
      paymentMethods.forEach((method: unknown) => {
        paymentRules.forEach((rule: unknown) => {
           // For non-card methods, we use 'none' as brandId in state
           // If it's a card method, we might want to iterate brands
           const brandsToIterate = method.name.toLowerCase().includes('cartão')
             ? (cardBrands.length > 0 ? cardBrands : [{ id: null }])
             : [{ id: null }];

           brandsToIterate.forEach((brand: unknown) => {
              const brandId = brand.id;
              const key = `${method.id}|${rule.id}|${brandId || 'none'}`;
              const config = matrixState.get(key);

              if (config && config.is_active) {
                updates.push({
                  payment_method_id: method.id,
                  payment_rule_id: rule.id,
                  card_brand_id: brandId,
                  is_active: true,
                  interest_rate: config.interest_rate || 0,
                  anticipation_rate: config.anticipation_rate || 0,
                  interest_allocation: config.interest_allocation || 'internal'
                });
              } else {
                updates.push({
                  payment_method_id: method.id,
                  payment_rule_id: rule.id,
                  card_brand_id: brandId,
                  is_active: false
                });
              }
           });
        });
      });

      if (HAS_BACKEND) {
        const { data } = await api.post('/finance/payment-configurations/batch-upsert', { configurations: updates });
        return data;
      }
      for (const cfg of updates) {
        await supabase.from('vw_mod_finance_payment_configurations').upsert({ ...cfg, hub_company_id: companyId });
      }
      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payment-configs'] });
      queryClient.invalidateQueries({ queryKey: ['payment-conditions'] });
      setHasChanges(false);
      toast({ title: "Matriz salva com sucesso!" });
    },
    onError: (e: unknown) => toast({ title: "Erro ao salvar matriz", description: (e as Error).message, variant: "destructive" })
  });

  const deleteRuleMutation = useMutation({
    mutationFn: async (id: string) => {
      if (HAS_BACKEND) {
        const { data } = await api.delete(`/finance/payment-rules/${id}`);
        return data;
      }
      const { error } = await supabase.from('vw_mod_finance_payment_rules').delete().eq('id', id);
      if (error) throw error;
      return { success: true };
    },
    onSuccess: () => {
      toast({ title: "Regra removida" });
      queryClient.invalidateQueries({ queryKey: ['payment-rules'] });
    },
    onError: (e: unknown) => toast({ title: "Erro", description: (e as Error).message, variant: "destructive" })
  });

  // Edit mutations
  const updateAccountMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: ChartAccountForm }) => {
      const payload = buildChartAccountPayload(data);
      if (HAS_BACKEND) {
        const { data: result } = await api.put(`/finance/chart-accounts/${id}`, payload);
        return result;
      }
      const { data: result, error } = await supabase
        .schema('mod_finance')
        .from('chart_of_accounts')
        .update(payload).eq('id', id).select().single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      toast({ title: "Conta atualizada com sucesso!" });
      setEditDialogOpen(false);
      setEditingItem(null);
      queryClient.invalidateQueries({ queryKey: ['chart-of-accounts'] });
    },
    onError: (error: unknown) => {
      toast({ title: "Erro ao atualizar conta", description: (error as Error).message, variant: "destructive" });
    }
  });

  const updateCostCenterMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: CostCenterForm }) => {
      if (HAS_BACKEND) {
        const { data: result } = await api.put(`/finance/cost-centers/${id}`, data);
        return result;
      }
      const { data: result, error } = await supabase
        .from('vw_mod_finance_cost_centers')
        .update(data).eq('id', id).select().single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      toast({ title: "Centro de custo atualizado com sucesso!" });
      setEditDialogOpen(false);
      setEditingItem(null);
      queryClient.invalidateQueries({ queryKey: ['cost-centers'] });
    },
    onError: (error: unknown) => {
      toast({ title: "Erro ao atualizar centro de custo", description: (error as Error).message, variant: "destructive" });
    }
  });

  const updatePaymentMethodMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: PaymentMethodForm }) => {
      if (HAS_BACKEND) {
        const { data: result } = await api.put(`/finance/payment-methods/${id}`, data);
        return result;
      }
      const { data: result, error } = await supabase
        .from('vw_mod_finance_payment_methods')
        .update(data).eq('id', id).select().single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      toast({ title: "Forma de pagamento atualizada com sucesso!" });
      setEditDialogOpen(false);
      setEditingItem(null);
      queryClient.invalidateQueries({ queryKey: ['payment-methods'] });
    },
    onError: (error: unknown) => {
      toast({ title: "Erro ao atualizar forma de pagamento", description: (error as Error).message, variant: "destructive" });
    }
  });

  const updateBankAccountMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: BankAccountForm }) => {
      if (HAS_BACKEND) {
        const { data: result } = await api.put(`/finance/bank-accounts/${id}`, data);
        return result;
      }
      const { data: result, error } = await supabase
        .from('vw_mod_finance_bank_accounts')
        .update(data).eq('id', id).select().single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      toast({ title: "Conta bancária atualizada com sucesso!" });
      setEditDialogOpen(false);
      setEditingItem(null);
      queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
    },
    onError: (error: unknown) => {
      toast({ title: "Erro ao atualizar conta bancária", description: (error as Error).message, variant: "destructive" });
    }
  });


  const updatePaymentRuleMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: PaymentRuleForm }) => {
      const payload = {
        ...data,
        display_name: data.display_name,
        interest_rate: data.interest_rate || 0,
        description: data.description,
        observation: data.observation
      };
      if (HAS_BACKEND) {
        const { data: result } = await api.put(`/finance/payment-rules/${id}`, payload);
        return result;
      }
      const { data: result, error } = await supabase
        .from('vw_mod_finance_payment_rules')
        .update(payload).eq('id', id).select().single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      toast({ title: "Regra atualizada com sucesso!" });
      setEditDialogOpen(false);
      setEditingItem(null);
      queryClient.invalidateQueries({ queryKey: ['payment-rules'] });
    },
    onError: (error: unknown) => {
      toast({ title: "Erro ao atualizar regra", description: (error as Error).message, variant: "destructive" });
    }
  });

  // Delete mutations
  const deleteAccountMutation = useMutation({
    mutationFn: async (id: string) => {
      if (HAS_BACKEND) {
        const { data } = await api.delete(`/finance/chart-accounts/${id}`);
        return data;
      }
      const { error } = await supabase.from('vw_mod_finance_chart_of_accounts').delete().eq('id', id);
      if (error) throw error;
      return { success: true };
    },
    onSuccess: () => {
      toast({ title: "Conta excluída com sucesso!" });
      queryClient.invalidateQueries({ queryKey: ['chart-of-accounts'] });
    },
    onError: (error: unknown) => {
      toast({ title: "Erro ao excluir conta", description: (error as Error).message, variant: "destructive" });
    }
  });

  const deleteCostCenterMutation = useMutation({
    mutationFn: async (id: string) => {
      if (HAS_BACKEND) {
        const { data } = await api.delete(`/finance/cost-centers/${id}`);
        return data;
      }
      const { error } = await supabase.from('vw_mod_finance_cost_centers').delete().eq('id', id);
      if (error) throw error;
      return { success: true };
    },
    onSuccess: () => {
      toast({ title: "Centro de custo excluído com sucesso!" });
      queryClient.invalidateQueries({ queryKey: ['cost-centers'] });
    },
    onError: (error: unknown) => {
      toast({ title: "Erro ao excluir centro de custo", description: (error as Error).message, variant: "destructive" });
    }
  });

  const deletePaymentMethodMutation = useMutation({
    mutationFn: async (id: string) => {
      if (HAS_BACKEND) {
        const { data } = await api.delete(`/finance/payment-methods/${id}`);
        return data;
      }
      const { error } = await supabase.from('vw_mod_finance_payment_methods').delete().eq('id', id);
      if (error) throw error;
      return { success: true };
    },
    onSuccess: () => {
      toast({ title: "Forma de pagamento excluída com sucesso!" });
      queryClient.invalidateQueries({ queryKey: ['payment-methods'] });
    },
    onError: (error: unknown) => {
      toast({ title: "Erro ao excluir forma de pagamento", description: (error as Error).message, variant: "destructive" });
    }
  });

  const deleteBankAccountMutation = useMutation({
    mutationFn: async (id: string) => {
      if (HAS_BACKEND) {
        const { data } = await api.delete(`/finance/bank-accounts/${id}`);
        return data;
      }
      const { error } = await supabase.from('vw_mod_finance_bank_accounts').delete().eq('id', id);
      if (error) throw error;
      return { success: true };
    },
    onSuccess: () => {
      toast({
        title: "Conta bancária excluída com sucesso!",
        description: "Os lançamentos vinculados foram mantidos sem vinculação de conta."
      });
      queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['cash-entries'] });
    },
    onError: (error: unknown) => {
      toast({
        title: "Erro ao excluir conta bancária",
        description: (error as Error).message,
        variant: "destructive"
      });
    }
  });

  // Helper functions
  const handleEditItem = (item: unknown, type: string) => {
    setEditingItem({ ...(item as Record<string, unknown>), itemKind: type });
    setEditDialogOpen(true);

    // Reset appropriate form to populate fields
    if (type === 'account') resetAccount(item);
    if (type === 'costCenter') resetCenter(item);
    if (type === 'paymentMethod') resetPayment(item);
    if (type === 'bankAccount') resetBank(item);
    if (type === 'paymentRule') resetRule(item);
  };

  const handleSubmitEdit = (data: unknown) => {
    if (!editingItem) return;
    
    const { id, itemKind } = editingItem as { id: string; itemKind: string };
    
    switch (itemKind) {
      case 'account':
        updateAccountMutation.mutate({ id, data });
        break;
      case 'costCenter':
        updateCostCenterMutation.mutate({ id, data });
        break;
      case 'paymentMethod':
        updatePaymentMethodMutation.mutate({ id, data });
        break;
      case 'bankAccount':
        updateBankAccountMutation.mutate({ id, data });
        break;
      case 'paymentRule':
        updatePaymentRuleMutation.mutate({ id, data });
        break;
    }
  };

  const handleDeleteItem = (id: string, type: string) => {
    if (!confirm('Tem certeza que deseja excluir este item?')) return;
    
    switch (type) {
      case 'account':
        deleteAccountMutation.mutate(id);
        break;
      case 'costCenter':
        deleteCostCenterMutation.mutate(id);
        break;
      case 'paymentMethod':
        deletePaymentMethodMutation.mutate(id);
        break;
      case 'bankAccount':
        deleteBankAccountMutation.mutate(id);
        break;
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  const getMonthName = (month: number) => {
    const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    return months[month - 1];
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Settings className="h-6 w-6" />
            Configurações Financeiras
          </h2>
          <p className="text-muted-foreground">
            Configure plano de contas, centros de custo e metas para {companyName}
          </p>
        </div>

      </div>

      <Tabs value={selectedTab} onValueChange={setSelectedTab}>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          
          {/* Menu Lateral */}
          <div className="md:col-span-1">
            <Card>
              <CardContent className="p-2">
                <TabsList className="flex flex-col h-auto w-full bg-transparent gap-1 p-0">
                  <TabsTrigger value="metas" className="w-full justify-start px-3 py-2 data-[state=active]:bg-primary/10 data-[state=active]:text-primary border border-transparent data-[state=active]:border-primary/20">
                    <Target className="h-4 w-4 mr-2" />
                    Metas
                  </TabsTrigger>
                  <TabsTrigger value="plano-contas" className="w-full justify-start px-3 py-2 data-[state=active]:bg-primary/10 data-[state=active]:text-primary border border-transparent data-[state=active]:border-primary/20">
                    <Users className="h-4 w-4 mr-2" />
                    Plano de Contas
                  </TabsTrigger>
                  <TabsTrigger value="centros-custo" className="w-full justify-start px-3 py-2 data-[state=active]:bg-primary/10 data-[state=active]:text-primary border border-transparent data-[state=active]:border-primary/20">
                    <Building2 className="h-4 w-4 mr-2" />
                    Centros de Custo
                  </TabsTrigger>
                  <TabsTrigger value="contas-bancarias" className="w-full justify-start px-3 py-2 data-[state=active]:bg-primary/10 data-[state=active]:text-primary border border-transparent data-[state=active]:border-primary/20">
                    <DollarSign className="h-4 w-4 mr-2" />
                    Contas Bancárias
                  </TabsTrigger>
                  <TabsTrigger value="formas-pagamento" className="w-full justify-start px-3 py-2 data-[state=active]:bg-primary/10 data-[state=active]:text-primary border border-transparent data-[state=active]:border-primary/20">
                    <CreditCard className="h-4 w-4 mr-2" />
                    Formas de Pagamento
                  </TabsTrigger>
                  <TabsTrigger value="condicoes-pagamento" className="w-full justify-start px-3 py-2 data-[state=active]:bg-primary/10 data-[state=active]:text-primary border border-transparent data-[state=active]:border-primary/20">
                    <CheckSquare className="h-4 w-4 mr-2" />
                    Condições de Pagamento
                  </TabsTrigger>
                  <TabsTrigger value="bandeiras" className="w-full justify-start px-3 py-2 data-[state=active]:bg-primary/10 data-[state=active]:text-primary border border-transparent data-[state=active]:border-primary/20">
                    <CreditCard className="h-4 w-4 mr-2" />
                    Bandeiras de Cartão
                  </TabsTrigger>
                  <TabsTrigger value="disponibilidade" className="w-full justify-start px-3 py-2 data-[state=active]:bg-primary/10 data-[state=active]:text-primary border border-transparent data-[state=active]:border-primary/20">
                    <Link2 className="h-4 w-4 mr-2" />
                    Disponibilidade (Matriz)
                  </TabsTrigger>
                  <TabsTrigger value="categorias-padrao" className="w-full justify-start px-3 py-2 data-[state=active]:bg-primary/10 data-[state=active]:text-primary border border-transparent data-[state=active]:border-primary/20">
                    <List className="h-4 w-4 mr-2" />
                    Categorias Padronizadas
                  </TabsTrigger>
                  {isSuperAdmin && (
                    <TabsTrigger value="perigo" className="w-full justify-start px-3 py-2 data-[state=active]:bg-destructive/10 data-[state=active]:text-destructive border border-transparent data-[state=active]:border-destructive/20 mt-4">
                      <AlertTriangle className="h-4 w-4 mr-2" />
                      Zona de Perigo
                    </TabsTrigger>
                  )}
                </TabsList>
              </CardContent>
            </Card>
          </div>

          {/* Área de Conteúdo */}
          <div className="md:col-span-3">

        <TabsContent value="bandeiras" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Bandeiras de Cartão</h3>
            <Dialog>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Nova Bandeira
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Nova Bandeira</DialogTitle>
                  <DialogDescription>Cadastre uma bandeira de cartão (Visa, Master, etc)</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmitBrand((data) => createCardBrandMutation.mutate(data))} className="space-y-4">
                  <div>
                    <Label htmlFor="name">Nome da Bandeira *</Label>
                    <Input {...registerBrand("name", { required: true })} placeholder="Ex: Visa" />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="submit" disabled={createCardBrandMutation.isPending}>
                      {createCardBrandMutation.isPending ? "Salvando..." : "Salvar"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {cardBrands.length === 0 ? (
              <Card className="md:col-span-2 lg:col-span-3">
                <CardContent className="py-10 text-center text-muted-foreground">
                  Nenhuma bandeira cadastrada.
                </CardContent>
              </Card>
            ) : (
              cardBrands.map((brand) => (
                <Card key={brand.id}>
                  <CardContent className="pt-6 flex justify-between items-center">
                     <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                           <CreditCard className="h-5 w-5 text-primary" />
                        </div>
                        <span className="font-semibold">{brand.name}</span>
                     </div>
                     <Badge variant={brand.is_active ? "default" : "secondary"}>
                        {brand.is_active ? "Ativa" : "Inativa"}
                     </Badge>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="plano-contas" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Plano de Contas</h3>
            <Dialog>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Nova Conta
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Nova Conta Contábil</DialogTitle>
                  <DialogDescription>Informe a descrição da conta; o sistema classifica e gera o código automaticamente.</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmitAccount(handleCreateSmartAccount)} className="space-y-4">
                  <div>
                    <Label htmlFor="name">Descrição da conta *</Label>
                    <Input {...registerAccount("name", { required: true })} placeholder="Ex: Aluguel, Energia, Venda de móveis, Transferência entre contas" />
                  </div>
                  <div>
                    <Label htmlFor="description">Observação</Label>
                    <Textarea {...registerAccount("description")} placeholder="Detalhe quando necessário para melhorar a classificação" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="code">Código gerado</Label>
                      <Input {...registerAccount("code", { required: true })} readOnly placeholder="Gerado automaticamente" className="bg-muted" />
                    </div>
                    <div>
                      <Label htmlFor="type">Tipo classificado</Label>
                      <Select
                        value={selectedAccountType || ""}
                        onValueChange={(value) => {
                          setAccountValue("type", value as 'ativo' | 'passivo' | 'receita' | 'despesa' | 'transferencia');
                          setAccountValue("category_id", "");
                          setAccountValue("subcategory_id", "");
                        }}
                        disabled
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Aguardando descrição" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ativo">Ativo</SelectItem>
                          <SelectItem value="passivo">Passivo</SelectItem>
                          <SelectItem value="receita">Receita</SelectItem>
                          <SelectItem value="despesa">Despesa</SelectItem>
                          <SelectItem value="transferencia">Transferência entre Empresas</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="category_id">Categoria Padronizada *</Label>
                      <Select
                        value={selectedAccountCategoryId || ""}
                        onValueChange={(value) => {
                          setAccountValue("category_id", value);
                          setAccountValue("subcategory_id", "");
                        }}
                        disabled
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Aguardando classificação" />
                        </SelectTrigger>
                        <SelectContent>
                          {filteredChartCategories.map(cat => (
                            <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="subcategory_id">Subcategoria</Label>
                      <Select
                        value={watchAccount("subcategory_id") || ""}
                        onValueChange={(value) => setAccountValue("subcategory_id", value)}
                        disabled
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Opcional" />
                        </SelectTrigger>
                        <SelectContent>
                          {filteredChartSubcategories.map(sub => (
                            <SelectItem key={sub.id} value={sub.id}>{sub.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="rounded-md border bg-muted/40 p-3 text-sm">
                    {smartAccountClassification ? (
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline">{smartAccountClassification.code}</Badge>
                          <Badge>{CHART_ACCOUNT_TYPE_LABEL[smartAccountClassification.type] || smartAccountClassification.type}</Badge>
                          <Badge variant="secondary">Confiança {smartAccountClassification.confidence}</Badge>
                        </div>
                        <p className="text-muted-foreground">
                          A conta será enquadrada automaticamente em {chartCategories.find((cat) => cat.id === smartAccountClassification.category_id)?.name || 'categoria não encontrada'}
                          {smartAccountClassification.subcategory_id ? ` / ${chartSubcategories.find((sub) => sub.id === smartAccountClassification.subcategory_id)?.name || ''}` : ''}.
                        </p>
                      </div>
                    ) : (
                      <p className="text-muted-foreground">
                        Digite a descrição para o sistema sugerir o tipo, a categoria e o próximo código disponível.
                      </p>
                    )}
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="submit" disabled={createAccountMutation.isPending || !smartAccountClassification}>
                      {createAccountMutation.isPending ? "Salvando..." : "Salvar"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid gap-3">
            {(!chartOfAccounts || chartOfAccounts.length === 0) && (
              <Card>
                <CardContent className="pt-6 text-center">
                  <p className="text-muted-foreground">
                    {loadingAccounts ? '⏳ Carregando contas...' : '📝 Nenhuma conta cadastrada ainda. Clique em "Nova Conta" para adicionar.'}
                  </p>
                </CardContent>
              </Card>
            )}
            {chartOfAccounts.map((account) => (
              <Card key={account.id}>
                <CardContent className="pt-4">
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{account.code}</Badge>
                        <h4 className="font-semibold">{account.name}</h4>
                      </div>
                      {(() => {
                        const catIdx = chartCategories.findIndex(c => c.id === account.category_id);
                        const subIdx = chartSubcategories.findIndex(s => s.id === account.subcategory_id);
                        const catName = catIdx >= 0 ? chartCategories[catIdx].name : "Sem Categoria";
                        const subName = subIdx >= 0 ? chartSubcategories[subIdx].name : "";
                        
                        return (
                          <p className="text-sm text-muted-foreground">
                            {catName} {subName && `- ${subName}`}
                          </p>
                        );
                      })()}
                      {account.description && (
                        <p className="text-sm text-muted-foreground">{account.description}</p>
                      )}
                    </div>
                     <div className="flex items-center gap-2">
                       <Badge variant={account.type === 'receita' ? 'default' : 'secondary'}>
                         {account.type === 'receita' ? '💰 Receita' : 
                          account.type === 'despesa' ? '💸 Despesa' : 
                          account.type === 'ativo' ? '🏠 Ativo' : 
                          account.type === 'transferencia' ? '🔄 Transferência' : '💳 Passivo'}
                       </Badge>
                       <Button
                         size="sm"
                         variant="outline"
                         onClick={() => handleEditItem(account, 'account')}
                       >
                         <Edit className="h-3 w-3" />
                       </Button>
                       <Button
                         size="sm"
                         variant="outline"
                         onClick={() => handleDeleteItem(account.id, 'account')}
                       >
                         <Trash2 className="h-3 w-3" />
                       </Button>
                     </div>
                   </div>
                 </CardContent>
               </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="centros-custo" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Centros de Custo</h3>
            <Dialog>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Centro
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Novo Centro de Custo</DialogTitle>
                  <DialogDescription>Adicione um novo departamento ou projeto</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmitCenter((data) => createCostCenterMutation.mutate(data))} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="code">Código *</Label>
                      <Input {...registerCenter("code", { required: true })} placeholder="CC01" />
                    </div>
                    <div>
                      <Label htmlFor="name">Nome *</Label>
                      <Input {...registerCenter("name", { required: true })} placeholder="Nome do centro" />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="description">Descrição</Label>
                    <Textarea {...registerCenter("description")} placeholder="Descrição do centro de custo" />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="submit" disabled={createCostCenterMutation.isPending}>
                      {createCostCenterMutation.isPending ? "Salvando..." : "Salvar"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {costCenters.map((center) => (
              <Card key={center.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Building2 className="h-5 w-5" />
                        {center.code} - {center.name}
                      </CardTitle>
                      {center.description && (
                        <CardDescription>{center.description}</CardDescription>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleEditItem(center, 'costCenter')}
                      >
                        <Edit className="h-3 w-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDeleteItem(center.id, 'costCenter')}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="formas-pagamento" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Formas de Pagamento</h3>
          </div>

          <div className="space-y-6">
            {/* Formulário de Criação */}
            <div className="p-4 border rounded-lg bg-muted/30">
              <h4 className="text-sm font-semibold mb-4">Nova Forma de Pagamento</h4>
              <form onSubmit={handleSubmitPayment((data) => createPaymentMethodMutation.mutate(data))} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="code">Código *</Label>
                    <Input {...registerPayment("code", { required: true })} placeholder="Ex: PIX" />
                  </div>
                  <div>
                    <Label htmlFor="name">Nome *</Label>
                    <Input {...registerPayment("name", { required: true })} placeholder="Nome da forma" />
                  </div>
                </div>
                <div>
                  <Label htmlFor="description">Descrição</Label>
                  <Input {...registerPayment("description")} placeholder="Descrição interna" />
                </div>
                <div className="flex justify-end">
                  <Button type="submit" disabled={createPaymentMethodMutation.isPending}>
                    <Plus className="h-4 w-4 mr-2" />
                    Adicionar Forma
                  </Button>
                </div>
              </form>
            </div>

            {/* Lista de Formas (Tabela) */}
            <div>
              <h4 className="text-sm font-semibold mb-2">Formas Cadastradas</h4>
               {paymentMethods.length === 0 ? (
                  <div className="text-center py-6 text-muted-foreground border-2 border-dashed rounded">
                    Nenhuma forma de pagamento cadastrada. Adicione acima.
                  </div>
                ) : (
                  <div className="border rounded-md overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-[100px]">Código</TableHead>
                          <TableHead className="w-[200px]">Nome</TableHead>
                          <TableHead>Descrição</TableHead>
                          <TableHead className="w-[80px] sticky right-0 bg-background shadow-sm z-10"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {paymentMethods.map((method) => (
                          <TableRow key={method.id}>
                            <TableCell className="font-medium">
                              <Badge variant="outline">{method.code || '-'}</Badge>
                            </TableCell>
                            <TableCell className="font-medium py-4">
                              <div className="flex flex-col gap-1.5">
                                <span className="text-base">{method.name}</span>
                                <div className="flex flex-wrap gap-1">
                                  {paymentConfigs
                                    .filter((c: unknown) => c.payment_method_id === method.id && c.is_active)
                                    .map((c: unknown) => {
                                      const rule = paymentRules.find((r: unknown) => r.id === c.payment_rule_id);
                                      if (!rule) return null;
                                      return (
                                        <Badge 
                                          key={rule.id} 
                                          variant="secondary" 
                                          className="text-[10px] h-5 bg-primary/5 hover:bg-primary/10 text-primary border-primary/20"
                                        >
                                          {rule.display_name || rule.name}
                                        </Badge>
                                      );
                                    })}
                                  {paymentConfigs.filter((c: unknown) => c.payment_method_id === method.id && c.is_active).length === 0 && (
                                    <span className="text-[10px] text-muted-foreground italic">Nenhuma condição vinculada</span>
                                  )}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="text-muted-foreground text-sm">
                              {method.description || '-'}
                            </TableCell>
                            <TableCell className="sticky right-0 bg-background shadow-sm z-10 border-l">
                              <div className="flex items-center gap-1 justify-center">
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={() => handleEditItem(method, 'paymentMethod')}>
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => handleDeleteItem(method.id, 'paymentMethod')}>
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="contas-bancarias" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Contas Bancárias</h3>
            <Dialog>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Nova Conta
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Nova Conta Bancária</DialogTitle>
                  <DialogDescription>Adicione uma nova conta bancária</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmitBank((data) => createBankAccountMutation.mutate(data))} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="bank_name">Banco *</Label>
                      <Input {...registerBank("bank_name", { required: true })} placeholder="Banco do Brasil" />
                    </div>
                    <div>
                      <Label htmlFor="bank_code">Código do Banco</Label>
                      <Input {...registerBank("bank_code")} placeholder="001" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="agency">Agência</Label>
                      <Input {...registerBank("agency")} placeholder="1234-5" />
                    </div>
                    <div>
                      <Label htmlFor="account_number">Conta *</Label>
                      <Input {...registerBank("account_number", { required: true })} placeholder="12345-6" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="account_type">Tipo *</Label>
                      <Select 
                        value={watchBank("account_type") || "corrente"}
                        onValueChange={(value) => setBankValue("account_type", value)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="corrente">Conta Corrente</SelectItem>
                          <SelectItem value="poupanca">Poupança</SelectItem>
                          <SelectItem value="investimento">Investimento</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="initial_balance">Saldo Inicial</Label>
                      <Input 
                        {...registerBank("initial_balance", { valueAsNumber: true })} 
                        type="number" 
                        step="0.01" 
                        placeholder="0,00"
                        defaultValue={0}
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="submit" disabled={createBankAccountMutation.isPending}>
                      {createBankAccountMutation.isPending ? "Salvando..." : "Salvar"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {bankAccounts.map((account) => (
              <Card key={account.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <DollarSign className="h-5 w-5" />
                        {account.bank_name}
                      </CardTitle>
                      <CardDescription>
                        Agência: {account.agency} | Conta: {account.account_number}
                      </CardDescription>
                      <p className="text-sm font-medium">
                        Saldo: {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(account.current_balance)}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleEditItem(account, 'bankAccount')}
                      >
                        <Edit className="h-3 w-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDeleteItem(account.id, 'bankAccount')}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="metas" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Metas Mensais</h3>
            <Dialog>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Nova Meta
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Nova Meta Mensal</DialogTitle>
                  <DialogDescription>Defina metas para acompanhamento de resultados</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmitTarget((data) => createTargetMutation.mutate(data))} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="month">Mês *</Label>
                      <Select onValueChange={(value) => setTargetValue("month", parseInt(value))}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({ length: 12 }, (_, i) => (
                            <SelectItem key={i + 1} value={(i + 1).toString()}>
                              {getMonthName(i + 1)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="year">Ano *</Label>
                      <Select onValueChange={(value) => setTargetValue("year", parseInt(value))}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({ length: 5 }, (_, i) => {
                            const year = new Date().getFullYear() + i;
                            return (
                              <SelectItem key={year} value={year.toString()}>
                                {year}
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="revenue_target">Meta Receita</Label>
                      <Input 
                        {...registerTarget("revenue_target", { valueAsNumber: true })} 
                        type="number" 
                        step="0.01" 
                        placeholder="0,00" 
                      />
                    </div>
                    <div>
                      <Label htmlFor="sales_target">Meta Vendas</Label>
                      <Input 
                        {...registerTarget("sales_target", { valueAsNumber: true })} 
                        type="number" 
                        placeholder="0" 
                      />
                    </div>
                    <div>
                      <Label htmlFor="leads_target">Meta Leads</Label>
                      <Input 
                        {...registerTarget("leads_target", { valueAsNumber: true })} 
                        type="number" 
                        placeholder="0" 
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="submit" disabled={createTargetMutation.isPending}>
                      {createTargetMutation.isPending ? "Salvando..." : "Salvar"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {monthlyTargets.map((target) => (
              <Card key={target.id}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    {getMonthName(target.month)} {target.year}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {target.revenue_target && (
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Receita:</span>
                      <span className="font-medium">{formatCurrency(parseFloat(target.revenue_target.toString()))}</span>
                    </div>
                  )}
                  {target.sales_target && (
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Vendas:</span>
                      <span className="font-medium">{target.sales_target}</span>
                    </div>
                  )}
                  {target.leads_target && (
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Leads:</span>
                      <span className="font-medium">{target.leads_target}</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="condicoes-pagamento" className="space-y-4">
          <div className="flex justify-between items-center">
             <h3 className="text-lg font-semibold">Condições de Pagamento</h3>
          </div>
          <div className="space-y-6">
              {/* Formulário de Criação */}
              <div className="p-4 border rounded-lg bg-muted/30">
                <h4 className="text-sm font-semibold mb-4">Nova Condição</h4>
                <form onSubmit={handleSubmitRule((data) => createPaymentRuleMutation.mutate(data))} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label>Nome *</Label>
                      <Input {...registerRule("name", { required: true })} placeholder="Nome Interno" />
                    </div>
                    <div>
                      <Label>Visualização (Opcional)</Label>
                      <Input {...registerRule("display_name")} placeholder="Ex: 6x no Cartão" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label>Parcelas</Label>
                      <Input {...registerRule("installments", { valueAsNumber: true, min: 1 })} type="number" placeholder="1" />
                    </div>
                    <div>
                      <Label>Dias / Intervalo</Label>
                      <Input {...registerRule("days_interval", { valueAsNumber: true, min: 0 })} type="number" placeholder="0" />
                    </div>
                    <div>
                      <Label>Juros (%)</Label>
                      <Input {...registerRule("interest_rate", { valueAsNumber: true, min: 0 })} type="number" step="0.01" placeholder="0.00" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label>Descrição</Label>
                      <Input {...registerRule("description")} placeholder="Descrição interna" />
                    </div>
                    <div>
                      <Label>Observação</Label>
                      <Input {...registerRule("observation")} placeholder="Obs. adicional" />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <Button type="submit" disabled={createPaymentRuleMutation.isPending}>
                      <Plus className="h-4 w-4 mr-2" />
                      Adicionar Regra
                    </Button>
                  </div>
                </form>
              </div>

              {/* Lista de Regras (Tabela) */}
              <div>
                <h4 className="text-sm font-semibold mb-2">Condições Cadastradas</h4>
                {paymentRules.length === 0 ? (
                  <div className="text-center py-6 text-muted-foreground border-2 border-dashed rounded">
                    Nenhuma condição cadastrada. Adicione acima.
                  </div>
                ) : (
                      <div className="border rounded-md overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="w-[80px]">Código</TableHead>
                              <TableHead className="min-w-[150px]">Nome</TableHead>
                              <TableHead className="min-w-[150px]">Visualização</TableHead>
                              <TableHead className="text-center w-[80px]">Parcelas</TableHead>
                              <TableHead className="text-center w-[80px]">Dias</TableHead>
                              <TableHead className="text-center w-[80px]">Juros</TableHead>
                              <TableHead className="min-w-[200px]">Descrição</TableHead>
                              <TableHead className="min-w-[200px]">Observação</TableHead>
                              <TableHead className="min-w-[150px]">Empresa</TableHead>
                              <TableHead className="min-w-[100px]">Criado em</TableHead>
                              <TableHead className="w-[80px] sticky right-0 bg-background shadow-sm z-10"></TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {paymentRules.map((rule: unknown) => (
                              <TableRow key={rule.id}>
                                <TableCell className="font-medium align-top">
                                  {rule.code || '-'}
                                </TableCell>
                                <TableCell className="font-medium align-top">
                                  {rule.name}
                                </TableCell>
                                <TableCell className="align-top">
                                  {rule.display_name || '-'}
                                </TableCell>
                                <TableCell className="text-center align-top">
                                  {rule.installments}x
                                </TableCell>
                                <TableCell className="text-center align-top">
                                  {rule.days_interval}d
                                </TableCell>
                                <TableCell className="text-center align-top">
                                  {rule.interest_rate > 0 ? (
                                    <Badge variant="outline" className="border-amber-500 text-amber-600">
                                      {rule.interest_rate}%
                                    </Badge>
                                  ) : '-'}
                                </TableCell>
                                <TableCell className="align-top text-sm">
                                  {rule.description || '-'}
                                </TableCell>
                                <TableCell className="align-top text-sm text-muted-foreground">
                                  {rule.observation || '-'}
                                </TableCell>
                                <TableCell className="align-top text-sm">
                                  {companiesMap[rule.hub_company_id]?.trade_name || companiesMap[rule.hub_company_id]?.legal_name || '-'}
                                </TableCell>
                                <TableCell className="align-top text-xs text-muted-foreground">
                                  {rule.created_at ? new Date(rule.created_at).toLocaleDateString('pt-BR') : '-'}
                                </TableCell>
                                <TableCell className="sticky right-0 bg-background shadow-sm z-10 border-l">
                                  <div className="flex items-center gap-1 justify-center">
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={() => handleEditItem(rule, 'paymentRule')}>
                                      <Edit className="h-4 w-4" />
                                    </Button>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => deleteRuleMutation.mutate(rule.id)}>
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                )}
              </div>
          </div>
        </TabsContent>

        <TabsContent value="disponibilidade" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Link2 className="h-5 w-5" />
                  Matriz de Disponibilidade Avançada
                </CardTitle>
                <CardDescription>
                  Configure taxas de operadora, antecipação e alocação de juros por forma e regra.
                </CardDescription>
              </div>
              {hasChanges && (
                 <Badge variant="outline" className="text-amber-600 border-amber-600 animate-pulse">
                    Alterações não salvas
                 </Badge>
              )}
            </CardHeader>
            <CardContent>
              {paymentMethods.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 space-y-4 text-center">
                   <CreditCard className="h-10 w-10 text-muted-foreground/50" />
                   <p className="text-muted-foreground">Você precisa cadastrar <strong>Formas de Pagamento</strong> primeiro.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="overflow-x-auto border rounded-lg">
                    <Table>
                      <TableHeader className="bg-muted">
                        <TableRow>
                          <TableHead className="w-[280px] font-bold">Forma / Bandeira</TableHead>
                          {paymentRules.map((rule: unknown) => (
                            <TableHead key={rule.id} className="text-center min-w-[120px] font-bold">
                              {rule.display_name || rule.name}
                            </TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {paymentMethods.flatMap((method: unknown) => {
                          const isCard = method.name.toLowerCase().includes('cartão');
                          const brands = isCard ? (cardBrands.length > 0 ? cardBrands : [{ id: null, name: 'Genérica' }]) : [{ id: null, name: null }];
                          
                          return brands.map((brand: unknown) => (
                            <TableRow key={`${method.id}-${brand.id}`} className="hover:bg-muted/5 group">
                              <TableCell className="font-medium">
                                <div className="flex items-center gap-2">
                                  {isCard && <CreditCard className="h-3 w-3 text-muted-foreground" />}
                                  {method.name}
                                  {brand.name && (
                                    <Badge variant="secondary" className="text-[10px] py-0 h-4">
                                      {brand.name}
                                    </Badge>
                                  )}
                                </div>
                              </TableCell>
                              {paymentRules.map((rule: unknown) => {
                                const key = `${method.id}|${rule.id}|${brand.id || 'none'}`;
                                const config = matrixState.get(key);
                                const isActive = config?.is_active || false;
                                
                                return (
                                  <TableCell key={rule.id} className="p-1 border-l">
                                    <Dialog>
                                      <DialogTrigger asChild>
                                        <div className={`
                                          flex flex-col items-center justify-center min-h-[60px] rounded cursor-pointer transition-all
                                          ${isActive ? 'bg-primary/5 hover:bg-primary/10 border border-primary/20' : 'hover:bg-muted/30 border border-transparent'}
                                        `}>
                                          <Checkbox 
                                            checked={isActive}
                                            onCheckedChange={(checked) => {
                                              const newState = new Map(matrixState);
                                              const old = newState.get(key) || { 
                                                is_active: false, 
                                                interest_rate: 0, 
                                                anticipation_rate: 0, 
                                                interest_allocation: 'internal' 
                                              };
                                              newState.set(key, { ...old, is_active: !!checked });
                                              setMatrixState(newState);
                                              setHasChanges(true);
                                            }}
                                            onClick={(e) => e.stopPropagation()}
                                            className="mb-1"
                                          />
                                          {isActive && (
                                            <div className="flex flex-col text-[10px] text-primary space-y-0.5">
                                              <span className="font-bold">%{config?.interest_rate || 0} ({config?.interest_allocation === 'customer' ? 'CLI' : 'INT'})</span>
                                              {config?.anticipation_rate ? (
                                                <span className="text-muted-foreground">Ant: %{config.anticipation_rate}</span>
                                              ) : null}
                                            </div>
                                          )}
                                        </div>
                                      </DialogTrigger>
                                      <DialogContent className="sm:max-w-[425px]">
                                        <DialogHeader>
                                          <DialogTitle>Configurar Taxas</DialogTitle>
                                          <DialogDescription>
                                            {method.name} {brand.name ? `/ ${brand.name}` : ''} - {rule.display_name || rule.name}
                                          </DialogDescription>
                                        </DialogHeader>
                                        <div className="grid gap-4 py-4">
                                          <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                              <Label>Taxa Operadora (%)</Label>
                                              <Input 
                                                type="number" 
                                                step="0.01" 
                                                value={config?.interest_rate || 0}
                                                onChange={(e) => {
                                                  const newState = new Map(matrixState);
                                                  const current = newState.get(key) || { is_active: true, interest_rate: 0, anticipation_rate: 0, interest_allocation: 'internal' };
                                                  newState.set(key, { ...current, interest_rate: parseFloat(e.target.value) || 0 });
                                                  setMatrixState(newState);
                                                  setHasChanges(true);
                                                }}
                                              />
                                            </div>
                                            <div className="space-y-2">
                                              <Label>Antecipação (%)</Label>
                                              <Input 
                                                type="number" 
                                                step="0.01" 
                                                  value={config?.anticipation_rate || 0}
                                                  onChange={(e) => {
                                                    const newState = new Map(matrixState);
                                                    const current = newState.get(key) || { is_active: true, interest_rate: 0, anticipation_rate: 0, interest_allocation: 'internal' };
                                                    newState.set(key, { ...current, anticipation_rate: parseFloat(e.target.value) || 0 });
                                                    setMatrixState(newState);
                                                    setHasChanges(true);
                                                  }}
                                              />
                                            </div>
                                          </div>
                                          <div className="space-y-2">
                                            <Label>Quem Paga?</Label>
                                            <Select 
                                              value={config?.interest_allocation || 'internal'}
                                              onValueChange={(v: unknown) => {
                                                const newState = new Map(matrixState);
                                                const current = newState.get(key) || { is_active: true, interest_rate: 0, anticipation_rate: 0, interest_allocation: 'internal' };
                                                newState.set(key, { ...current, interest_allocation: v });
                                                setMatrixState(newState);
                                                setHasChanges(true);
                                              }}
                                            >
                                              <SelectTrigger>
                                                <SelectValue />
                                              </SelectTrigger>
                                              <SelectContent>
                                                <SelectItem value="internal">Empresa (Internalizado)</SelectItem>
                                                <SelectItem value="customer">Cliente (Acréscimo no Valor)</SelectItem>
                                              </SelectContent>
                                            </Select>
                                          </div>
                                        </div>
                                      </DialogContent>
                                    </Dialog>
                                  </TableCell>
                                );
                              })}
                            </TableRow>
                          ));
                        })}
                      </TableBody>
                    </Table>
                  </div>

                  <div className="flex justify-end gap-2 bg-muted/20 p-4 rounded-lg border">
                    <Button 
                      variant="outline" 
                      onClick={() => {
                        const active = new Map<string, MatrixCellConfig>();
                        paymentConfigs.forEach((c: unknown) => {
                          const k = `${c.payment_method_id}|${c.payment_rule_id}|${c.card_brand_id || 'none'}`;
                          active.set(k, {
                            is_active: c.is_active,
                            interest_rate: c.interest_rate || 0,
                            anticipation_rate: c.anticipation_rate || 0,
                            interest_allocation: c.interest_allocation || 'internal',
                            card_brand_id: c.card_brand_id
                          });
                        });
                        setMatrixState(active);
                        setHasChanges(false);
                      }}
                      disabled={!hasChanges || saveMatrixMutation.isPending}
                    >
                      Desfazer
                    </Button>
                    <Button 
                      onClick={() => saveMatrixMutation.mutate()} 
                      disabled={!hasChanges || saveMatrixMutation.isPending}
                    >
                      {saveMatrixMutation.isPending ? "Salvando..." : "Salvar Configurações"}
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="categorias-padrao" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Gestão de Categorias */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-semibold">Nova Categoria</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Nome da Categoria</Label>
                  <Input value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder="Ex: Operacional" />
                </div>
                <div>
                  <Label>Tipo de Conta</Label>
                  <Select value={newCatType} onValueChange={setNewCatType}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ativo">Ativo</SelectItem>
                      <SelectItem value="passivo">Passivo</SelectItem>
                      <SelectItem value="receita">Receita</SelectItem>
                      <SelectItem value="despesa">Despesa</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button className="w-full" onClick={() => {
                  if (!newCatName) return toast({ title: "Informe o nome", variant: "destructive" });
                  createCategoryMutation.mutate({ name: newCatName, account_type: newCatType });
                  setNewCatName("");
                }}>
                  <Plus className="h-4 w-4 mr-2" /> Adicionar Categoria
                </Button>
                
                <div className="pt-4 border-t space-y-2">
                  <Label className="text-xs text-muted-foreground uppercase">Categorias Cadastradas</Label>
                  {chartCategories.map(cat => (
                    <div key={cat.id} className="flex items-center justify-between p-2 border rounded-md text-sm">
                      <span>{cat.name} ({cat.account_type})</span>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => deleteCategoryMutation.mutate(cat.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Gestão de Subcategorias */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-semibold">Nova Subcategoria</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Categoria Pai</Label>
                  <Select value={selectedCatId} onValueChange={setSelectedCatId}>
                    <SelectTrigger><SelectValue placeholder="Selecione a categoria" /></SelectTrigger>
                    <SelectContent>
                      {chartCategories.map(cat => (
                        <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Nome da Subcategoria</Label>
                  <Input value={newSubName} onChange={(e) => setNewSubName(e.target.value)} placeholder="Ex: Vendas de Madeira" />
                </div>
                <Button className="w-full" onClick={() => {
                  if (!newSubName || !selectedCatId) return toast({ title: "Preencha todos os campos", variant: "destructive" });
                  createSubcategoryMutation.mutate({ name: newSubName, category_id: selectedCatId });
                  setNewSubName("");
                }}>
                  <Plus className="h-4 w-4 mr-2" /> Adicionar Subcategoria
                </Button>

                <div className="pt-4 border-t space-y-2">
                  <Label className="text-xs text-muted-foreground uppercase">Subcategorias Cadastradas</Label>
                  <div className="max-h-[200px] overflow-y-auto space-y-1">
                    {chartSubcategories.map(sub => {
                      const cat = chartCategories.find(c => c.id === sub.category_id);
                      return (
                        <div key={sub.id} className="flex items-center justify-between p-2 border rounded-md text-xs">
                          <div className="flex flex-col">
                            <span className="font-medium">{sub.name}</span>
                            <span className="text-[10px] text-muted-foreground">{cat?.name || "N/A"}</span>
                          </div>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => deleteSubcategoryMutation.mutate(sub.id)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        </div></div>
      </Tabs>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Editar {editingItem?.itemKind === 'account' ? 'Conta' : 
                     editingItem?.itemKind === 'costCenter' ? 'Centro de Custo' :
                     editingItem?.itemKind === 'paymentMethod' ? 'Forma de Pagamento' :
                     editingItem?.itemKind === 'bankAccount' ? 'Conta Bancária' : 'Item'}
            </DialogTitle>
          </DialogHeader>
          {editingItem?.itemKind === 'account' && (
            <form onSubmit={handleSubmitAccount(handleSubmitEdit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="code">Código *</Label>
                  <Input 
                    {...registerAccount("code", { required: true })} 
                    defaultValue={editingItem.code}
                    placeholder="1.1.01" 
                  />
                </div>
                <div>
                  <Label htmlFor="type">Tipo *</Label>
                  <Select 
                    value={selectedAccountType || ""}
                    onValueChange={(value) => {
                      setAccountValue("type", value as 'ativo' | 'passivo' | 'receita' | 'despesa' | 'transferencia');
                      setAccountValue("category_id", "");
                      setAccountValue("subcategory_id", "");
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ativo">Ativo</SelectItem>
                      <SelectItem value="passivo">Passivo</SelectItem>
                      <SelectItem value="receita">Receita</SelectItem>
                      <SelectItem value="despesa">Despesa</SelectItem>
                      <SelectItem value="transferencia">Transferência entre Empresas</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label htmlFor="name">Nome *</Label>
                <Input 
                  {...registerAccount("name", { required: true })} 
                  defaultValue={editingItem.name}
                  placeholder="Nome da conta" 
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="category_id">Categoria Padronizada *</Label>
                  <Select 
                    value={selectedAccountCategoryId || ""}
                    onValueChange={(value) => {
                      setAccountValue("category_id", value);
                      setAccountValue("subcategory_id", "");
                    }}
                    disabled={!selectedAccountType}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {filteredChartCategories.map(cat => (
                        <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="subcategory_id">Subcategoria</Label>
                  <Select 
                    value={watchAccount("subcategory_id") || ""}
                    onValueChange={(value) => setAccountValue("subcategory_id", value)}
                    disabled={!selectedAccountCategoryId}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {filteredChartSubcategories.map(sub => (
                        <SelectItem key={sub.id} value={sub.id}>{sub.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label htmlFor="description">Descrição</Label>
                <Textarea 
                  {...registerAccount("description")} 
                  defaultValue={editingItem.description}
                  placeholder="Descrição da conta" 
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={updateAccountMutation.isPending}>
                  {updateAccountMutation.isPending ? "Salvando..." : "Salvar"}
                </Button>
              </div>
            </form>
          )}
          
          {editingItem?.itemKind === 'costCenter' && (
            <form onSubmit={handleSubmitCenter(handleSubmitEdit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="code">Código *</Label>
                  <Input 
                    {...registerCenter("code", { required: true })} 
                    defaultValue={editingItem.code}
                    placeholder="CC01" 
                  />
                </div>
                <div>
                  <Label htmlFor="name">Nome *</Label>
                  <Input 
                    {...registerCenter("name", { required: true })} 
                    defaultValue={editingItem.name}
                    placeholder="Nome do centro" 
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="description">Descrição</Label>
                <Textarea 
                  {...registerCenter("description")} 
                  defaultValue={editingItem.description}
                  placeholder="Descrição do centro de custo" 
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={updateCostCenterMutation.isPending}>
                  {updateCostCenterMutation.isPending ? "Salvando..." : "Salvar"}
                </Button>
              </div>
            </form>
          )}

          {editingItem?.itemKind === 'paymentRule' && (
            <form onSubmit={handleSubmitRule(handleSubmitEdit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                   <Label>Código</Label>
                   <Input 
                     {...registerRule("code")} 
                     defaultValue={editingItem.code}
                     placeholder="001" 
                   />
                </div>
                <div>
                  <Label>Nome *</Label>
                  <Input 
                    {...registerRule("name", { required: true })} 
                    defaultValue={editingItem.name}
                    placeholder="Nome Interno" 
                  />
                </div>
                <div>
                  <Label>Visualização</Label>
                  <Input 
                    {...registerRule("display_name")} 
                    defaultValue={editingItem.display_name}
                    placeholder="Ex: 6x no Cartão" 
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label>Parcelas</Label>
                   <Input 
                     {...registerRule("installments", { valueAsNumber: true, min: 1 })} 
                     defaultValue={editingItem.installments}
                     type="number" 
                   />
                </div>
                <div>
                  <Label>Dias / Intervalo</Label>
                   <Input 
                     {...registerRule("days_interval", { valueAsNumber: true, min: 0 })} 
                     defaultValue={editingItem.days_interval}
                     type="number" 
                   />
                </div>
                <div>
                   <Label>Juros (%)</Label>
                   <Input 
                     {...registerRule("interest_rate", { valueAsNumber: true, min: 0 })} 
                     defaultValue={editingItem.interest_rate}
                     type="number" 
                     step="0.01"
                   />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Descrição</Label>
                  <Input 
                    {...registerRule("description")} 
                    defaultValue={editingItem.description}
                    placeholder="Descrição interna" 
                  />
                </div>
                <div>
                  <Label>Observação</Label>
                  <Input 
                    {...registerRule("observation")} 
                    defaultValue={editingItem.observation}
                    placeholder="Obs. adicional" 
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={updatePaymentRuleMutation.isPending}>
                  {updatePaymentRuleMutation.isPending ? "Salvando..." : "Salvar"}
                </Button>
              </div>
            </form>
          )}

          {editingItem?.itemKind === 'paymentMethod' && (
            <form onSubmit={handleSubmitPayment(handleSubmitEdit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="code">Código *</Label>
                  <Input 
                    {...registerPayment("code", { required: true })} 
                    defaultValue={editingItem.code}
                    placeholder="PIX" 
                  />
                </div>
                <div>
                  <Label htmlFor="name">Nome *</Label>
                  <Input 
                    {...registerPayment("name", { required: true })} 
                    defaultValue={editingItem.name}
                    placeholder="PIX" 
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="description">Descrição</Label>
                <Textarea 
                  {...registerPayment("description")} 
                  defaultValue={editingItem.description}
                  placeholder="Descrição da forma de pagamento" 
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={updatePaymentMethodMutation.isPending}>
                  {updatePaymentMethodMutation.isPending ? "Salvando..." : "Salvar"}
                </Button>
              </div>
            </form>
          )}

          {editingItem?.itemKind === 'bankAccount' && (
            <form onSubmit={handleSubmitBank(handleSubmitEdit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="bank_name">Banco *</Label>
                  <Input 
                    {...registerBank("bank_name", { required: true })} 
                    defaultValue={editingItem.bank_name}
                    placeholder="Banco do Brasil" 
                  />
                </div>
                <div>
                  <Label htmlFor="bank_code">Código do Banco</Label>
                  <Input 
                    {...registerBank("bank_code")} 
                    defaultValue={editingItem.bank_code}
                    placeholder="001" 
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="agency">Agência</Label>
                  <Input 
                    {...registerBank("agency")} 
                    defaultValue={editingItem.agency}
                    placeholder="1234-5" 
                  />
                </div>
                <div>
                  <Label htmlFor="account_number">Conta *</Label>
                  <Input 
                    {...registerBank("account_number", { required: true })} 
                    defaultValue={editingItem.account_number}
                    placeholder="12345-6" 
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="account_type">Tipo *</Label>
                  <Select 
                    value={watchBank("account_type")}
                    onValueChange={(value) => setBankValue("account_type", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="corrente">Conta Corrente</SelectItem>
                      <SelectItem value="poupanca">Poupança</SelectItem>
                      <SelectItem value="investimento">Investimento</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="initial_balance">Saldo Atual</Label>
                  <Input 
                    {...registerBank("initial_balance", { valueAsNumber: true })} 
                    defaultValue={editingItem.current_balance}
                    type="number" 
                    step="0.01" 
                    placeholder="0,00" 
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={updateBankAccountMutation.isPending}>
                  {updateBankAccountMutation.isPending ? "Salvando..." : "Salvar"}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
      <TabsContent value="perigo" className="space-y-4">
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Zona de Perigo
            </CardTitle>
            <CardDescription>
              Ações irreversíveis que afetam permanentemente os dados financeiros desta empresa.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-4 p-4 border rounded-lg bg-destructive/5">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-semibold text-destructive">Limpar Dados Financeiros</h4>
                  <p className="text-sm text-muted-foreground">
                    Exclui permanentemente todos os lançamentos de caixa desta empresa.
                  </p>
                </div>
              </div>
              
              <div className="space-y-2 mt-2">
                <Label className="text-destructive font-medium">
                  Para confirmar, digite o nome da empresa: <span className="font-bold underline">{companyName}</span>
                </Label>
                <div className="flex gap-2">
                  <Input 
                    value={resetConfirmation}
                    onChange={(e) => setResetConfirmation(e.target.value)}
                    placeholder="Digite o nome da empresa exatamente"
                    className="border-destructive/30 focus-visible:ring-destructive"
                  />
                  <Button 
                    variant="destructive" 
                    onClick={() => {
                      if (resetConfirmation === companyName) {
                        onClearFinancialData?.();
                        setResetConfirmation("");
                      }
                    }}
                    disabled={isClearingData || !companyId || resetConfirmation !== companyName}
                  >
                    {isClearingData ? "Limpando..." : "Limpar Financeiro"}
                  </Button>
                </div>
                {resetConfirmation !== "" && resetConfirmation !== companyName && (
                  <p className="text-[10px] text-destructive">O nome digitado não coincide.</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </TabsContent>
    </div>
  );
};
