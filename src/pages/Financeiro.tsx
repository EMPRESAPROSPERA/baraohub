import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Plus, DollarSign, TrendingUp, TrendingDown, AlertCircle, ArrowLeft, Building2, CreditCard, Users, Target, FileText, BarChart3, Edit, Trash2 } from "lucide-react";
import { useCompanyScope } from "@/hooks/useCompanyScope";
import { DashboardGerencial } from "@/components/financeiro/DashboardGerencial";
import { ConfiguracoesFinanceiras } from "@/components/financeiro/ConfiguracoesFinanceiras";
import { PlanejamentoFinanceiro } from "@/components/financeiro/PlanejamentoFinanceiro";

interface CashEntryForm {
  type: "in" | "out";
  chart_account_id: string;
  cost_center_id: string;
  bank_account_id?: string;
  payment_method_id: string;
  amount: number;
  description?: string;
  date: string;
  payment_date?: string;
  status: "pendente" | "pago" | "cancelado";
  document_number?: string;
  customer_supplier_id?: string;
}

interface EditCashEntryForm extends CashEntryForm {
  id: string;
}

interface BankAccountForm {
  bank_name: string;
  account_number: string;
  account_type: "corrente" | "poupanca" | "investimento";
  initial_balance: number;
  bank_code?: string;
  agency?: string;
}

const Financeiro = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, watch, setValue } = useForm<CashEntryForm>();
  const { register: registerBank, handleSubmit: handleSubmitBank, reset: resetBank } = useForm<BankAccountForm>();
  const { data: companyData, isAdmin, companies, setCompanyId } = useCompanyScope();
  const [selectedCompany, setSelectedCompany] = useState<string | null>(null);
  const [editingEntry, setEditingEntry] = useState<any>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Observa o tipo selecionado para filtrar contas
  const selectedType = watch("type");

  const effectiveCompanyId = selectedCompany || companyData.companyId;

  // Queries para dados financeiros
  const { data: chartOfAccounts = [] } = useQuery({
    queryKey: ['chart-of-accounts', effectiveCompanyId],
    queryFn: async () => {
      if (!effectiveCompanyId) return [];
      const { data, error } = await supabase
        .from('chart_of_accounts')
        .select('*')
        .eq('company_id', effectiveCompanyId)
        .eq('is_active', true)
        .order('code');
      if (error) throw error;
      return data;
    },
    enabled: !!effectiveCompanyId
  });

  const { data: costCenters = [] } = useQuery({
    queryKey: ['cost-centers', effectiveCompanyId],
    queryFn: async () => {
      if (!effectiveCompanyId) return [];
      const { data, error } = await supabase
        .from('cost_centers')
        .select('*')
        .eq('company_id', effectiveCompanyId)
        .eq('is_active', true)
        .order('name');
      if (error) throw error;
      return data;
    },
    enabled: !!effectiveCompanyId
  });

  const { data: paymentMethods = [] } = useQuery({
    queryKey: ['payment-methods', effectiveCompanyId],
    queryFn: async () => {
      if (!effectiveCompanyId) return [];
      const { data, error } = await supabase
        .from('payment_methods')
        .select('*')
        .eq('company_id', effectiveCompanyId)
        .eq('is_active', true)
        .order('name');
      if (error) throw error;
      return data;
    },
    enabled: !!effectiveCompanyId
  });

  const { data: bankAccounts = [] } = useQuery({
    queryKey: ['bank-accounts', effectiveCompanyId],
    queryFn: async () => {
      if (!effectiveCompanyId) return [];
      const { data, error } = await supabase
        .from('bank_accounts')
        .select('*')
        .eq('company_id', effectiveCompanyId)
        .eq('is_active', true)
        .order('bank_name');
      if (error) throw error;
      return data;
    },
    enabled: !!effectiveCompanyId
  });

  const { data: cashEntries = [] } = useQuery({
    queryKey: ['cash-entries', effectiveCompanyId],
    queryFn: async () => {
      if (!effectiveCompanyId) return [];
      const { data, error } = await supabase
        .from('cash_entries')
        .select(`
          *,
          chart_of_accounts:chart_account_id(name, code),
          cost_centers:cost_center_id(name),
          bank_accounts:bank_account_id(bank_name, account_number),
          payment_methods:payment_method_id(name)
        `)
        .eq('company_id', effectiveCompanyId)
        .order('date', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!effectiveCompanyId
  });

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

      const { error } = await supabase
        .from('cash_entries')
        .insert([{
          ...data,
          account: data.description || 'Sem descrição', // Manter compatibilidade
          company_id: effectiveCompanyId
        }]);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Lançamento criado",
        description: "O lançamento foi adicionado com sucesso.",
      });
      reset();
      queryClient.invalidateQueries({ queryKey: ['cash-entries'] });
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao criar lançamento",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const editCashEntryMutation = useMutation({
    mutationFn: async (data: EditCashEntryForm) => {
      const { id, ...updateData } = data;
      const { error } = await supabase
        .from('cash_entries')
        .update({
          ...updateData,
          account: updateData.description || 'Sem descrição',
        })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Lançamento atualizado",
        description: "O lançamento foi editado com sucesso.",
      });
      setIsEditModalOpen(false);
      setEditingEntry(null);
      queryClient.invalidateQueries({ queryKey: ['cash-entries'] });
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao editar lançamento",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const deleteCashEntryMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('cash_entries')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Lançamento excluído",
        description: "O lançamento foi removido com sucesso.",
      });
      queryClient.invalidateQueries({ queryKey: ['cash-entries'] });
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao excluir lançamento",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const createBankAccountMutation = useMutation({
    mutationFn: async (data: BankAccountForm) => {
      if (!effectiveCompanyId) throw new Error("Empresa não selecionada");

      const { error } = await supabase
        .from('bank_accounts')
        .insert([{
          ...data,
          company_id: effectiveCompanyId,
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
    onError: (error: any) => {
      toast({
        title: "Erro ao criar conta",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const onSubmit = (data: CashEntryForm) => {
    if (editingEntry) {
      editCashEntryMutation.mutate({ ...data, id: editingEntry.id });
    } else {
      createCashEntryMutation.mutate(data);
    }
  };

  const handleEdit = (entry: any) => {
    setEditingEntry(entry);
    setValue("type", entry.type);
    setValue("chart_account_id", entry.chart_account_id);
    setValue("cost_center_id", entry.cost_center_id);
    setValue("bank_account_id", entry.bank_account_id || "");
    setValue("payment_method_id", entry.payment_method_id);
    setValue("amount", parseFloat(entry.amount));
    setValue("description", entry.description || "");
    setValue("date", entry.date);
    setValue("payment_date", entry.payment_date || "");
    setValue("status", entry.status);
    setValue("document_number", entry.document_number || "");
    setIsEditModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm("Tem certeza que deseja excluir este lançamento?")) {
      deleteCashEntryMutation.mutate(id);
    }
  };

  const closeEditModal = () => {
    setIsEditModalOpen(false);
    setEditingEntry(null);
    reset();
  };

  // Filtrar contas por tipo (apenas despesas para saídas)
  const filteredChartOfAccounts = chartOfAccounts.filter(account => {
    if (selectedType === "out") {
      return account.account_type === "despesa";
    }
    return true; // Para entradas, mostra todas as contas
  });

  const onSubmitBankAccount = (data: BankAccountForm) => {
    createBankAccountMutation.mutate(data);
  };

  // Calcular totais
  const totals = cashEntries.reduce((acc, entry) => {
    const amount = parseFloat(entry.amount.toString()) || 0;
    if (entry.type === 'in') {
      acc.receitas += amount;
    } else {
      acc.despesas += amount;
    }
    acc.saldo = acc.receitas - acc.despesas;
    return acc;
  }, { receitas: 0, despesas: 0, saldo: 0 });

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
          <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')}>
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
          <Dialog open={!isEditModalOpen} onOpenChange={(open) => !open && reset()}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Novo Lançamento
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl">
              <DialogHeader>
                <DialogTitle>Novo Lançamento Financeiro</DialogTitle>
                <DialogDescription>
                  Registre uma nova movimentação financeira completa com todas as informações necessárias.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="type">Tipo *</Label>
                    <Select onValueChange={(value) => setValue("type", value as "in" | "out")}>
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
                      defaultValue={new Date().toISOString().split('T')[0]} 
                    />
                  </div>
                  <div>
                    <Label htmlFor="payment_date">Data Pagamento</Label>
                    <Input 
                      {...register("payment_date")} 
                      type="date" 
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="chart_account_id">Plano de Contas *</Label>
                    <Select onValueChange={(value) => setValue("chart_account_id", value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione a conta" />
                      </SelectTrigger>
                      <SelectContent>
                        {filteredChartOfAccounts.map((account) => (
                          <SelectItem key={account.id} value={account.id}>
                            {account.code} - {account.name} 
                            {account.account_type === "despesa" && " 💸"}
                            {account.account_type === "receita" && " 💰"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="cost_center_id">Centro de Custo *</Label>
                    <Select onValueChange={(value) => setValue("cost_center_id", value)}>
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

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="payment_method_id">Forma de Pagamento *</Label>
                    <Select onValueChange={(value) => setValue("payment_method_id", value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        {paymentMethods.map((method) => (
                          <SelectItem key={method.id} value={method.id}>
                            {method.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="bank_account_id">Conta Bancária</Label>
                    <Select onValueChange={(value) => setValue("bank_account_id", value)}>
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
                    <Label htmlFor="amount">Valor *</Label>
                    <Input 
                      {...register("amount", { required: true, valueAsNumber: true })} 
                      type="number" 
                      step="0.01" 
                      placeholder="0,00" 
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="status">Status *</Label>
                    <Select onValueChange={(value) => setValue("status", value as "pendente" | "pago" | "cancelado")}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pendente">🕐 Pendente</SelectItem>
                        <SelectItem value="pago">✅ Pago</SelectItem>
                        <SelectItem value="cancelado">❌ Cancelado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="document_number">Nº Documento</Label>
                    <Input {...register("document_number")} placeholder="NF, boleto, etc." />
                  </div>
                  <div className="flex items-end">
                    {/* Espaço reservado para expansão futura */}
                  </div>
                </div>

                <div>
                  <Label htmlFor="description">Descrição</Label>
                  <Textarea {...register("description")} placeholder="Descrição detalhada do lançamento" />
                </div>

                <div className="flex justify-end gap-2 pt-4 border-t">
                  <Button type="button" variant="outline" onClick={() => reset()}>
                    Limpar
                  </Button>
                  <Button type="submit" disabled={createCashEntryMutation.isPending}>
                    {createCashEntryMutation.isPending ? "Salvando..." : "💾 Salvar Lançamento"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>

          {/* Modal de Edição */}
          <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
            <DialogContent className="max-w-4xl">
              <DialogHeader>
                <DialogTitle>Editar Lançamento Financeiro</DialogTitle>
                <DialogDescription>
                  Edite as informações do lançamento financeiro.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="type">Tipo *</Label>
                    <Select onValueChange={(value) => setValue("type", value as "in" | "out")} value={watch("type")}>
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
                    <Label htmlFor="payment_date">Data Pagamento</Label>
                    <Input 
                      {...register("payment_date")} 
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
                        {filteredChartOfAccounts.map((account) => (
                          <SelectItem key={account.id} value={account.id}>
                            {account.code} - {account.name} 
                            {account.account_type === "despesa" && " 💸"}
                            {account.account_type === "receita" && " 💰"}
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

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="payment_method_id">Forma de Pagamento *</Label>
                    <Select onValueChange={(value) => setValue("payment_method_id", value)} value={watch("payment_method_id")}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        {paymentMethods.map((method) => (
                          <SelectItem key={method.id} value={method.id}>
                            {method.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="bank_account_id">Conta Bancária</Label>
                    <Select onValueChange={(value) => setValue("bank_account_id", value)} value={watch("bank_account_id") || ""}>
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
                    <Label htmlFor="amount">Valor *</Label>
                    <Input 
                      {...register("amount", { required: true, valueAsNumber: true })} 
                      type="number" 
                      step="0.01" 
                      placeholder="0,00" 
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="status">Status *</Label>
                    <Select onValueChange={(value) => setValue("status", value as "pendente" | "pago" | "cancelado")} value={watch("status")}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pendente">🕐 Pendente</SelectItem>
                        <SelectItem value="pago">✅ Pago</SelectItem>
                        <SelectItem value="cancelado">❌ Cancelado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="document_number">Nº Documento</Label>
                    <Input {...register("document_number")} placeholder="NF, boleto, etc." />
                  </div>
                  <div className="flex items-end">
                    {/* Espaço reservado para expansão futura */}
                  </div>
                </div>

                <div>
                  <Label htmlFor="description">Descrição</Label>
                  <Textarea {...register("description")} placeholder="Descrição detalhada do lançamento" />
                </div>

                <div className="flex justify-end gap-2 pt-4 border-t">
                  <Button type="button" variant="outline" onClick={closeEditModal}>
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={editCashEntryMutation.isPending}>
                    {editCashEntryMutation.isPending ? "Salvando..." : "💾 Salvar Alterações"}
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
                    <Select onValueChange={(value) => registerBank("account_type").onChange({ target: { value } })}>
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

      <Tabs defaultValue="dashboard" className="space-y-4">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="dashboard">
            <BarChart3 className="h-4 w-4 mr-2" />
            Dashboard
          </TabsTrigger>
          <TabsTrigger value="planejamento">
            <Target className="h-4 w-4 mr-2" />
            Planejamento
          </TabsTrigger>
          <TabsTrigger value="fluxo-caixa">
            <DollarSign className="h-4 w-4 mr-2" />
            Fluxo de Caixa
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
          />
        </TabsContent>

        <TabsContent value="planejamento" className="space-y-4">
          <PlanejamentoFinanceiro 
            companyId={effectiveCompanyId || ''} 
            companyName={currentCompany?.name}
          />
        </TabsContent>

        <TabsContent value="fluxo-caixa" className="space-y-4">
          {cashEntries.length === 0 ? (
            <div className="text-center py-12">
              <DollarSign className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Nenhum lançamento registrado</h3>
              <p className="text-muted-foreground mb-6">
                Comece registrando seu primeiro lançamento financeiro para {currentCompany?.name || 'sua empresa'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {cashEntries.map((entry) => (
                <Card key={entry.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="pt-6">
                    <div className="flex justify-between items-start">
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-3">
                          <div className={`w-3 h-3 rounded-full ${entry.type === 'in' ? 'bg-green-500' : 'bg-red-500'}`} />
                          <h4 className="font-semibold">{entry.description || 'Sem descrição'}</h4>
                          <Badge variant={entry.status === 'pago' ? 'default' : entry.status === 'pendente' ? 'secondary' : 'destructive'}>
                            {entry.status === 'pago' ? '✅ Pago' : entry.status === 'pendente' ? '🕐 Pendente' : '❌ Cancelado'}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-muted-foreground">
                          <div>
                            <strong>Conta:</strong><br />
                            {entry.chart_of_accounts?.code} - {entry.chart_of_accounts?.name || 'N/A'}
                          </div>
                          <div>
                            <strong>Centro:</strong><br />
                            {entry.cost_centers?.name || 'N/A'}
                          </div>
                          <div>
                            <strong>Pagamento:</strong><br />
                            {entry.payment_methods?.name || 'N/A'}
                          </div>
                          <div>
                            <strong>Banco:</strong><br />
                            {entry.bank_accounts ? `${entry.bank_accounts.bank_name}` : 'N/A'}
                          </div>
                        </div>
                        {entry.document_number && (
                          <div className="text-sm">
                            <strong>Documento:</strong> {entry.document_number}
                          </div>
                        )}
                      </div>
                      <div className="text-right space-y-1">
                        <div className={`text-2xl font-bold ${entry.type === 'in' ? 'text-green-600' : 'text-red-600'}`}>
                          {entry.type === 'in' ? '+' : '-'}{formatCurrency(Math.abs(parseFloat(entry.amount.toString())))}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {new Date(entry.date).toLocaleDateString('pt-BR')}
                        </div>
                        {entry.payment_date && (
                          <div className="text-sm text-muted-foreground">
                            Venc: {new Date(entry.payment_date).toLocaleDateString('pt-BR')}
                          </div>
                        )}
                        <div className="flex gap-2 mt-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEdit(entry)}
                          >
                            <Edit className="h-3 w-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDelete(entry.id)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="contas" className="space-y-4">
          <div className="grid md:grid-cols-2 gap-6">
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
                  {cashEntries.filter(e => e.type === 'in' && e.status === 'pendente').length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">
                      Nenhuma conta a receber pendente
                    </p>
                  ) : (
                    cashEntries
                      .filter(e => e.type === 'in' && e.status === 'pendente')
                      .map(entry => (
                        <div key={entry.id} className="flex justify-between items-center p-3 border rounded-lg">
                          <div>
                            <p className="font-medium">{entry.description}</p>
                            <p className="text-sm text-muted-foreground">
                              Venc: {entry.payment_date ? new Date(entry.payment_date).toLocaleDateString('pt-BR') : 'N/A'}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-green-600">{formatCurrency(parseFloat(entry.amount.toString()))}</p>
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
                  {cashEntries.filter(e => e.type === 'out' && e.status === 'pendente').length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">
                      Nenhuma conta a pagar pendente
                    </p>
                  ) : (
                    cashEntries
                      .filter(e => e.type === 'out' && e.status === 'pendente')
                      .map(entry => (
                        <div key={entry.id} className="flex justify-between items-center p-3 border rounded-lg">
                          <div>
                            <p className="font-medium">{entry.description}</p>
                            <p className="text-sm text-muted-foreground">
                              Venc: {entry.payment_date ? new Date(entry.payment_date).toLocaleDateString('pt-BR') : 'N/A'}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-red-600">{formatCurrency(parseFloat(entry.amount.toString()))}</p>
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
                Estrutura de contas contábeis da empresa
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
                        {account.account_type === 'receita' ? '💰 Receita' : 
                         account.account_type === 'despesa' ? '💸 Despesa' : 
                         account.account_type === 'ativo' ? '🏠 Ativo' : '💳 Passivo'}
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
                Departamentos e projetos para alocação de custos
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
                <CardDescription>Demonstrativo de Resultado do Exercício</CardDescription>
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
                    <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                      <span className="font-bold">Resultado Líquido</span>
                      <span className={`font-bold text-xl ${totals.saldo >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {formatCurrency(totals.saldo)}
                      </span>
                    </div>
                  </div>
                  <div className="text-sm text-muted-foreground text-center mt-4">
                    Base: {cashEntries.length} lançamentos registrados
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Análise por Categoria</CardTitle>
                <CardDescription>Distribuição por tipo de conta</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {chartOfAccounts
                    .reduce((acc: any[], account) => {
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
                      Configure o plano de contas para análise detalhada
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="configuracoes" className="space-y-4">
          <ConfiguracoesFinanceiras 
            companyId={effectiveCompanyId || ''} 
            companyName={currentCompany?.name}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Financeiro;