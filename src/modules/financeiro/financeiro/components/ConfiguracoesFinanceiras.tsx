import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Badge } from "@/core/ui/library/badge";
import { useForm } from "react-hook-form";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { Plus, Edit, Trash2, Users, Building2, Target, Settings, CreditCard, DollarSign, AlertTriangle } from "lucide-react";
import { TABLES } from "@/core/utils/supabase-tables";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/core/ui/library/alert-dialog";
import { useHasRole } from "@/modules/financeiro/financeiro/lib/users/useUserRole";

interface ConfiguracoesFinanceirasProps {
  companyId: string;
  companyName?: string;
}

interface ChartAccountForm {
  code: string;
  name: string;
  account_type: string;
  category: string;
  subcategory?: string;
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

export const ConfiguracoesFinanceiras = ({ companyId, companyName }: ConfiguracoesFinanceirasProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedTab, setSelectedTab] = useState("plano-contas");
  const [editingItem, setEditingItem] = useState<any>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  // Debug global
  if (typeof window !== 'undefined') {
    (window as any).__DEBUG_FINANCEIRO__ = {
      companyId,
      companyName,
      timestamp: new Date().toISOString()
    };
  }

  console.log('🚀 [ConfigFinanceiras] MOUNTED', {
    companyId,
    companyName
  });

  // Forms
  const { register: registerAccount, handleSubmit: handleSubmitAccount, reset: resetAccount, setValue: setAccountValue } = useForm<ChartAccountForm>();
  const { register: registerCenter, handleSubmit: handleSubmitCenter, reset: resetCenter } = useForm<CostCenterForm>();
  const { register: registerTarget, handleSubmit: handleSubmitTarget, reset: resetTarget, setValue: setTargetValue } = useForm<MonthlyTargetForm>();
  const { register: registerPayment, handleSubmit: handleSubmitPayment, reset: resetPayment } = useForm<PaymentMethodForm>();
  const { register: registerBank, handleSubmit: handleSubmitBank, reset: resetBank, setValue: setBankValue, watch: watchBank } = useForm<BankAccountForm>({
    defaultValues: {
      account_type: 'corrente',
      initial_balance: 0
    }
  });

  // Queries - ✅ CORRIGIDO: Tabelas de configuração usam company_id (não hub_company_id)
  const { data: chartOfAccounts = [], isLoading: loadingAccounts, error: errorAccounts } = useQuery({
    queryKey: ['chart-of-accounts', companyId],
    queryFn: async () => {
      console.log('[ConfigFinanceiras] 🔍 Buscando plano de contas para:', companyId);
      const { data, error } = await supabase
        .from('chart_of_accounts')
        .select('*')
        .eq('company_id', companyId)
        .order('code');
      if (error) {
        console.error('[ConfigFinanceiras] ❌ Erro plano de contas:', error);
        throw error;
      }
      console.log('[ConfigFinanceiras] ✅ Plano de contas retornado:', data?.length || 0, 'contas');
      console.log('[ConfigFinanceiras] 📋 Primeiras 3 contas:', data?.slice(0, 3));
      return data;
    },
    enabled: !!companyId
  });

  console.log('[ConfigFinanceiras] 📊 Estado da query chartOfAccounts:', {
    isLoading: loadingAccounts,
    hasError: !!errorAccounts,
    dataLength: chartOfAccounts?.length || 0,
    enabled: !!companyId
  });

  const { data: costCenters = [] } = useQuery({
    queryKey: ['cost-centers', companyId],
    queryFn: async () => {
      console.log('[ConfigFinanceiras] 🔍 Buscando centros de custo para:', companyId);
      const { data, error } = await supabase
        .from('cost_centers')
        .select('*')
        .eq('company_id', companyId)
        .order('code');
      if (error) {
        console.error('[ConfigFinanceiras] ❌ Erro centros de custo:', error);
        throw error;
      }
      console.log('[ConfigFinanceiras] ✅ Centros de custo:', data?.length || 0);
      return data;
    },
    enabled: !!companyId
  });

  const { data: monthlyTargets = [] } = useQuery({
    queryKey: ['monthly-targets', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('monthly_targets')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('year', { ascending: false })
        .order('month');
      if (error) throw error;
      return data;
    },
    enabled: !!companyId
  });

  const { data: paymentMethods = [] } = useQuery({
    queryKey: ['payment-methods', companyId],
    queryFn: async () => {
      console.log('[ConfigFinanceiras] 🔍 Buscando formas de pagamento para:', companyId);
      const { data, error } = await supabase
        .from('payment_methods')
        .select('*')
        .eq('company_id', companyId)
        .order('name');
      if (error) {
        console.error('[ConfigFinanceiras] ❌ Erro formas de pagamento:', error);
        throw error;
      }
      console.log('[ConfigFinanceiras] ✅ Formas de pagamento:', data?.length || 0);
      return data;
    },
    enabled: !!companyId
  });

  const { data: bankAccounts = [] } = useQuery({
    queryKey: ['bank-accounts', companyId],
    queryFn: async () => {
      console.log('[ConfigFinanceiras] 🔍 Buscando contas bancárias para:', companyId);
      const { data, error } = await supabase
        .from('bank_accounts')
        .select('*')
        .eq('company_id', companyId)
        .order('bank_name');
      if (error) {
        console.error('[ConfigFinanceiras] ❌ Erro contas bancárias:', error);
        throw error;
      }
      console.log('[ConfigFinanceiras] ✅ Contas bancárias:', data?.length || 0);
      return data;
    },
    enabled: !!companyId
  });

  // Mutations
  const createAccountMutation = useMutation({
    mutationFn: async (data: ChartAccountForm) => {
      const { error } = await supabase
        .from('chart_of_accounts')
        .insert([{ ...data, company_id: companyId }]);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Conta criada com sucesso!" });
      resetAccount();
      queryClient.invalidateQueries({ queryKey: ['chart-of-accounts'] });
    },
    onError: (error: any) => {
      toast({ title: "Erro ao criar conta", description: error.message, variant: "destructive" });
    }
  });

  const createCostCenterMutation = useMutation({
    mutationFn: async (data: CostCenterForm) => {
      const { error } = await supabase
        .from('cost_centers')
        .insert([{ ...data, company_id: companyId }]);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Centro de custo criado com sucesso!" });
      resetCenter();
      queryClient.invalidateQueries({ queryKey: ['cost-centers'] });
    },
    onError: (error: any) => {
      toast({ title: "Erro ao criar centro de custo", description: error.message, variant: "destructive" });
    }
  });

  const createTargetMutation = useMutation({
    mutationFn: async (data: MonthlyTargetForm) => {
      const { error } = await supabase
        .from('monthly_targets')
        .insert([{ ...data, company_id: companyId }]);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Meta criada com sucesso!" });
      resetTarget();
      queryClient.invalidateQueries({ queryKey: ['monthly-targets'] });
    },
    onError: (error: any) => {
      toast({ title: "Erro ao criar meta", description: error.message, variant: "destructive" });
    }
  });

  const createPaymentMethodMutation = useMutation({
    mutationFn: async (data: PaymentMethodForm) => {
      const { error } = await supabase
        .from('payment_methods')
        .insert([{ ...data, company_id: companyId }]);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Forma de pagamento criada com sucesso!" });
      resetPayment();
      queryClient.invalidateQueries({ queryKey: ['payment-methods'] });
    },
    onError: (error: any) => {
      toast({ title: "Erro ao criar forma de pagamento", description: error.message, variant: "destructive" });
    }
  });

  const createBankAccountMutation = useMutation({
    mutationFn: async (data: BankAccountForm) => {
      const { error } = await supabase
        .from('bank_accounts')
        .insert([{ ...data, company_id: companyId, current_balance: data.initial_balance || 0 }]);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Conta bancária criada com sucesso!" });
      resetBank();
      queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
    },
    onError: (error: any) => {
      toast({ title: "Erro ao criar conta bancária", description: error.message, variant: "destructive" });
    }
  });

  // Edit mutations
  const updateAccountMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: ChartAccountForm }) => {
      const { error } = await supabase
        .from('chart_of_accounts')
        .update(data)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Conta atualizada com sucesso!" });
      setEditDialogOpen(false);
      setEditingItem(null);
      queryClient.invalidateQueries({ queryKey: ['chart-of-accounts'] });
    },
    onError: (error: any) => {
      toast({ title: "Erro ao atualizar conta", description: error.message, variant: "destructive" });
    }
  });

  const updateCostCenterMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: CostCenterForm }) => {
      const { error } = await supabase
        .from('cost_centers')
        .update(data)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Centro de custo atualizado com sucesso!" });
      setEditDialogOpen(false);
      setEditingItem(null);
      queryClient.invalidateQueries({ queryKey: ['cost-centers'] });
    },
    onError: (error: any) => {
      toast({ title: "Erro ao atualizar centro de custo", description: error.message, variant: "destructive" });
    }
  });

  const updatePaymentMethodMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: PaymentMethodForm }) => {
      const { error } = await supabase
        .from('payment_methods')
        .update(data)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Forma de pagamento atualizada com sucesso!" });
      setEditDialogOpen(false);
      setEditingItem(null);
      queryClient.invalidateQueries({ queryKey: ['payment-methods'] });
    },
    onError: (error: any) => {
      toast({ title: "Erro ao atualizar forma de pagamento", description: error.message, variant: "destructive" });
    }
  });

  const updateBankAccountMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: BankAccountForm }) => {
      const { error } = await supabase
        .from('bank_accounts')
        .update(data)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Conta bancária atualizada com sucesso!" });
      setEditDialogOpen(false);
      setEditingItem(null);
      queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
    },
    onError: (error: any) => {
      toast({ title: "Erro ao atualizar conta bancária", description: error.message, variant: "destructive" });
    }
  });

  // Delete mutations
  const deleteAccountMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('chart_of_accounts')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Conta excluída com sucesso!" });
      queryClient.invalidateQueries({ queryKey: ['chart-of-accounts'] });
    },
    onError: (error: any) => {
      toast({ title: "Erro ao excluir conta", description: error.message, variant: "destructive" });
    }
  });

  const deleteCostCenterMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('cost_centers')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Centro de custo excluído com sucesso!" });
      queryClient.invalidateQueries({ queryKey: ['cost-centers'] });
    },
    onError: (error: any) => {
      toast({ title: "Erro ao excluir centro de custo", description: error.message, variant: "destructive" });
    }
  });

  const deletePaymentMethodMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('payment_methods')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Forma de pagamento excluída com sucesso!" });
      queryClient.invalidateQueries({ queryKey: ['payment-methods'] });
    },
    onError: (error: any) => {
      toast({ title: "Erro ao excluir forma de pagamento", description: error.message, variant: "destructive" });
    }
  });

  const deleteBankAccountMutation = useMutation({
    mutationFn: async (id: string) => {
      // Primeiro, remover referências da conta nos lançamentos
      const { error: updateError } = await supabase
        .from(TABLES.FINANCEIRO_LANCAMENTOS_CAIXA) // ✅ CORRIGIDO: Tabela modular
        .update({ bank_account_id: null })
        .eq('bank_account_id', id);
      
      if (updateError) throw updateError;
      
      // Depois excluir a conta
      const { error } = await supabase
        .from('bank_accounts')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ 
        title: "Conta bancária excluída com sucesso!", 
        description: "Os lançamentos vinculados foram mantidos sem vinculação de conta." 
      });
      queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['cash-entries'] });
    },
    onError: (error: any) => {
      toast({ 
        title: "Erro ao excluir conta bancária", 
        description: error.message, 
        variant: "destructive" 
      });
    }
  });

  // Helper functions
  const handleEditItem = (item: any, type: string) => {
    setEditingItem({ ...item, type });
    setEditDialogOpen(true);
  };

  const handleSubmitEdit = (data: any) => {
    if (!editingItem) return;
    
    const { id, type } = editingItem;
    
    switch (type) {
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
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="plano-contas">
            <Users className="h-4 w-4 mr-2" />
            Plano de Contas
          </TabsTrigger>
          <TabsTrigger value="centros-custo">
            <Building2 className="h-4 w-4 mr-2" />
            Centros de Custo
          </TabsTrigger>
          <TabsTrigger value="formas-pagamento">
            <CreditCard className="h-4 w-4 mr-2" />
            Formas de Pagamento
          </TabsTrigger>
          <TabsTrigger value="contas-bancarias">
            <DollarSign className="h-4 w-4 mr-2" />
            Contas Bancárias
          </TabsTrigger>
          <TabsTrigger value="metas">
            <Target className="h-4 w-4 mr-2" />
            Metas
          </TabsTrigger>
        </TabsList>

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
                  <DialogDescription>Adicione uma nova conta ao plano de contas</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmitAccount((data) => createAccountMutation.mutate(data))} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="code">Código *</Label>
                      <Input {...registerAccount("code", { required: true })} placeholder="1.1.01" />
                    </div>
                    <div>
                      <Label htmlFor="account_type">Tipo *</Label>
                      <Select onValueChange={(value) => setAccountValue("account_type", value)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ativo">Ativo</SelectItem>
                          <SelectItem value="passivo">Passivo</SelectItem>
                          <SelectItem value="receita">Receita</SelectItem>
                          <SelectItem value="despesa">Despesa</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="name">Nome *</Label>
                    <Input {...registerAccount("name", { required: true })} placeholder="Nome da conta" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="category">Categoria *</Label>
                      <Input {...registerAccount("category", { required: true })} placeholder="Ex: Vendas" />
                    </div>
                    <div>
                      <Label htmlFor="subcategory">Subcategoria</Label>
                      <Input {...registerAccount("subcategory")} placeholder="Ex: Vendas Online" />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="description">Descrição</Label>
                    <Textarea {...registerAccount("description")} placeholder="Descrição da conta" />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="submit" disabled={createAccountMutation.isPending}>
                      {createAccountMutation.isPending ? "Salvando..." : "Salvar"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid gap-3">
            {/* render */}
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
                      <p className="text-sm text-muted-foreground">
                        {account.category} {account.subcategory && `- ${account.subcategory}`}
                      </p>
                      {account.description && (
                        <p className="text-sm text-muted-foreground">{account.description}</p>
                      )}
                    </div>
                     <div className="flex items-center gap-2">
                       <Badge variant={account.account_type === 'receita' ? 'default' : 'secondary'}>
                         {account.account_type === 'receita' ? '💰 Receita' : 
                          account.account_type === 'despesa' ? '💸 Despesa' : 
                          account.account_type === 'ativo' ? '🏠 Ativo' : '💳 Passivo'}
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
            <Dialog>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Nova Forma
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Nova Forma de Pagamento</DialogTitle>
                  <DialogDescription>Adicione uma nova forma de pagamento</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmitPayment((data) => createPaymentMethodMutation.mutate(data))} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="code">Código *</Label>
                      <Input {...registerPayment("code", { required: true })} placeholder="PIX" />
                    </div>
                    <div>
                      <Label htmlFor="name">Nome *</Label>
                      <Input {...registerPayment("name", { required: true })} placeholder="PIX" />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="description">Descrição</Label>
                    <Textarea {...registerPayment("description")} placeholder="Descrição da forma de pagamento" />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="submit" disabled={createPaymentMethodMutation.isPending}>
                      {createPaymentMethodMutation.isPending ? "Salvando..." : "Salvar"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {paymentMethods.map((method) => (
              <Card key={method.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <CreditCard className="h-5 w-5" />
                        {method.code} - {method.name}
                      </CardTitle>
                      {method.description && (
                        <CardDescription>{method.description}</CardDescription>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleEditItem(method, 'paymentMethod')}
                      >
                        <Edit className="h-3 w-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDeleteItem(method.id, 'paymentMethod')}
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
      </Tabs>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Editar {editingItem?.type === 'account' ? 'Conta' : 
                     editingItem?.type === 'costCenter' ? 'Centro de Custo' :
                     editingItem?.type === 'paymentMethod' ? 'Forma de Pagamento' :
                     editingItem?.type === 'bankAccount' ? 'Conta Bancária' : 'Item'}
            </DialogTitle>
          </DialogHeader>
          {editingItem?.type === 'account' && (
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
                  <Label htmlFor="account_type">Tipo *</Label>
                  <Select 
                    onValueChange={(value) => setAccountValue("account_type", value)}
                    defaultValue={editingItem.account_type}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ativo">Ativo</SelectItem>
                      <SelectItem value="passivo">Passivo</SelectItem>
                      <SelectItem value="receita">Receita</SelectItem>
                      <SelectItem value="despesa">Despesa</SelectItem>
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
                  <Label htmlFor="category">Categoria *</Label>
                  <Input 
                    {...registerAccount("category", { required: true })} 
                    defaultValue={editingItem.category}
                    placeholder="Ex: Vendas" 
                  />
                </div>
                <div>
                  <Label htmlFor="subcategory">Subcategoria</Label>
                  <Input 
                    {...registerAccount("subcategory")} 
                    defaultValue={editingItem.subcategory}
                    placeholder="Ex: Vendas Online" 
                  />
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
          
          {editingItem?.type === 'costCenter' && (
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

          {editingItem?.type === 'paymentMethod' && (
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

          {editingItem?.type === 'bankAccount' && (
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
                    onValueChange={(value) => setBankValue("account_type", value)}
                    defaultValue={editingItem.account_type}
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
    </div>
  );
};